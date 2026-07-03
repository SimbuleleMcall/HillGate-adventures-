import 'dotenv/config';
import app from './app';
import { pool } from './config/database';
import { redis } from './config/redis';
import logger from './config/logger';

const PORT = parseInt(process.env.PORT || '4000', 10);

async function startServer() {
  try {
    // Test DB connection
    await pool.query('SELECT NOW()');
    logger.info('✅ PostgreSQL connected');

    // Test Redis
    await redis.ping();
    logger.info('✅ Redis connected');

    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`🚀 Hill Gate API running on port ${PORT} [${process.env.NODE_ENV}]`);
    });
  } catch (err) {
    logger.error('❌ Server startup failed:', err);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received — shutting down gracefully');
  await pool.end();
  await redis.quit();
  process.exit(0);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection:', reason);
});

startServer();
