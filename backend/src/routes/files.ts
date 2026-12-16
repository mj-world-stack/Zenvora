import { Router } from 'express';
import { z } from 'zod';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { logger } from '../index';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (_req, file, cb) => {
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf',
      'text/plain', 'text/csv', 'text/markdown',
      'application/json',
      'application/zip',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError(400, 'INVALID_FILE_TYPE', 'File type not allowed'));
    }
  },
});

const createFileRecordSchema = z.object({
  filename: z.string(),
  mimetype: z.string(),
  size: z.number(),
  conversationId: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

router.post('/upload', upload.single('file'), asyncHandler(async (req: AuthRequest, res) => {
  if (!req.file) {
    throw new AppError(400, 'NO_FILE', 'No file uploaded');
  }

  const fileId = uuidv4();
  const extension = req.file.originalname.split('.').pop() || '';
  const storageKey = `${req.user!.id}/${fileId}.${extension}`;

  // In production, upload to S3/Cloudinary
  // For now, return mock response
  const fileRecord = {
    id: fileId,
    filename: req.file.originalname,
    mimetype: req.file.mimetype,
    size: req.file.size,
    storageKey,
    url: `/api/files/${fileId}/download`,
    uploadedAt: new Date(),
    conversationId: req.body.conversationId,
    metadata: req.body.metadata ? JSON.parse(req.body.metadata) : {},
  };

  logger.info('File uploaded', { fileId, userId: req.user!.id, filename: req.file.originalname });

  res.status(201).json({ success: true, data: fileRecord });
}));

router.post('/records', asyncHandler(async (req: AuthRequest, res) => {
  const data = createFileRecordSchema.parse(req.body);

  const fileRecord = {
    id: uuidv4(),
    ...data,
    uploadedAt: new Date(),
  };

  res.status(201).json({ success: true, data: fileRecord });
}));

router.get('/:id', asyncHandler(async (req: AuthRequest, res) => {
  // In production, fetch from database
  const fileRecord = {
    id: req.params.id,
    filename: 'example.pdf',
    mimetype: 'application/pdf',
    size: 1024000,
    storageKey: `${req.user!.id}/${req.params.id}.pdf`,
    url: `/api/files/${req.params.id}/download`,
    uploadedAt: new Date(),
  };

  res.json({ success: true, data: fileRecord });
}));

router.get('/:id/download', asyncHandler(async (req: AuthRequest, res) => {
  // In production, stream from S3/Cloudinary
  // For now, return 404
  throw new AppError(404, 'NOT_FOUND', 'File storage not configured');
}));

router.delete('/:id', asyncHandler(async (req: AuthRequest, res) => {
  // In production, delete from S3 and database
  logger.info('File deleted', { fileId: req.params.id, userId: req.user!.id });
  res.json({ success: true, message: 'File deleted' });
}));

export { router as fileRoutes };