import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { Device, IDevice } from '../models/Device';
import { logger } from '../index';

const router = Router();

const registerDeviceSchema = z.object({
  name: z.string().min(1).max(100),
  platform: z.enum(['macos', 'windows', 'linux', 'android', 'ios', 'web']),
  deviceId: z.string().min(1),
  pushToken: z.string().optional(),
  capabilities: z.array(z.string()).optional(),
});

const updateDeviceSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  pushToken: z.string().optional(),
  capabilities: z.array(z.string()).optional(),
  isCurrent: z.boolean().optional(),
});

router.get('/', asyncHandler(async (req: AuthRequest, res) => {
  const devices = await Device.find({ userId: req.user!.id, isRevoked: false })
    .sort({ lastActive: -1 });

  res.json({ success: true, data: devices });
}));

router.post('/register', asyncHandler(async (req: AuthRequest, res) => {
  const data = registerDeviceSchema.parse(req.body);

  let device = await Device.findOne({ deviceId: data.deviceId });

  if (device) {
    if (device.userId.toString() !== req.user!.id) {
      throw new AppError(409, 'DEVICE_REGISTERED', 'This device is registered to another account');
    }
    device.name = data.name;
    device.platform = data.platform;
    device.pushToken = data.pushToken;
    device.capabilities = data.capabilities || [];
    device.lastActive = new Date();
    device.isCurrent = true;
    await device.save();
  } else {
    // Revoke current device if any
    await Device.updateMany(
      { userId: req.user!.id, isCurrent: true },
      { isCurrent: false }
    );

    device = await Device.create({
      userId: new mongoose.Types.ObjectId(req.user!.id),
      name: data.name,
      platform: data.platform,
      deviceId: data.deviceId,
      pushToken: data.pushToken,
      capabilities: data.capabilities || [],
      lastActive: new Date(),
      isCurrent: true,
    });
  }

  res.status(201).json({ success: true, data: device });
}));

router.patch('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const data = updateDeviceSchema.parse(req.body);

  const device = await Device.findOneAndUpdate(
    { _id: req.params.id, userId: req.user!.id },
    { $set: { ...data, lastActive: new Date() } },
    { new: true }
  );

  if (!device) {
    throw new AppError(404, 'NOT_FOUND', 'Device not found');
  }

  if (data.isCurrent) {
    await Device.updateMany(
      { userId: req.user!.id, _id: { $ne: device._id } },
      { isCurrent: false }
    );
  }

  res.json({ success: true, data: device });
}));

router.delete('/:id', asyncHandler(async (req: AuthRequest, res) => {
  const device = await Device.findOneAndUpdate(
    { _id: req.params.id, userId: req.user!.id },
    { isRevoked: true },
    { new: true }
  );

  if (!device) {
    throw new AppError(404, 'NOT_FOUND', 'Device not found');
  }

  res.json({ success: true, message: 'Device revoked' });
}));

router.post('/:id/heartbeat', asyncHandler(async (req: AuthRequest, res) => {
  const device = await Device.findOneAndUpdate(
    { _id: req.params.id, userId: req.user!.id },
    { lastActive: new Date() },
    { new: true }
  );

  if (!device) {
    throw new AppError(404, 'NOT_FOUND', 'Device not found');
  }

  res.json({ success: true, data: device });
}));

export { router as deviceRoutes };