const { api, registerUser, createCaregiver, daysFromNow } = require('./helpers');

describe('Help-needed requests & proposals', () => {
  let senior;
  let cg1;
  let cg2;
  let requestId;

  beforeEach(async () => {
    senior = await registerUser('senior');
    cg1 = await createCaregiver();
    cg2 = await createCaregiver();
    const res = await api()
      .post('/api/help-requests')
      .set('Authorization', senior.auth)
      .send({
        title: 'Ride to the clinic',
        description: 'I need a ride to my doctor and back home.',
        service: 'transportation',
        city: 'Mississauga',
        date: daysFromNow(5),
        startTime: '09:00',
        endTime: '11:00',
        maxHourlyRate: 30,
      });
    expect(res.status).toBe(201);
    requestId = res.body.helpRequest._id;
  });

  const propose = (who, body = {}) =>
    api()
      .post(`/api/help-requests/${requestId}/proposals`)
      .set('Authorization', who.auth)
      .send({ message: 'I can help you!', hourlyRate: 28, ...body });

  test('caregivers see open requests; seniors only see their own', async () => {
    const forCg = await api().get('/api/help-requests').set('Authorization', cg1.auth);
    expect(forCg.body.helpRequests).toHaveLength(1);
    const other = await registerUser('senior');
    const forOther = await api().get('/api/help-requests').set('Authorization', other.auth);
    expect(forOther.body.helpRequests).toHaveLength(0);
  });

  test('a caregiver can propose only once; seniors cannot propose', async () => {
    expect((await propose(cg1)).status).toBe(201);
    expect((await propose(cg1)).status).toBe(409);
    expect((await propose(senior)).status).toBe(403);
  });

  test('accepting a proposal fills the request, declines the others and creates a booking', async () => {
    const p1 = await propose(cg1);
    await propose(cg2);

    const res = await api()
      .patch(`/api/help-requests/${requestId}/proposals/${p1.body.proposal._id}`)
      .set('Authorization', senior.auth)
      .send({ status: 'accepted' });
    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ status: 'accepted', hourlyRate: 28 });

    const detail = await api()
      .get(`/api/help-requests/${requestId}`)
      .set('Authorization', senior.auth);
    expect(detail.body.helpRequest.status).toBe('filled');
    const statuses = detail.body.proposals.map((p) => p.status).sort();
    expect(statuses).toEqual(['accepted', 'declined']);

    // The new booking is on the caregiver's schedule
    const sched = await api().get('/api/bookings').set('Authorization', cg1.auth);
    expect(sched.body.bookings).toHaveLength(1);

    // No more proposals once filled
    const late = await createCaregiver();
    expect((await propose(late)).status).toBe(400);
  });

  test('only the owner senior can decide on proposals', async () => {
    const p1 = await propose(cg1);
    const other = await registerUser('senior');
    const res = await api()
      .patch(`/api/help-requests/${requestId}/proposals/${p1.body.proposal._id}`)
      .set('Authorization', other.auth)
      .send({ status: 'accepted' });
    expect(res.status).toBe(404);
  });

  test('validation: past dates and short descriptions are rejected', async () => {
    const res = await api()
      .post('/api/help-requests')
      .set('Authorization', senior.auth)
      .send({
        title: 'Help',
        description: 'short',
        service: 'transportation',
        city: 'Toronto',
        date: daysFromNow(-1),
        startTime: '09:00',
        endTime: '10:00',
      });
    expect(res.status).toBe(400);
  });
});
