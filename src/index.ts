import express from 'express';
import http from 'http';
import cors from 'cors';
import { config } from './config';
import logger from './utils/logger';
import tokenRoutes from './routes/tokens';
import { WebSocketService } from './services/websocket';
import { cacheService } from './services/cache';

const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (WebSocket demo client)
app.use(express.static('public'));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    cache: cacheService.isAvailable() ? 'connected' : 'disconnected',
  });
});

// API Routes
app.use('/api/tokens', tokenRoutes);

// Initialize WebSocket
const wsService = new WebSocketService(server);
wsService.startUpdates();

// Error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
  });
});

// Start server
const PORT = config.server.port;

server.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${config.server.nodeEnv}`);
  logger.info(`Redis cache: ${cacheService.isAvailable() ? 'enabled' : 'disabled (running without cache)'}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  wsService.stopUpdates();
  await cacheService.close();
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  wsService.stopUpdates();
  await cacheService.close();
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

