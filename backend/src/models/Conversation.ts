import mongoose, { Document, Schema } from 'mongoose';

export interface IMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  type?: 'text' | 'voice' | 'screen' | 'file' | 'code';
  metadata?: {
    screenContext?: string;
    fileContext?: string;
    voiceDuration?: number;
    model?: string;
    tokens?: number;
  };
}

export interface IConversation extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  messages: IMessage[];
  model: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>({
  id: { type: String, required: true },
  role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  type: { type: String, enum: ['text', 'voice', 'screen', 'file', 'code'] },
  metadata: {
    screenContext: { type: String },
    fileContext: { type: String },
    voiceDuration: { type: Number },
    model: { type: String },
    tokens: { type: Number },
  },
}, { _id: false });

const conversationSchema = new Schema<IConversation>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  title: {
    type: String,
    required: true,
    maxlength: 200,
  },
  messages: [messageSchema],
  model: {
    type: String,
    default: 'gpt-4',
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

conversationSchema.index({ userId: 1, updatedAt: -1 });
conversationSchema.index({ userId: 1, isActive: 1 });

export const Conversation = mongoose.model<IConversation>('Conversation', conversationSchema);