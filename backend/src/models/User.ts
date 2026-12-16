import mongoose, { Document, Schema } from 'mongoose';

export interface VoiceSettings {
  language: string;
  voice: string;
  speed: number;
  pitch: number;
  volume: number;
  autoPlay: boolean;
  interruptible: boolean;
}

export interface BubbleConfig {
  x: number;
  y: number;
  size: number;
  alwaysOnTop: boolean;
  clickThrough: boolean;
  reducedMotion: boolean;
  theme: 'light' | 'dark' | 'system';
  language: string;
  voiceEnabled: boolean;
  proactiveEnabled: boolean;
}

export interface ProactiveSettings {
  enabled: boolean;
  quietMode: boolean;
  frequency: 'low' | 'medium' | 'high';
  excludedApps: string[];
  doNotDisturb: {
    enabled: boolean;
    schedule?: { start: string; end: string };
  };
}

export interface PrivacySettings {
  screenCapture: 'never' | 'on-demand' | 'continuous';
  dataRetention: number;
  analytics: boolean;
  crashReports: boolean;
}

export interface AISettings {
  defaultProvider: string;
  defaultModel: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
}

export interface NotificationSettings {
  enabled: boolean;
  sound: boolean;
  duration: number;
}

export interface UserSettings {
  language: string;
  theme: 'light' | 'dark' | 'system';
  voice: VoiceSettings;
  bubble: BubbleConfig;
  proactive: ProactiveSettings;
  privacy: PrivacySettings;
  ai: AISettings;
  shortcuts: Record<string, string>;
  notifications: NotificationSettings;
}

export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  avatar?: string;
  settings: UserSettings;
  lastLoginAt?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const voiceSettingsSchema = new Schema<VoiceSettings>({
  language: { type: String, default: 'en' },
  voice: { type: String, default: 'default' },
  speed: { type: Number, default: 1, min: 0.5, max: 2 },
  pitch: { type: Number, default: 1, min: 0.5, max: 2 },
  volume: { type: Number, default: 0.8, min: 0, max: 1 },
  autoPlay: { type: Boolean, default: true },
  interruptible: { type: Boolean, default: true },
}, { _id: false });

const bubbleConfigSchema = new Schema<BubbleConfig>({
  x: { type: Number, default: 100 },
  y: { type: Number, default: 100 },
  size: { type: Number, default: 64, min: 48, max: 96 },
  alwaysOnTop: { type: Boolean, default: true },
  clickThrough: { type: Boolean, default: false },
  reducedMotion: { type: Boolean, default: false },
  theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
  language: { type: String, default: 'en' },
  voiceEnabled: { type: Boolean, default: true },
  proactiveEnabled: { type: Boolean, default: true },
}, { _id: false });

const proactiveSettingsSchema = new Schema<ProactiveSettings>({
  enabled: { type: Boolean, default: true },
  quietMode: { type: Boolean, default: false },
  frequency: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  excludedApps: [{ type: String }],
  doNotDisturb: {
    enabled: { type: Boolean, default: false },
    schedule: {
      start: { type: String },
      end: { type: String },
    },
  },
}, { _id: false });

const privacySettingsSchema = new Schema<PrivacySettings>({
  screenCapture: { type: String, enum: ['never', 'on-demand', 'continuous'], default: 'on-demand' },
  dataRetention: { type: Number, default: 30, min: 1, max: 365 },
  analytics: { type: Boolean, default: false },
  crashReports: { type: Boolean, default: true },
}, { _id: false });

const aiSettingsSchema = new Schema<AISettings>({
  defaultProvider: { type: String, default: 'openai' },
  defaultModel: { type: String, default: 'gpt-4' },
  temperature: { type: Number, default: 0.7, min: 0, max: 2 },
  maxTokens: { type: Number, default: 4096, min: 512, max: 8192 },
  systemPrompt: { type: String, default: 'You are Circle Bubble, a helpful AI companion that lives on the user\'s device.' },
}, { _id: false });

const notificationSettingsSchema = new Schema<NotificationSettings>({
  enabled: { type: Boolean, default: true },
  sound: { type: Boolean, default: true },
  duration: { type: Number, default: 5000 },
}, { _id: false });

const userSettingsSchema = new Schema<UserSettings>({
  language: { type: String, default: 'en' },
  theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
  voice: { type: voiceSettingsSchema, default: () => ({}) },
  bubble: { type: bubbleConfigSchema, default: () => ({}) },
  proactive: { type: proactiveSettingsSchema, default: () => ({}) },
  privacy: { type: privacySettingsSchema, default: () => ({}) },
  ai: { type: aiSettingsSchema, default: () => ({}) },
  shortcuts: { type: Map, of: String, default: {} },
  notifications: { type: notificationSettingsSchema, default: () => ({}) },
}, { _id: false });

const userSchema = new Schema<IUser>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    select: false,
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50,
  },
  avatar: {
    type: String,
  },
  settings: {
    type: userSettingsSchema,
    default: () => ({}),
  },
  lastLoginAt: {
    type: Date,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
});

userSchema.index({ email: 1 });
userSchema.index({ createdAt: -1 });

export const User = mongoose.model<IUser>('User', userSchema);