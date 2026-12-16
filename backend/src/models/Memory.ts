import mongoose, { Document, Schema } from 'mongoose';

export interface IMemory extends Document {
  userId: mongoose.Types.ObjectId;
  type: 'preference' | 'fact' | 'workflow' | 'project' | 'context';
  key: string;
  value: mongoose.Schema.Types.Mixed;
  confidence: number;
  source: 'user' | 'inferred' | 'imported';
  tags: string[];
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const memorySchema = new Schema<IMemory>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['preference', 'fact', 'workflow', 'project', 'context'],
    required: true,
  },
  key: {
    type: String,
    required: true,
    maxlength: 200,
  },
  value: {
    type: Schema.Types.Mixed,
    required: true,
  },
  confidence: {
    type: Number,
    default: 1,
    min: 0,
    max: 1,
  },
  source: {
    type: String,
    enum: ['user', 'inferred', 'imported'],
    default: 'user',
  },
  tags: [{
    type: String,
    maxlength: 50,
  }],
  expiresAt: {
    type: Date,
  },
}, {
  timestamps: true,
});

memorySchema.index({ userId: 1, type: 1 });
memorySchema.index({ userId: 1, key: 1 });
memorySchema.index({ userId: 1, tags: 1 });
memorySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Memory = mongoose.model<IMemory>('Memory', memorySchema);