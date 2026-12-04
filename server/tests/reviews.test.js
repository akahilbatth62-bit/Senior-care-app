const { api, registerUser, createCaregiver, daysFromNow } = require('./helpers');

describe('Reviews & ratings', () => {
  let senior;
  let caregiver;

  beforeEach(async () => {
    senior = await registerUser('senior');
    caregiver = await createCaregiver();
  });

  /** Book for today, accept and (optionally) complete it. */
  async function makeBooking(complete = true, who = senior, startTime = '10:00') {
    const [h, m] = startTime.split(':');
    const res = await api()
      .post('/api/bookings')
      .set('Authorization', who.auth)
      .send({
        caregiverId: caregiver.user._id,
        service: 'companionship',
        date: daysFromNow(0),
        startTime,
        endTime: `${String(Number(h) + 1).padStart(2, '0')}:${m}`,
      });
    const id = res.body.booking._id;
    const set = (status) =>
      api()
        .patch(`/api/bookings/${id}/status`)
        .set('Authorization', caregiver.auth)
        .send({ status });
    await set('accepted').expect(200);
    if (complete) await set('completed').expect(200);
    return id;
  }

  const review = (bookingId, rating = 5, who = senior) =>
    api()
      .post('/api/reviews')
      .set('Authorization', who.auth)
      .send({ bookingId, rating, comment: 'Wonderful help' });

  test('cannot review a booking that is not completed', async () => {
    const id = await makeBooking(false);
    expect((await review(id)).status).toBe(400);
  });

  test('reviewing a completed booking updates the caregiver’s average rating', async () => {
    const id1 = await makeBooking(true, senior, '10:00');
    const id2 = await makeBooking(true, senior, '12:00');
    await review(id1, 5).expect(201);
    await review(id2, 4).expect(201);
    const res = await api().get(`/api/caregivers/${caregiver.user._id}`);
    expect(res.body.caregiver.caregiver).toMatchObject({ ratingAverage: 4.5, ratingCount: 2 });
    expect(res.body.reviews).toHaveLength(2);
  });

  test('only one review per booking → 409', async () => {
    const id = await makeBooking();
    await review(id).expect(201);
    expect((await review(id)).status).toBe(409);
  });

  test('rating must be 1–5', async () => {
    const id = await makeBooking();
    expect((await review(id, 6)).status).toBe(400);
    expect((await review(id, 0)).status).toBe(400);
  });

  test('another senior cannot review my booking → 404', async () => {
    const id = await makeBooking();
    const other = await registerUser('senior');
    expect((await review(id, 1, other)).status).toBe(404);
  });

  test('top caregivers only include rated caregivers, best first', async () => {
    const id = await makeBooking();
    await review(id, 4).expect(201);
    await createCaregiver(); // unrated – should not appear
    const res = await api().get('/api/caregivers/top');
    expect(res.body.caregivers).toHaveLength(1);
    expect(res.body.caregivers[0]._id).toBe(caregiver.user._id);
  });
});
