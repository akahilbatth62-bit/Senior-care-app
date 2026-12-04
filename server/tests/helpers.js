/*
 * Test helpers: create users and get their tokens in one line, so each test
 * reads like a story ("given a senior and a caregiver, when …, then …").
 */
const request = require('supertest');
const createApp = require('../src/app');
const { User } = require('../src/models');

const app = createApp();
const api = () => request(app);
const PASSWORD = 'Str0ngPass';

let counter = 0;

/** Register a user through the real API and return { user, token, auth } */
async function registerUser(role = 'senior', overrides = {}) {
  counter += 1;
  const res = await api()
    .post('/api/auth/register')
    .send({
      name: `${role} ${counter}`,
      email: `${role}${counter}@test.com`,
      password: PASSWORD,
      role,
      city: 'Mississauga',
      ...overrides,
    });
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  return { user: res.body.user, token: res.body.token, auth: `Bearer ${res.body.token}` };
}

/** A caregiver with a full profile (available every day 08:00–20:00). */
async function createCaregiver(profile = {}, overrides = {}) {
  const cg = await registerUser('caregiver', overrides);
  await User.updateOne(
    { _id: cg.user._id },
    {
      caregiver: {
        services: ['companionship', 'personal-care', 'transportation'],
        yearsExperience: 5,
        certifications: ['PSW'],
        hourlyRate: 30,
        availability: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, start: '08:00', end: '20:00' })),
        ...profile,
      },
    },
  );
  return cg;
}

/** Create an admin directly in the DB (admins cannot sign up through the API). */
async function createAdmin() {
  const bcrypt = require('bcryptjs');
  const jwt = require('jsonwebtoken');
  const admin = await User.create({
    name: 'Admin',
    email: `admin${++counter}@test.com`,
    role: 'admin',
    passwordHash: await bcrypt.hash(PASSWORD, 4),
  });
  const token = jwt.sign({ sub: admin._id.toString(), role: 'admin' }, process.env.JWT_SECRET);
  return { user: admin.toJSON(), token, auth: `Bearer ${token}` };
}

/** "YYYY-MM-DD" n days from today (local time, same as the server). */
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

module.exports = { api, app, registerUser, createCaregiver, createAdmin, daysFromNow, PASSWORD };
