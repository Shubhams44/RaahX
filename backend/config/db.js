import mongoose from 'mongoose';

const EXPECTED_DB_NAME = 'smart_placement_tracker';
let listenersRegistered = false;

/**
 * Registers Mongoose connection lifecycle listeners once to track
 * runtime disconnects, reconnections, and errors.
 */
const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log(
      `[DB] Connected to MongoDB Atlas | Host: ${mongoose.connection.host} | Database: ${mongoose.connection.name}`
    );
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] Runtime connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] Disconnected from MongoDB.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('[DB] Reconnected to MongoDB.');
  });
};

/**
 * Establishes the initial MongoDB Atlas connection using MONGODB_URI.
 * Throws/exits on failure so the HTTP server never starts without a live DB.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI?.trim();

  if (!mongoUri) {
    throw new Error(
      'MONGODB_URI is missing. Create backend/.env from backend/.env.example and set your MongoDB Atlas connection string.'
    );
  }

  if (mongoUri.includes('<username>') || mongoUri.includes('<password>')) {
    throw new Error(
      'MONGODB_URI still contains placeholder credentials (<username> or <password>). Update backend/.env with your actual MongoDB Atlas user credentials.'
    );
  }

  registerConnectionListeners();

  // Fail fast during initial startup instead of buffering operations indefinitely
  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(mongoUri, {
    dbName: EXPECTED_DB_NAME,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: 10
  });

  return conn;
};

/**
 * Gracefully closes the active Mongoose connection during process shutdown.
 */
const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('[DB] MongoDB connection closed cleanly.');
  }
};

export { EXPECTED_DB_NAME, connectDB, disconnectDB };

