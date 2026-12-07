import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import app from './app.js';

/**
 * Server entry: validate config → connect database → listen.
 * Exits loudly on failure instead of serving a half-alive API.
 */
async function start() {
  try {
    await connectDatabase();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`Could not connect to MongoDB (${err.message}). Is the database running?`);
    process.exit(1);
  }

  const server = app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`OCAI Awards API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = async (signal) => {
    // eslint-disable-next-line no-console
    console.log(`\n${signal} received — shutting down.`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
