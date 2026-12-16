import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { authMiddleware, AuthRequest, generateToken } from '../middleware/auth';
import { User } from '../models/User';
import { logger } from '../index';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2).max(50),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

router.post('/register', asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);

  const existingUser = await User.findOne({ email: data.email.toLowerCase() });
  if (existingUser) {
    throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
  }

  const hashedPassword = await bcrypt.hash(data.password, 12);

  const user = await User.create({
    email: data.email.toLowerCase(),
    password: hashedPassword,
    name: data.name,
    settings: {
      language: 'en',
      theme: 'system',
      voice: {
        language: 'en',
        voice: 'default',
        speed: 1,
        pitch: 1,
        volume: 0.8,
        autoPlay: true,
        interruptible: true,
      },
      bubble: {
        x: 100,
        y: 100,
        size: 64,
        alwaysOnTop: true,
        clickThrough: false,
        reducedMotion: false,
        theme: 'system',
        language: 'en',
        voiceEnabled: true,
        proactiveEnabled: true,
      },
      proactive: {
        enabled: true,
        quietMode: false,
        frequency: 'medium',
        excludedApps: [],
        doNotDisturb: { enabled: false },
      },
      privacy: {
        screenCapture: 'on-demand',
        dataRetention: 30,
        analytics: false,
        crashReports: true,
      },
      ai: {
        defaultProvider: 'openai',
        defaultModel: 'gpt-4',
        temperature: 0.7,
        maxTokens: 4096,
        systemPrompt: 'You are Circle Bubble, a helpful AI companion that lives on the user\'s device.',
      },
      shortcuts: {},
      notifications: { enabled: true, sound: true, duration: 5000 },
    },
  });

  const token = generateToken({ id: user.id, email: user.email, name: user.name });

  res.status(201).json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        settings: user.settings,
        createdAt: user.createdAt,
      },
      token,
    },
  });
}));

router.post('/login', asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);

  const user = await User.findOne({ email: data.email.toLowerCase() });
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const isValid = await bcrypt.compare(data.password, user.password);
  if (!isValid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = generateToken({ id: user.id, email: user.email, name: user.name });

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        settings: user.settings,
        createdAt: user.createdAt,
      },
      token,
    },
  });
}));

router.get('/me', authMiddleware, asyncHandler(async (req: AuthRequest, res) => {
  const user = await User.findById(req.user!.id).select('-password');
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  }

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        settings: user.settings,
        createdAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
      },
    },
  });
}));

router.post('/refresh', authMiddleware, asyncHandler(async (req: AuthRequest, res) => {
  const token = generateToken({ id: req.user!.id, email: req.user!.email, name: req.user!.name });
  res.json({ success: true, data: { token } });
}));

router.post('/logout', authMiddleware, asyncHandler(async (_req: AuthRequest, res) => {
  // In a stateless JWT setup, logout is handled client-side
  // For token blacklisting, we'd need Redis
  res.json({ success: true, message: 'Logged out successfully' });
}));

export { router as authRoutes };