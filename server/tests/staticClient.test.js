/*
 * In production one server serves both the API and the built React app (client/dist).
 * These tests use a tiny fake "dist" folder so they don't depend on running a real build.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const request = require('supertest');
const createApp = require('../src/app');

describe('Serving the built front end', () => {
  let dist;
  let app;

  beforeAll(() => {
    dist = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-dist-'));
    fs.mkdirSync(path.join(dist, 'assets'));
    fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><title>CareConnect</title>');
    fs.writeFileSync(path.join(dist, 'assets', 'app-abc123.js'), 'console.log("hi")');
    app = createApp({ clientDistPath: dist });
  });

  afterAll(() => fs.rmSync(dist, { recursive: true, force: true }));

  test('serves index.html at the root', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>CareConnect</title>');
  });

  test('serves index.html for React Router pages (SPA fallback)', async () => {
    const res = await request(app).get('/dashboard').set('Accept', 'text/html');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
  });

  test('serves hashed assets with long-term caching', async () => {
    const res = await request(app).get('/assets/app-abc123.js');
    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toMatch(/immutable/);
  });

  test('unknown /api routes still return JSON 404, not the web page', async () => {
    const res = await request(app).get('/api/nope').set('Accept', 'text/html');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/not found/i);
  });

  test('the API keeps working alongside the front end', async () => {
    const res = await request(app).get('/api/health-check');
    expect(res.body).toEqual({ status: 'ok' });
  });
});
