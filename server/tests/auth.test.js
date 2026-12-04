const { api, registerUser, createAdmin, PASSWORD } = require('./helpers');

describe('Auth – register', () => {
  const valid = {
    name: 'Margaret',
    email: 'Margaret@Example.com',
    password: PASSWORD,
    role: 'senior',
    city: 'Mississauga',
  };

  test('creates a senior, returns a token and never returns the password hash', async () => {
    const res = await api().post('/api/auth/register').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ role: 'senior', email: 'margaret@example.com' });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
  });

  test('creates a caregiver with an empty caregiver profile', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ ...valid, email: 'cg@example.com', role: 'caregiver' });
    expect(res.status).toBe(201);
    expect(res.body.user.caregiver).toBeDefined();
  });

  test('rejects a duplicate email (case-insensitive) with 409', async () => {
    await api().post('/api/auth/register').send(valid);
    const res = await api()
      .post('/api/auth/register')
      .send({ ...valid, email: 'MARGARET@example.com' });
    expect(res.status).toBe(409);
  });

  test.each([
    ['short', 'Ab1'],
    ['no uppercase', 'password1'],
    ['no lowercase', 'PASSWORD1'],
    ['no number', 'Passwordd'],
  ])('rejects a weak password (%s) with 400 and a field error', async (_label, password) => {
    const res = await api()
      .post('/api/auth/register')
      .send({ ...valid, password });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field: 'password' })]),
    );
  });

  test('does not allow signing up as admin', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ ...valid, role: 'admin' });
    expect(res.status).toBe(400);
  });

  test('rejects an invalid email and missing name', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ ...valid, email: 'not-an-email', name: '' });
    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'name']));
  });

  test('returns 400 for malformed JSON', async () => {
    const res = await api()
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    expect(res.status).toBe(400);
  });
});

describe('Auth – login & me', () => {
  test('logs in with correct credentials', async () => {
    const { user } = await registerUser('senior');
    const res = await api().post('/api/auth/login').send({ email: user.email, password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
  });

  test('wrong password and unknown email give the SAME 401 message', async () => {
    const { user } = await registerUser('senior');
    const wrongPw = await api()
      .post('/api/auth/login')
      .send({ email: user.email, password: 'Wrong1234' });
    const noUser = await api()
      .post('/api/auth/login')
      .send({ email: 'nobody@test.com', password: 'Wrong1234' });
    expect(wrongPw.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(wrongPw.body.error.message).toBe(noUser.body.error.message);
  });

  test('GET /me returns the current user with a valid token', async () => {
    const { auth, user } = await registerUser('caregiver');
    const res = await api().get('/api/auth/me').set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(res.body.user._id).toBe(user._id);
  });

  test('GET /me without a token → 401', async () => {
    const res = await api().get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  test('GET /me with a forged token → 401', async () => {
    const jwt = require('jsonwebtoken');
    const fake = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, 'some-other-secret');
    const res = await api().get('/api/auth/me').set('Authorization', `Bearer ${fake}`);
    expect(res.status).toBe(401);
  });

  test('GET /me with an expired token → 401', async () => {
    const jwt = require('jsonwebtoken');
    const { user } = await registerUser('senior');
    const expired = jwt.sign({ sub: user._id }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await api().get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  test('admin can log in (created by seed only)', async () => {
    const admin = await createAdmin();
    const res = await api().get('/api/auth/me').set('Authorization', admin.auth);
    expect(res.body.user.role).toBe('admin');
  });
});

describe('General', () => {
  test('unknown API route → 404 JSON', async () => {
    const res = await api().get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/not found/i);
  });

  test('health-check works', async () => {
    const res = await api().get('/api/health-check');
    expect(res.body).toEqual({ status: 'ok' });
  });
});
