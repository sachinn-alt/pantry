import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    await connectDatabase(env.mongodbUri);
    console.log(`Connected to MongoDB (${env.mongodbUri})`);

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`Pantry API listening on http://localhost:${env.port}`);
    });

    const shutdown = async (signal) => {
      console.log(`\nReceived ${signal}. Shutting down Pantry server...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start Pantry server:', error.message);
    process.exit(1);
  }
}

startServer();
