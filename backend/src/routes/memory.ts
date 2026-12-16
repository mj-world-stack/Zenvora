import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { Memory, IMemory } from '../models/Memory';
import { logger } from '../index';

const router = Router();

const createMemorySchema = z.object({
  type: z.enum(['preference', 'fact', 'workflow', 'project', 'context']),
  key: z.string().min(1).max(200),
  value: z.any(),
  confidence: z.number().min(0).max(1).optional(),
  source: z.enum(['user', 'inferred', 'imported']).optional(),
  tags: z.array(z.string().max(50)).optional(),
  expiresAt: z.string().datetime().optional(),
});

const updateMemorySchema = z.object({
  value: z.any().optional(),
  confidence: z.number().min(0).max(1).optional(),
  tags: z.array(z.string().max(50)).optional(),
  expiresAt: z.string().datetime().optional(),
});

router.get('/', asyncHandler(async (req: AuthRequest, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const skip = (page - 1) * limit;
  const type = req.query.type as string;
  const tag = req.query.tag as string;

  const query: any = { userId: req.user!.id };
  if (type) query.type = type;
  if (tag) query.tags = tag;

  const [memories, total] = await Promise.all([
    Memory.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    Memory.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: memories,
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}));

router.post('/', asyncHandler(async (req: AuthRequest, res) => {
  const data = createMemorySchema.parse(req.body);

  const memory = await Memory.create({
    userId: new mongoose.Types.ObjectId(req.user!.id),
    type: data.type,
    key: data.key,
    value: data.value,
    confidence: data.confidence ?? 1,
    source: data.source ?? 'user',
    tags: data.tags ?? [],
    expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
  });

  res.status(201).json({ success: true, data: memory });
}));

router.get('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const memory = await Memory.findOne({ _id: req.params.id, userId: req.user!.id });
  if (!memory) {
    throw new AppError(404, 'NOT_FOUND', 'Memory not found');
  }
  res.json({ success: true, data: memory });
}));

router.patch('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const data = updateMemorySchema.parse(req.body);

  const memory = await Memory.findOneAndUpdate(
    { _id: req.params.id, userId: req.user!.id },
    { $set: data },
    { new: true }
  );

  if (!memory) {
    throw new AppError(404, 'NOT_FOUND', 'Memory not found');
  }

  res.json({ success: true, data: memory });
}));

router.delete('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const memory = await Memory.findOneAndDelete({ _id: req.params.id, userId: req.user!.id });
  if (!memory) {
    throw new AppError(404, 'NOT_FOUND', 'Memory not found');
  }
  res.json({ success: true, message: 'Memory deleted' });
}));

router.delete('/', asyncHandler(async (req: AuthRequest, res) => {
  const { type, tag, olderThan } = req.query;

  const query: any = { userId: req.user!.id };
  if (type) query.type = type;
  if (tag) query.tags = tag;
  if (olderThan) query.createdAt = { $lt: new Date(olderThan as string) };

  const result = await Memory.deleteMany(query);
  res.json({ success: true, message: `Deleted ${result.deletedCount} memories` });
}));

export { router as memoryRoutes };