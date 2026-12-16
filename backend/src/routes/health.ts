import { Router } from 'express';
import mongoose from 'mongoose';
import { redis } from '../index';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.get('/', asyncHandler(async (_req, res) => {
  const mongoStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  const redisStatus = redis?.status === 'ready' ? 'connected' : 'disconnected';

  const isHealthy = mongoStatus === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    success: true,
    data: {
      status: isHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      services: {
        mongodb: mongoStatus,
        redis: redisStatus,
      },
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        external: Math.round(process.memoryUsage().external / 1024 / 1024),
      },
    },
  });
}));

router.get('/ready', asyncHandler(async (_req, res) => {
  const mongoReady = mongoose.connection.readyState === 1;
  const redisReady = redis?.status === 'ready';

  const ready = mongoReady;

  res.status(ready ? 200 : 503).json({
    success: true,
    data: {
      ready,
      mongodb: mongoReady,
      redis: redisReady,
    },
  });
}));

router.get('/live', asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    data: { alive: true, timestamp: new Date().toISOString() },
  });
}));

export { router as healthRoutes };