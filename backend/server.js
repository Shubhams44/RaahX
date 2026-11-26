import 'dotenv/config';
import env from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import createApp from './app.js';

const app = createApp();
let server;

const startServer = async () => {
  try {
    // Never start HTTP listener if initial MongoDB Atlas connection fails
    await connectDB();

    server = app.listen(env.port, () => {
      console.log(`[Server] RaahX backend running on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error(`[Startup Aborted] Failed to connect to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
