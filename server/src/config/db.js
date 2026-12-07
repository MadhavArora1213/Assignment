import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Single owned connection to MongoDB with process-level error handling —
 * the API refuses to serve on a broken database rather than returning
 * misleading 500s for every request.
 */
export async function connectDatabase(uri = env.MONGODB_URI) {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (err) => {
    // eslint-disable-next-line no-console
    console.error(`MongoDB connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    // eslint-disable-next-line no-console
    console.warn('MongoDB disconnected');
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
  });

  // eslint-disable-next-line no-console
  console.log(`MongoDB connected → ${mongoose.connection.name}`);
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
