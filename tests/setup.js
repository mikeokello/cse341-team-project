import 'dotenv/config';
import { afterAll, beforeAll, beforeEach } from 'vitest';
import { closeDb, connectToDb, getDb } from '../src/db/connect.js';
import { initializeDatabase } from '../src/db/initialize.js';

beforeAll(async () => {
  // Use your existing Atlas URI from .env
  const connectionString = process.env.MONGODB_URI || process.env.MONGODB_TEST_URI;
  if (!connectionString) {
    throw new Error('MONGODB_URI not found in .env - add it to run tests');
  }
  await connectToDb({
    connectionString,
    databaseName: 'kizuna-rail-test'
  });
});

beforeEach(async () => {
  const db = getDb();
  await db.dropDatabase();
  await initializeDatabase(db);
});

afterAll(async () => {
  await closeDb();
});