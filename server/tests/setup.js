// Test environment must be set before src/config/env.js is imported.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-please-change-test-secret-123456';
process.env.JWT_EXPIRES_IN = '1h';
process.env.SERVE_CLIENT = 'false';

import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { after, before, beforeEach } from 'node:test';

let mongod;

before(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri('smart_medicine_reminder_test');

  const [{ connectDatabase }, { User }, { Medicine }, { Dose }, { PushSubscription }] = await Promise.all([
    import('../src/config/db.js'),
    import('../src/models/User.js'),
    import('../src/models/Medicine.js'),
    import('../src/models/Dose.js'),
    import('../src/models/PushSubscription.js'),
  ]);

  await connectDatabase(uri);
  // Make sure unique indexes (email, dose medicine+instant, push endpoint)
  // exist before the tests exercise them.
  await Promise.all([User.init(), Medicine.init(), Dose.init(), PushSubscription.init()]);
});

beforeEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

after(async () => {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
});
