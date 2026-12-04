const { api, registerUser, createCaregiver } = require('./helpers');

describe('Caregiver search & profiles', () => {
  beforeEach(async () => {
    await createCaregiver(
      { services: ['companionship'], hourlyRate: 20 },
      { city: 'Mississauga', name: 'Cheap Companion' },
    );
    await createCaregiver(
      { services: ['medical-assistance'], hourlyRate: 45 },
      { city: 'Toronto', name: 'Nurse Toronto' },
    );
    await createCaregiver(
      { services: ['companionship', 'transportation'], hourlyRate: 32 },
      { city: 'mississauga', name: 'Driver Sauga' },
    );
  });

  const search = (q) => api().get(`/api/caregivers${q}`);

  test('filters by city (case-insensitive) and service', async () => {
    const res = await search('?city=Mississauga&service=companionship');
    expect(res.status).toBe(200);
    expect(res.body.caregivers.map((c) => c.name).sort()).toEqual([
      'Cheap Companion',
      'Driver Sauga',
    ]);
  });

  test('filters by price range and sorts by price', async () => {
    const res = await search('?minRate=25&maxRate=50&sort=price_desc');
    expect(res.body.caregivers.map((c) => c.caregiver.hourlyRate)).toEqual([45, 32]);
    const asc = await search('?sort=price_asc');
    expect(asc.body.caregivers.map((c) => c.caregiver.hourlyRate)).toEqual([20, 32, 45]);
  });

  test('public results never include email addresses', async () => {
    const res = await search('');
    expect(res.body.caregivers.every((c) => c.email === undefined)).toBe(true);
  });

  test('invalid query values → 400 (e.g. unknown service)', async () => {
    expect((await search('?service=hacking')).status).toBe(400);
    expect((await search('?sort=random')).status).toBe(400);
  });

  test('regex characters in city are treated as plain text', async () => {
    const res = await search('?city=.*');
    expect(res.status).toBe(200);
    expect(res.body.caregivers).toHaveLength(0);
  });

  test('unknown caregiver id → 404, malformed id → 400', async () => {
    expect((await api().get('/api/caregivers/507f1f77bcf86cd799439011')).status).toBe(404);
    expect((await api().get('/api/caregivers/abc')).status).toBe(400);
  });
});

describe('Profiles', () => {
  test('a caregiver updates services, rate and availability but cannot set their own rating', async () => {
    const cg = await registerUser('caregiver');
    const res = await api()
      .put('/api/users/me')
      .set('Authorization', cg.auth)
      .send({
        bio: 'Experienced PSW',
        caregiver: {
          services: ['personal-care'],
          hourlyRate: 35,
          yearsExperience: 6,
          availability: [{ day: 1, start: '09:00', end: '17:00' }],
          ratingAverage: 5,
        },
      });
    expect(res.status).toBe(200);
    expect(res.body.user.caregiver).toMatchObject({ hourlyRate: 35, ratingAverage: 0 });
  });

  test('a senior updates care needs and emergency contact', async () => {
    const s = await registerUser('senior');
    const res = await api()
      .put('/api/users/me')
      .set('Authorization', s.auth)
      .send({
        senior: {
          age: 78,
          careNeeds: ['Medication reminders'],
          emergencyContact: { name: 'David', phone: '905-555-0142', relationship: 'Son' },
        },
      });
    expect(res.status).toBe(200);
    expect(res.body.user.senior.emergencyContact.name).toBe('David');
  });

  test('invalid availability (end before start) → 400', async () => {
    const cg = await registerUser('caregiver');
    const res = await api()
      .put('/api/users/me')
      .set('Authorization', cg.auth)
      .send({ caregiver: { availability: [{ day: 1, start: '17:00', end: '09:00' }] } });
    expect(res.status).toBe(400);
  });

  test('a user cannot change their own role through the profile', async () => {
    const s = await registerUser('senior');
    const res = await api()
      .put('/api/users/me')
      .set('Authorization', s.auth)
      .send({ role: 'admin', name: 'Sneaky' });
    expect(res.body.user.role).toBe('senior');
  });
});
