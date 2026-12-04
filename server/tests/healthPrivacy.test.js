/*
 * HEALTH-DATA PRIVACY RULES – the most important tests in the project.
 * Rule: only the senior and caregivers the senior explicitly granted can see health data.
 */
const { api, registerUser, createCaregiver, createAdmin, daysFromNow } = require('./helpers');

const medication = () => ({
  name: 'Metformin',
  dosage: '500 mg',
  times: ['08:00', '20:00'],
  startDate: daysFromNow(-5),
});

describe('Health-data privacy', () => {
  let senior;
  let otherSenior;
  let caregiver;
  let base;

  beforeEach(async () => {
    senior = await registerUser('senior');
    otherSenior = await registerUser('senior');
    caregiver = await createCaregiver();
    base = `/api/health/${senior.user._id}`;
    await api().post(`${base}/medications`).set('Authorization', senior.auth).send(medication());
  });

  const grant = () =>
    api()
      .post('/api/care-team')
      .set('Authorization', senior.auth)
      .send({ caregiverId: caregiver.user._id });

  test('the senior can read their own medications', async () => {
    const res = await api().get(`${base}/medications`).set('Authorization', senior.auth);
    expect(res.status).toBe(200);
    expect(res.body.medications).toHaveLength(1);
  });

  test('not logged in → 401', async () => {
    const res = await api().get(`${base}/medications`);
    expect(res.status).toBe(401);
  });

  test('another senior cannot read the data → 403', async () => {
    for (const path of ['medications', 'appointments', 'vitals', 'medications/today']) {
      const res = await api().get(`${base}/${path}`).set('Authorization', otherSenior.auth);
      expect(res.status).toBe(403);
    }
  });

  test('a caregiver WITHOUT access cannot read the data → 403', async () => {
    const res = await api().get(`${base}/vitals`).set('Authorization', caregiver.auth);
    expect(res.status).toBe(403);
  });

  test('a booking alone does NOT grant health access', async () => {
    await api()
      .post('/api/bookings')
      .set('Authorization', senior.auth)
      .send({
        caregiverId: caregiver.user._id,
        service: 'companionship',
        date: daysFromNow(2),
        startTime: '10:00',
        endTime: '11:00',
      });
    const res = await api().get(`${base}/medications`).set('Authorization', caregiver.auth);
    expect(res.status).toBe(403);
  });

  test('an admin cannot read health data → 403', async () => {
    const admin = await createAdmin();
    const res = await api().get(`${base}/medications`).set('Authorization', admin.auth);
    expect(res.status).toBe(403);
  });

  test('after the senior grants access, the caregiver can read and log vitals', async () => {
    expect((await grant()).status).toBe(201);
    const read = await api().get(`${base}/medications`).set('Authorization', caregiver.auth);
    expect(read.status).toBe(200);
    const log = await api()
      .post(`${base}/vitals`)
      .set('Authorization', caregiver.auth)
      .send({ heartRate: 70 });
    expect(log.status).toBe(201);
  });

  test('a granted caregiver still cannot create or delete medications', async () => {
    await grant();
    const create = await api()
      .post(`${base}/medications`)
      .set('Authorization', caregiver.auth)
      .send(medication());
    expect(create.status).toBe(403);

    const list = await api().get(`${base}/medications`).set('Authorization', senior.auth);
    const del = await api()
      .delete(`${base}/medications/${list.body.medications[0]._id}`)
      .set('Authorization', caregiver.auth);
    expect(del.status).toBe(403);
  });

  test('revoking access takes effect immediately', async () => {
    await grant();
    await api()
      .delete(`/api/care-team/${caregiver.user._id}`)
      .set('Authorization', senior.auth)
      .expect(204);
    const res = await api().get(`${base}/medications`).set('Authorization', caregiver.auth);
    expect(res.status).toBe(403);
  });

  test('access to one senior does not leak another senior’s data', async () => {
    await grant();
    const res = await api()
      .get(`/api/health/${otherSenior.user._id}/medications`)
      .set('Authorization', caregiver.auth);
    expect(res.status).toBe(403);
  });

  test('a senior cannot use their own URL to modify another senior’s record', async () => {
    const mine = await api().get(`${base}/medications`).set('Authorization', senior.auth);
    const medId = mine.body.medications[0]._id;
    // otherSenior tries to delete senior's medication through THEIR OWN health path
    const res = await api()
      .delete(`/api/health/${otherSenior.user._id}/medications/${medId}`)
      .set('Authorization', otherSenior.auth);
    expect(res.status).toBe(404);
    const still = await api().get(`${base}/medications`).set('Authorization', senior.auth);
    expect(still.body.medications).toHaveLength(1);
  });

  test('only seniors can grant access, and only to caregivers', async () => {
    const byCaregiver = await api()
      .post('/api/care-team')
      .set('Authorization', caregiver.auth)
      .send({ caregiverId: caregiver.user._id });
    expect(byCaregiver.status).toBe(403);

    const toSenior = await api()
      .post('/api/care-team')
      .set('Authorization', senior.auth)
      .send({ caregiverId: otherSenior.user._id });
    expect(toSenior.status).toBe(404);
  });

  test('caregiver sees the seniors who granted access in /care-team/my-seniors', async () => {
    await grant();
    const res = await api().get('/api/care-team/my-seniors').set('Authorization', caregiver.auth);
    expect(res.status).toBe(200);
    expect(res.body.seniors.map((s) => s._id)).toEqual([senior.user._id]);
  });

  test('an invalid senior id → 400', async () => {
    const res = await api()
      .get('/api/health/not-an-id/medications')
      .set('Authorization', senior.auth);
    expect(res.status).toBe(400);
  });
});
