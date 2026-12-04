const { toMinutes, dayOfWeek, rangesOverlap, todayString } = require('../src/utils/time');

describe('time utilities', () => {
  test('toMinutes converts HH:MM', () => {
    expect(toMinutes('00:00')).toBe(0);
    expect(toMinutes('09:30')).toBe(570);
  });
  test('dayOfWeek is time-zone independent', () => {
    expect(dayOfWeek('2026-12-07')).toBe(1); // a Monday
  });
  test('rangesOverlap treats touching ranges as NOT overlapping', () => {
    expect(rangesOverlap('10:00', '12:00', '11:00', '13:00')).toBe(true);
    expect(rangesOverlap('10:00', '12:00', '12:00', '13:00')).toBe(false);
  });
  test('todayString formats local dates', () => {
    expect(todayString(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('seed data', () => {
  test('seeds without errors and creates demo logins', async () => {
    const { seedDatabase } = require('../src/seed/seedData');
    const users = await seedDatabase();
    expect(users.margaret.email).toBe('margaret@careconnect.demo');
    expect(users.priya.caregiver.ratingCount).toBeGreaterThanOrEqual(0);
  });
});
