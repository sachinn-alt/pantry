import { getDatabaseStatus } from '../config/db.js';

/**
 * Reports API uptime and live MongoDB connectivity.
 */
export function getHealth(_req, res) {
  const database = getDatabaseStatus();
  const isHealthy = database.readyState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    data: {
      service: 'pantry-api',
      uptimeSeconds: Math.round(process.uptime()),
      database,
      timestamp: new Date().toISOString(),
    },
  });
}
