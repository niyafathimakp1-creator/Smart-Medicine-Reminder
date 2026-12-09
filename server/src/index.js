import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env, isProduction } from './config/env.js';
import { runMaintenanceOnce, startScheduler } from './jobs/reminderJob.js';

async function bootstrap() {
  const app = createApp();

  try {
    await connectDatabase();
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ Could not connect to MongoDB:', error.message);
    console.error('   Check MONGODB_URI in server/.env and make sure MongoDB is running (or use MongoDB Atlas).');
    process.exit(1);
  }

  const server = app.listen(env.PORT, () => {
    console.log(`🚀 API listening on http://localhost:${env.PORT}`);
    console.log(`   Environment: ${env.NODE_ENV}${isProduction ? '' : ' (client: http://localhost:5173)'}`);
  });

  startScheduler();

  // Catch up on schedule rows / overdue doses after downtime.
  runMaintenanceOnce()
    .then((result) => {
      if (result.created || result.missed) {
        console.log(`🔄 Boot catch-up: ${result.created} doses created, ${result.missed} auto-missed`);
      }
    })
    .catch((error) => console.error('Boot maintenance failed:', error.message));

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down...`);
    server.close(async () => {
      await disconnectDatabase().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
  });
}

bootstrap();
