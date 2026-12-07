/**
 * Jest global setup: boots one in-memory MongoDB for the whole run.
 * The URI is exported via the MONGO_MEMORY_URI env var for globalTeardown.
 */
const { MongoMemoryServer } = require('mongodb-memory-server');

module.exports = async function globalSetup() {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGO_MEMORY_URI = mongo.getUri('ocai-test');
  // eslint-disable-next-line no-console
  console.log(`In-memory MongoDB ready at ${process.env.MONGO_MEMORY_URI}`);
};
