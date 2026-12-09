import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB. Safe to call once during boot and once inside tests
 * (mongodb-memory-server swaps MONGODB_URI before importing the app).
 */
export async function connectDatabase(uri = env.MONGODB_URI) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
