const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { seedIfEmpty } = require('./seeds/seedData');

async function startServer() {
  try {
    const { mode } = await connectDB();

    if (env.nodeEnv !== 'production' && (env.autoSeed || mode === 'memory')) {
      await seedIfEmpty();
    }

    const server = app.listen(env.port, () => {
      console.log(`[API] Quillio server running on http://localhost:${env.port}`);
      console.log(`[API] Health check: http://localhost:${env.port}/api/health`);
      if (mode === 'memory') {
        console.log('[INFO] Running in local in-memory mode. Set SEED_ADMIN_PASSWORD and SEED_WRITER_PASSWORD in backend/.env if seeding sample accounts.');
      }
    });

    const shutdown = async (signal) => {
      console.log(`\n[SYS] ${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[FATAL] Could not start Quillio backend:', err.message);
    process.exit(1);
  }
}

startServer();
