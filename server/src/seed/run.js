/**
 * `npm run seed` – wipe the database and load fresh demo data.
 * In local demo mode, STOP `npm run dev` first (only one process can open server/.data).
 */
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase, DEMO_PASSWORD } = require('./seedData');

(async () => {
  try {
    const { mode } = await connectDB();
    console.log(`Connected (${mode}). Seeding…`);
    await seedDatabase();
    console.log('✔ Demo data loaded.');
    console.log(`  Senior:    margaret@careconnect.demo / ${DEMO_PASSWORD}`);
    console.log(`  Caregiver: priya@careconnect.demo    / ${DEMO_PASSWORD}`);
    console.log(`  Admin:     admin@careconnect.demo    / ${DEMO_PASSWORD}`);
  } catch (err) {
    console.error('✖ Seeding failed:', err.message);
    if (/lock|already in use|exited/i.test(err.message)) {
      console.error('  Tip: stop the running dev server first (Ctrl+C), then run the seed again.');
    }
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
})();
