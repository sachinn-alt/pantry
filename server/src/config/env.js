import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parsedPort = Number.parseInt(process.env.PORT ?? '5000', 10);

export const env = {
  port: Number.isNaN(parsedPort) || parsedPort <= 0 ? 5000 : parsedPort,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  mongodbUri: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/pantry',
  mongodbTestUri: process.env.MONGODB_TEST_URI ?? 'mongodb://127.0.0.1:27017/pantry_test',
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
};
