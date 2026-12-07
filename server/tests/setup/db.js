import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * In-memory MongoDB lifecycle for the test suite.
 * A module-level singleton: with singleFork execution every test file shares
 * one process, so one memory server serves the whole run. Collection wipes
 * between tests keep each case independent.
 */
let memoryServer = null;

export async function startTestDatabase() {
  if (mongoose.connection.readyState === 0) {
    memoryServer = await MongoMemoryServer.create();
    await mongoose.connect(memoryServer.getUri('ocai-test'));
  }
}

export async function resetDatabase() {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function stopTestDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
