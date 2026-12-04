const { api, registerUser, createCaregiver, createAdmin } = require('./helpers');

describe('Reporting a user', () => {
  test('a user reports another user; response reminds to call 911 in an emergency', async () => {
    const senior = await registerUser('senior');
    const cg = await createCaregiver();
    const res = await api()
      .post('/api/reports')
      .set('Authorization', senior.auth)
      .send({
        reportedUserId: cg.user._id,
        reason: 'no-show',
        details: 'Did not arrive for my visit.',
      });
    expect(res.status).toBe(201);
    expect(res.body.message).toMatch(/911/);
  });

  test('validation: reason must be from the list, details required, cannot report yourself', async () => {
    const senior = await registerUser('senior');
    const cg = await createCaregiver();
    const bad = await api()
      .post('/api/reports')
      .set('Authorization', senior.auth)
      .send({ reportedUserId: cg.user._id, reason: 'bored', details: 'x' });
    expect(bad.status).toBe(400);
    const self = await api()
      .post('/api/reports')
      .set('Authorization', senior.auth)
      .send({
        reportedUserId: senior.user._id,
        reason: 'other',
        details: 'Reporting myself here.',
      });
    expect(self.status).toBe(400);
  });

  test('only admins can list and update reports', async () => {
    const senior = await registerUser('senior');
    const cg = await createCaregiver();
    const created = await api()
      .post('/api/reports')
      .set('Authorization', senior.auth)
      .send({
        reportedUserId: cg.user._id,
        reason: 'harassment',
        details: 'Rude messages repeatedly.',
      });

    expect((await api().get('/api/reports').set('Authorization', senior.auth)).status).toBe(403);

    const admin = await createAdmin();
    const list = await api().get('/api/reports').set('Authorization', admin.auth);
    expect(list.status).toBe(200);
    expect(list.body.reports).toHaveLength(1);

    const upd = await api()
      .patch(`/api/reports/${created.body.report._id}`)
      .set('Authorization', admin.auth)
      .send({ status: 'reviewed' });
    expect(upd.body.report.status).toBe('reviewed');

    const stats = await api().get('/api/admin/stats').set('Authorization', admin.auth);
    expect(stats.body).toMatchObject({ seniors: 1, caregivers: 1, openReports: 0 });
  });
});
