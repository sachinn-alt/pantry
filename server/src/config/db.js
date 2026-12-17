import mongoose from 'mongoose';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connects Mongoose to MongoDB with a short selection timeout so startup failures
 * surface quickly with actionable error diagnostics.
 */
export async function connectDatabase(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI must be configured before connecting to MongoDB.');
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  return mongoose.connection;
}

/**
 * Closes the active Mongoose connection cleanly.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Returns the current Mongoose connection status for health checks.
 */
export function getDatabaseStatus() {
  const state = mongoose.connection.readyState;
  return {
    readyState: state,
    status: READY_STATE_LABELS[state] ?? 'unknown',
    dbName: mongoose.connection.name || null,
  };
}
