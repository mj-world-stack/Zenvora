import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import mongoose from 'mongoose';
import Redis from 'ioredis';
import winston from 'winston';

import { authRoutes } from './routes/auth';
import { conversationRoutes } from './routes/conversations';
import { aiRoutes } from './routes/ai';
import { agentRoutes } from './routes/agent';
import { memoryRoutes } from './routes/memory';
import { deviceRoutes } from './routes/devices';
import { fileRoutes } from './routes/files';
import { healthRoutes } from './routes/health';

import { errorHandler } from './middleware/errorHandler';
import { authMiddleware } from './middleware/auth';
import { rateLimiter } from './middleware/rateLimiter';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

const app = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(rateLimiter);

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/conversations', authMiddleware, conversationRoutes);
app.use('/api/ai', authMiddleware, aiRoutes);
app.use('/api/agent', authMiddleware, agentRoutes);
app.use('/api/memory', authMiddleware, memoryRoutes);
app.use('/api/devices', authMiddleware, deviceRoutes);
app.use('/api/files', authMiddleware, fileRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 3001;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/circlebubble';
const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

let redis: Redis | null = null;

async function connectDatabase(): Promise<void> {
  try {
    await mongoose.connect(MONGODB_URI);
    logger.info('Connected to MongoDB');
  } catch (error) {
    logger.error('Failed to connect to MongoDB:', error);
    throw error;
  }
}

async function connectRedis(): Promise<void> {
  try {
    redis = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryDelayOnFailover: 100,
      enableReadyCheck: true,
      lazyConnect: true,
    });

    redis.on('connect', () => logger.info('Connected to Redis'));
    redis.on('error', (err) => logger.error('Redis error:', err));

    await redis.connect();
  } catch (error) {
    logger.warn('Failed to connect to Redis, continuing without cache:', error);
    redis = null;
  }
}

io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);

  socket.on('join-conversation', (conversationId: string) => {
    socket.join(`conversation:${conversationId}`);
    logger.debug(`Socket ${socket.id} joined conversation ${conversationId}`);
  });

  socket.on('leave-conversation', (conversationId: string) => {
    socket.leave(`conversation:${conversationId}`);
  });

  socket.on('voice-session-start', (data: { conversationId: string; userId: string }) => {
    socket.join(`voice:${data.conversationId}`);
    socket.to(`voice:${data.conversationId}`).emit('voice-session-started', { userId: data.userId });
  });

  socket.on('voice-chunk', (data: { conversationId: string; chunk: Buffer; userId: string }) => {
    socket.to(`voice:${data.conversationId}`).emit('voice-chunk', { chunk: data.chunk, userId: data.userId });
  });

  socket.on('voice-session-end', (data: { conversationId: string; userId: string }) => {
    socket.to(`voice:${data.conversationId}`).emit('voice-session-ended', { userId: data.userId });
    socket.leave(`voice:${data.conversationId}`);
  });

  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
});

async function startServer(): Promise<void> {
  try {
    await connectDatabase();
    await connectRedis();

    httpServer.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await mongoose.connection.close();
  if (redis) await redis.quit();
  httpServer.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await mongoose.connection.close();
  if (redis) await redis.quit();
  httpServer.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

startServer();

export { app, io, redis, logger };