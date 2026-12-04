const { api, registerUser, createCaregiver, daysFromNow } = require('./helpers');

describe('Health tracking features', () => {
  let senior;
  let base;
  beforeEach(async () => {
    senior = await registerUser('senior');
    base = `/api/health/${senior.user._id}`;
  });
  const post = (path, body, auth = senior.auth) =>
    api().post(`${base}${path}`).set('Authorization', auth).send(body);

  describe('medications', () => {
    test('validates required fields and date order', async () => {
      const res = await post('/medications', {
        name: '',
        dosage: '5 mg',
        times: [],
        startDate: daysFromNow(0),
        endDate: daysFromNow(-3),
      });
      expect(res.status).toBe(400);
      const fields = res.body.error.details.map((d) => d.field);
      expect(fields).toEqual(expect.arrayContaining(['name', 'times', 'endDate']));
    });

    test('rejects badly formatted times', async () => {
      const res = await post('/medications', {
        name: 'Aspirin',
        dosage: '81 mg',
        times: ['8am'],
        startDate: daysFromNow(0),
      });
      expect(res.status).toBe(400);
    });

    test("today's schedule lists each dose, sorted by time, and doses can be marked taken", async () => {
      const today = daysFromNow(0);
      const med = await post('/medications', {
        name: 'Metformin',
        dosage: '500 mg',
        times: ['20:00', '08:00'],
        startDate: daysFromNow(-1),
      });
      await post('/medications', {
        name: 'Old antibiotic',
        dosage: '250 mg',
        times: ['09:00'],
        startDate: daysFromNow(-20),
        endDate: daysFromNow(-10),
      });

      let res = await api()
        .get(`${base}/medications/today?date=${today}`)
        .set('Authorization', senior.auth);
      expect(res.status).toBe(200);
      // Finished medication is excluded; times are sorted.
      expect(res.body.doses.map((d) => d.time)).toEqual(['08:00', '20:00']);
      expect(res.body.doses.every((d) => d.taken === false)).toBe(true);

      const medId = med.body.medication._id;
      const mark = await post(`/medications/${medId}/doses`, { date: today, time: '08:00' });
      expect(mark.status).toBe(201);

      res = await api()
        .get(`${base}/medications/today?date=${today}`)
        .set('Authorization', senior.auth);
      expect(res.body.doses[0].taken).toBe(true);
      expect(res.body.doses[1].taken).toBe(false);
    });

    test('marking the same dose twice → 409; a time not on the schedule → 400', async () => {
      const today = daysFromNow(0);
      const med = await post('/medications', {
        name: 'Lisinopril',
        dosage: '10 mg',
        times: ['08:00'],
        startDate: today,
      });
      const id = med.body.medication._id;
      await post(`/medications/${id}/doses`, { date: today, time: '08:00' }).expect(201);
      const again = await post(`/medications/${id}/doses`, { date: today, time: '08:00' });
      expect(again.status).toBe(409);
      const wrongTime = await post(`/medications/${id}/doses`, { date: today, time: '13:00' });
      expect(wrongTime.status).toBe(400);
    });

    test('a care-team caregiver can mark a dose as taken', async () => {
      const cg = await createCaregiver();
      await api()
        .post('/api/care-team')
        .set('Authorization', senior.auth)
        .send({ caregiverId: cg.user._id })
        .expect(201);
      const today = daysFromNow(0);
      const med = await post('/medications', {
        name: 'Vitamin D',
        dosage: '1000 IU',
        times: ['12:00'],
        startDate: today,
      });
      const res = await post(
        `/medications/${med.body.medication._id}/doses`,
        { date: today, time: '12:00' },
        cg.auth,
      );
      expect(res.status).toBe(201);
    });
  });

  describe('appointments', () => {
    test('creates appointments and lists only upcoming ones when asked', async () => {
      const future = new Date(Date.now() + 3 * 86400000).toISOString();
      const past = new Date(Date.now() - 3 * 86400000).toISOString();
      await post('/appointments', {
        title: 'Family doctor',
        dateTime: future,
        location: 'Clinic',
      }).expect(201);
      await post('/appointments', { title: 'Old visit', dateTime: past }).expect(201);

      const all = await api().get(`${base}/appointments`).set('Authorization', senior.auth);
      expect(all.body.appointments).toHaveLength(2);
      const upcoming = await api()
        .get(`${base}/appointments?upcoming=true`)
        .set('Authorization', senior.auth);
      expect(upcoming.body.appointments.map((a) => a.title)).toEqual(['Family doctor']);
    });

    test('rejects an invalid date', async () => {
      const res = await post('/appointments', { title: 'Dentist', dateTime: 'tomorrow-ish' });
      expect(res.status).toBe(400);
    });
  });

  describe('vitals', () => {
    test('logs readings and returns them oldest-first for charts', async () => {
      await post('/vitals', { recordedAt: '2026-01-02T08:00:00Z', systolic: 130, diastolic: 85 });
      await post('/vitals', { recordedAt: '2026-01-01T08:00:00Z', weight: 70.5 });
      const res = await api().get(`${base}/vitals`).set('Authorization', senior.auth);
      expect(res.body.vitals.map((v) => v.recordedAt.slice(0, 10))).toEqual([
        '2026-01-01',
        '2026-01-02',
      ]);
    });

    test('requires at least one measurement', async () => {
      const res = await post('/vitals', { notes: 'feeling fine' });
      expect(res.status).toBe(400);
    });

    test('blood pressure needs both numbers, and impossible values are rejected', async () => {
      expect((await post('/vitals', { systolic: 120 })).status).toBe(400);
      expect((await post('/vitals', { heartRate: 900 })).status).toBe(400);
    });
  });
});
