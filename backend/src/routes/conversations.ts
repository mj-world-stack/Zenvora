import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { Conversation, IConversation } from '../models/Conversation';
import { logger } from '../index';

const router = Router();

const createConversationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  model: z.string().optional(),
});

const updateConversationSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  isActive: z.boolean().optional(),
});

const addMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string(),
  type: z.enum(['text', 'voice', 'screen', 'file', 'code']).optional(),
  metadata: z.object({
    screenContext: z.string().optional(),
    fileContext: z.string().optional(),
    voiceDuration: z.number().optional(),
    model: z.string().optional(),
    tokens: z.number().optional(),
  }).optional(),
});

router.get('/', asyncHandler(async (req: AuthRequest, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const [conversations, total] = await Promise.all([
    Conversation.find({ userId: req.user!.id })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('title model isActive createdAt updatedAt messages'),
    Conversation.countDocuments({ userId: req.user!.id }),
  ]);

  res.json({
    success: true,
    data: conversations.map(c => ({
      id: c.id,
      title: c.title,
      model: c.model,
      isActive: c.isActive,
      messageCount: c.messages.length,
      lastMessage: c.messages[c.messages.length - 1] || null,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}));

router.post('/', asyncHandler(async (req: AuthRequest, res) => {
  const data = createConversationSchema.parse(req.body);

  const conversation = await Conversation.create({
    userId: new mongoose.Types.ObjectId(req.user!.id),
    title: data.title || 'New Conversation',
    model: data.model || 'gpt-4',
    messages: [],
    isActive: true,
  });

  res.status(201).json({
    success: true,
    data: {
      id: conversation.id,
      title: conversation.title,
      model: conversation.model,
      isActive: conversation.isActive,
      messages: conversation.messages,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    },
  });
}));

router.get('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    userId: req.user!.id,
  });

  if (!conversation) {
    throw new AppError(404, 'NOT_FOUND', 'Conversation not found');
  }

  res.json({
    success: true,
    data: {
      id: conversation.id,
      title: conversation.title,
      model: conversation.model,
      isActive: conversation.isActive,
      messages: conversation.messages,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    },
  });
}));

router.patch('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const data = updateConversationSchema.parse(req.body);

  const conversation = await Conversation.findOneAndUpdate(
    { _id: req.params.id, userId: req.user!.id },
    { $set: data },
    { new: true }
  );

  if (!conversation) {
    throw new AppError(404, 'NOT_FOUND', 'Conversation not found');
  }

  res.json({
    success: true,
    data: {
      id: conversation.id,
      title: conversation.title,
      model: conversation.model,
      isActive: conversation.isActive,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    },
  });
}));

router.delete('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const conversation = await Conversation.findOneAndDelete({
    _id: req.params.id,
    userId: req.user!.id,
  });

  if (!conversation) {
    throw new AppError(404, 'NOT_FOUND', 'Conversation not found');
  }

  res.json({ success: true, message: 'Conversation deleted' });
}));

router.post('/:id/messages', asyncHandler(async (req: AuthRequest, res) => {
  const data = addMessageSchema.parse(req.body);

  const conversation = await Conversation.findOne({
    _id: req.params.id,
    userId: req.user!.id,
  });

  if (!conversation) {
    throw new AppError(404, 'NOT_FOUND', 'Conversation not found');
  }

  const message = {
    id: new mongoose.Types.ObjectId().toString(),
    ...data,
    timestamp: new Date(),
  };

  conversation.messages.push(message);
  conversation.updatedAt = new Date();
  await conversation.save();

  res.status(201).json({
    success: true,
    data: message,
  });
}));

router.delete('/:id/messages/:messageId', asyncHandler(async (req: AuthRequest, res) => {
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    userId: req.user!.id,
  });

  if (!conversation) {
    throw new AppError(404, 'NOT_FOUND', 'Conversation not found');
  }

  conversation.messages = conversation.messages.filter(m => m.id !== req.params.messageId);
  conversation.updatedAt = new Date();
  await conversation.save();

  res.json({ success: true, message: 'Message deleted' });
}));

export { router as conversationRoutes };