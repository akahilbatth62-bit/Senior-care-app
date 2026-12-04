/**
 * Entry point: connect to the database, seed demo data if needed, then listen.
 */
const env = require('./config/env');
const createApp = require('./app');
const { connectDB, disconnectDB } = require('./config/db');
const { User } = require('./models');
const { seedDatabase } = require('./seed/seedData');

async function main() {
  const { mode } = await connectDB();
  console.log(`✔ MongoDB connected – mode: ${mode}`);

  // Local demo mode: if the database is empty, fill it with demo data automatically,
  // so a beginner sees a working app on the very first `npm run dev`.
  if (!env.mongoUri && (await User.estimatedDocumentCount()) === 0) {
    await seedDatabase();
    console.log('✔ Empty local database – demo data loaded (see README for demo logins)');
  }

  const server = createApp().listen(env.port, () => {
    console.log(`✔ API ready at http://localhost:${env.port}/api`);
  });

  // Graceful shutdown (Ctrl+C) so the local MongoDB process is stopped cleanly.
  const shutdown = async () => {
    server.close();
    await disconnectDB();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('✖ Failed to start the API:', err.message);
  process.exit(1);
});
