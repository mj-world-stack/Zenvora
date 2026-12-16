import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { Conversation } from '../models/Conversation';
import { logger } from '../index';

const router = Router();

const chatSchema = z.object({
  message: z.string().min(1),
  conversationId: z.string().optional(),
  model: z.string().optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().min(1).max(8192).optional(),
  systemPrompt: z.string().optional(),
  stream: z.boolean().optional(),
});

const screenAnalysisSchema = z.object({
  image: z.string(), // base64 encoded
  prompt: z.string().optional(),
  model: z.string().optional(),
});

const voiceSessionSchema = z.object({
  conversationId: z.string(),
  language: z.string().optional(),
});

router.post('/chat', asyncHandler(async (req: AuthRequest, res) => {
  const data = chatSchema.parse(req.body);

  let conversation;
  if (data.conversationId) {
    conversation = await Conversation.findOne({
      _id: data.conversationId,
      userId: req.user!.id,
    });
    if (!conversation) {
      throw new AppError(404, 'NOT_FOUND', 'Conversation not found');
    }
  } else {
    conversation = await Conversation.create({
      userId: new mongoose.Types.ObjectId(req.user!.id),
      title: data.message.slice(0, 50) + (data.message.length > 50 ? '...' : ''),
      model: data.model || 'gpt-4',
      messages: [],
      isActive: true,
    });
  }

  const userMessage = {
    id: new mongoose.Types.ObjectId().toString(),
    role: 'user' as const,
    content: data.message,
    timestamp: new Date(),
    type: 'text' as const,
  };

  conversation.messages.push(userMessage);

  // Mock AI response - replace with actual provider integration
  const aiResponse = `I understand you're asking: "${data.message}". This is a mock response from the AI provider (${data.model || conversation.model}). In production, this would call your configured AI provider.`;

  const assistantMessage = {
    id: new mongoose.Types.ObjectId().toString(),
    role: 'assistant' as const,
    content: aiResponse,
    timestamp: new Date(),
    type: 'text' as const,
    metadata: {
      model: data.model || conversation.model,
      tokens: Math.floor(Math.random() * 500) + 100,
    },
  };

  conversation.messages.push(assistantMessage);
  conversation.updatedAt = new Date();
  await conversation.save();

  if (data.stream) {
    // For streaming, we'd use Server-Sent Events or WebSocket
    // This is a simplified response
    res.json({
      success: true,
      data: {
        conversationId: conversation.id,
        message: assistantMessage,
      },
    });
  } else {
    res.json({
      success: true,
      data: {
        conversationId: conversation.id,
        message: assistantMessage,
      },
    });
  }
}));

router.post('/screen/analyze', asyncHandler(async (req: AuthRequest, res) => {
  const data = screenAnalysisSchema.parse(req.body);

  // Mock screen analysis - replace with actual vision model integration
  const analysis = `Screen analysis complete. I can see content in the screenshot. This would typically include:
- Text extraction (OCR)
- UI element detection
- Error identification
- Code analysis
- Application context

This is a mock response. In production, this would use a vision-capable AI model (like GPT-4V, Claude 3, or Gemini Pro) to analyze the base64 image.`;

  const suggestions = [
    { type: 'fix', title: 'Fix syntax error', description: 'Add missing semicolon on line 42', confidence: 0.9 },
    { type: 'improvement', title: 'Optimize bundle size', description: 'Consider lazy loading heavy components', confidence: 0.75 },
  ];

  const errors = [
    { type: 'syntax', severity: 'medium', message: 'Missing semicolon', location: { line: 42 } },
  ];

  res.json({
    success: true,
    data: {
      analysis,
      suggestions,
      errors,
      timestamp: new Date(),
    },
  });
}));

router.post('/voice/session', asyncHandler(async (req: AuthRequest, res) => {
  const data = voiceSessionSchema.parse(req.body);

  // Create or get conversation
  let conversation = await Conversation.findById(data.conversationId);
  if (!conversation || conversation.userId.toString() !== req.user!.id) {
    conversation = await Conversation.create({
      userId: new mongoose.Types.ObjectId(req.user!.id),
      title: 'Voice Conversation',
      model: 'gpt-4',
      messages: [],
      isActive: true,
    });
  }

  // Return session info for WebRTC connection
  res.json({
    success: true,
    data: {
      sessionId: `voice-${Date.now()}`,
      conversationId: conversation.id,
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    },
  });
}));

router.get('/models', asyncHandler(async (_req: AuthRequest, res) => {
  const models = [
    { id: 'gpt-4', name: 'GPT-4', provider: 'openai', contextWindow: 128000, supportsVision: true, supportsVoice: true, supportsTools: true },
    { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', provider: 'openai', contextWindow: 128000, supportsVision: true, supportsVoice: true, supportsTools: true },
    { id: 'claude-3-opus', name: 'Claude 3 Opus', provider: 'anthropic', contextWindow: 200000, supportsVision: true, supportsVoice: false, supportsTools: true },
    { id: 'claude-3-sonnet', name: 'Claude 3 Sonnet', provider: 'anthropic', contextWindow: 200000, supportsVision: true, supportsVoice: false, supportsTools: true },
    { id: 'gemini-pro', name: 'Gemini Pro', provider: 'google', contextWindow: 32768, supportsVision: true, supportsVoice: true, supportsTools: true },
    { id: 'llama-3-70b', name: 'Llama 3 70B', provider: 'groq', contextWindow: 8192, supportsVision: false, supportsVoice: false, supportsTools: true },
  ];

  res.json({ success: true, data: models });
}));

export { router as aiRoutes };