import 'dotenv/config';
import mongoose from 'mongoose';
import { EXPECTED_DB_NAME, connectDB, disconnectDB } from '../config/db.js';

/**
 * Verifies live MongoDB Atlas connectivity, database identity,
 * and a real write -> read -> delete persistence roundtrip.
 */
const verifyDatabase = async () => {
  try {
    await connectDB();

    const adminDb = mongoose.connection.db.admin();
    const pingResult = await adminDb.ping();

    console.log('[Verify] Ping result:', pingResult);
    console.log(`[Verify] Connected database name: ${mongoose.connection.name}`);

    if (mongoose.connection.name !== EXPECTED_DB_NAME) {
      throw new Error(
        `Expected database "${EXPECTED_DB_NAME}", got "${mongoose.connection.name}"`
      );
    }

    // Perform a real write/read/delete roundtrip on a temporary collection
    const testCollection = mongoose.connection.db.collection('_connection_checks');
    const probeDoc = {
      platform: 'RaahX',
      checkedAt: new Date(),
      note: 'Phase 2 real MongoDB Atlas connectivity probe'
    };

    const insertRes = await testCollection.insertOne(probeDoc);
    const foundDoc = await testCollection.findOne({ _id: insertRes.insertedId });

    if (!foundDoc) {
      throw new Error('Write succeeded but read verification failed.');
    }

    await testCollection.deleteOne({ _id: insertRes.insertedId });

    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log(
      `[Verify] Read/Write/Delete roundtrip passed. Existing collections (${collections.length}):`,
      collections.map((c) => c.name)
    );
  } catch (error) {
    console.error(`[Verify Failed] ${error.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

verifyDatabase();

