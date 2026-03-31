import dotenv from 'dotenv';
import app from './index';
import fs from 'fs';
import path from 'path';
import https from 'https';
import http from 'http';
import { initializeDatabase } from './config/database';
import { initializeSocket } from './config/socket';
import { logger } from './config/logger';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const USE_HTTPS = process.env.USE_HTTPS !== 'false';

async function startServer() {
  try {
    await initializeDatabase();
    logger.info('Database initialized successfully');

    let server: https.Server | http.Server;

    if (USE_HTTPS) {
      const options = {
        key: fs.readFileSync(path.join(__dirname, './certs/localhost+1-key.pem')),
        cert: fs.readFileSync(path.join(__dirname, './certs/localhost+1.pem')),
      };
      server = https.createServer(options, app);
    } else {
      server = http.createServer(app);
    }

    initializeSocket(server);
    logger.info('Socket.io initialized successfully');

    server.listen(PORT, '0.0.0.0', () => {
      const protocol = USE_HTTPS ? 'https' : 'http';
      logger.info(`Server running in ${NODE_ENV} mode on port ${PORT} (${protocol})`);
      logger.info(
        `API available at ${protocol}://localhost:${PORT}${process.env.API_PREFIX || '/api'}`
      );
      logger.info(`WebSocket available at ws://localhost:${PORT}`);
      logger.info(`Health check at ${protocol}://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');
  process.exit(0);
});

process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason: unknown, promise: Promise<unknown>) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);

  if (reason instanceof Error) {
    logger.error('Error stack:', reason.stack);
  }

  process.exit(1);
});

startServer();
