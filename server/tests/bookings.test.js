const { api, registerUser, createCaregiver, daysFromNow } = require('./helpers');

/** Day-of-week helper matching the server (0=Sunday). */
const dow = (dateStr) => new Date(`${dateStr}T00:00:00Z`).getUTCDay();

describe('Bookings', () => {
  let senior;
  let caregiver;
  const date = daysFromNow(3);

  beforeEach(async () => {
    senior = await registerUser('senior');
    caregiver = await createCaregiver();
  });

  const book = (body = {}, auth = senior.auth) =>
    api()
      .post('/api/bookings')
      .set('Authorization', auth)
      .send({
        caregiverId: caregiver.user._id,
        service: 'companionship',
        date,
        startTime: '10:00',
        endTime: '12:00',
        ...body,
      });
  const setStatus = (id, status, auth) =>
    api().patch(`/api/bookings/${id}/status`).set('Authorization', auth).send({ status });

  test('a senior books a caregiver → pending, with the caregiver’s rate copied', async () => {
    const res = await book();
    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({ status: 'pending', hourlyRate: 30 });
  });

  test('caregivers cannot create bookings (role check) → 403', async () => {
    const res = await book({}, caregiver.auth);
    expect(res.status).toBe(403);
  });

  test('rejects past dates, unknown services and end-before-start', async () => {
    expect((await book({ date: daysFromNow(-1) })).status).toBe(400);
    expect((await book({ service: 'household-help' })).status).toBe(400); // not offered
    expect((await book({ startTime: '12:00', endTime: '10:00' })).status).toBe(400);
  });

  test('rejects times outside the caregiver’s weekly availability', async () => {
    const limited = await createCaregiver({
      availability: [{ day: dow(date), start: '09:00', end: '12:00' }],
    });
    const outside = await book({
      caregiverId: limited.user._id,
      startTime: '11:00',
      endTime: '13:00',
    });
    expect(outside.status).toBe(400);
    const otherDay = await book({ caregiverId: limited.user._id, date: daysFromNow(4) });
    expect(otherDay.status).toBe(400);
    const inside = await book({
      caregiverId: limited.user._id,
      startTime: '09:00',
      endTime: '12:00',
    });
    expect(inside.status).toBe(201);
  });

  test('double booking an overlapping time → 409, adjacent slot is fine', async () => {
    await book().expect(201);
    const other = await registerUser('senior');
    expect((await book({ startTime: '11:00', endTime: '13:00' }, other.auth)).status).toBe(409);
    expect((await book({ startTime: '12:00', endTime: '13:00' }, other.auth)).status).toBe(201);
  });

  test('a declined booking frees the slot again', async () => {
    const first = await book();
    await setStatus(first.body.booking._id, 'declined', caregiver.auth).expect(200);
    expect((await book()).status).toBe(201);
  });

  test('caregiver accepts; both see it on "My schedule"', async () => {
    const { body } = await book();
    const res = await setStatus(body.booking._id, 'accepted', caregiver.auth);
    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('accepted');

    for (const who of [senior, caregiver]) {
      const list = await api().get('/api/bookings?scope=upcoming').set('Authorization', who.auth);
      expect(list.body.bookings).toHaveLength(1);
      expect(list.body.bookings[0].status).toBe('accepted');
    }
  });

  test('a senior cannot accept their own booking request', async () => {
    const { body } = await book();
    const res = await setStatus(body.booking._id, 'accepted', senior.auth);
    expect(res.status).toBe(400);
  });

  test('another caregiver cannot touch someone else’s booking → 404', async () => {
    const { body } = await book();
    const stranger = await createCaregiver();
    const res = await setStatus(body.booking._id, 'accepted', stranger.auth);
    expect(res.status).toBe(404);
  });

  test('a future booking cannot be marked completed yet', async () => {
    const { body } = await book();
    await setStatus(body.booking._id, 'accepted', caregiver.auth);
    const res = await setStatus(body.booking._id, 'completed', caregiver.auth);
    expect(res.status).toBe(400);
  });

  test('the senior can cancel a pending booking; cancelled cannot be re-opened', async () => {
    const { body } = await book();
    await setStatus(body.booking._id, 'cancelled', senior.auth).expect(200);
    const res = await setStatus(body.booking._id, 'accepted', caregiver.auth);
    expect(res.status).toBe(400);
  });
});
