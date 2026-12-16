import mongoose, { Document, Schema } from 'mongoose';

export interface IDevice extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  platform: 'macos' | 'windows' | 'linux' | 'android' | 'ios' | 'web';
  deviceId: string;
  pushToken?: string;
  capabilities: string[];
  lastActive: Date;
  isCurrent: boolean;
  isRevoked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const deviceSchema = new Schema<IDevice>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    maxlength: 100,
  },
  platform: {
    type: String,
    enum: ['macos', 'windows', 'linux', 'android', 'ios', 'web'],
    required: true,
  },
  deviceId: {
    type: String,
    required: true,
    unique: true,
  },
  pushToken: {
    type: String,
  },
  capabilities: [{
    type: String,
  }],
  lastActive: {
    type: Date,
    default: Date.now,
  },
  isCurrent: {
    type: Boolean,
    default: false,
  },
  isRevoked: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
});

deviceSchema.index({ userId: 1, deviceId: 1 }, { unique: true });
deviceSchema.index({ userId: 1, isCurrent: 1 });

export const Device = mongoose.model<IDevice>('Device', deviceSchema);