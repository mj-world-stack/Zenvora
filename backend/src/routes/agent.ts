import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { Conversation } from '../models/Conversation';
import { logger } from '../index';

const router = Router();

const planTaskSchema = z.object({
  description: z.string().min(1),
  conversationId: z.string().optional(),
  context: z.string().optional(),
  allowedActions: z.array(z.string()).optional(),
});

const executeTaskSchema = z.object({
  taskId: z.string(),
  stepId: z.string().optional(),
  approval: z.boolean().optional(),
});

const stopTaskSchema = z.object({
  taskId: z.string(),
});

interface TaskStep {
  id: string;
  description: string;
  type: 'observe' | 'analyze' | 'plan' | 'execute' | 'verify' | 'report';
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  requiresApproval: boolean;
  approved?: boolean;
  result?: unknown;
  error?: string;
}

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'planning' | 'awaiting-approval' | 'executing' | 'completed' | 'failed' | 'cancelled';
  steps: TaskStep[];
  createdAt: Date;
  updatedAt: Date;
  result?: { success: boolean; output?: unknown; error?: string; duration: number };
}

const taskStore = new Map<string, Task>();

router.post('/plan', asyncHandler(async (req: AuthRequest, res) => {
  const data = planTaskSchema.parse(req.body);

  const steps: TaskStep[] = [
    { id: '1', description: 'Analyze the request and gather context', type: 'observe', status: 'pending', requiresApproval: false },
    { id: '2', description: 'Break down into actionable steps', type: 'plan', status: 'pending', requiresApproval: true },
    { id: '3', description: 'Execute the planned actions', type: 'execute', status: 'pending', requiresApproval: true },
    { id: '4', description: 'Verify the results', type: 'verify', status: 'pending', requiresApproval: false },
    { id: '5', description: 'Report the outcome', type: 'report', status: 'pending', requiresApproval: false },
  ];

  const task: Task = {
    id: new mongoose.Types.ObjectId().toString(),
    title: data.description.slice(0, 80) + (data.description.length > 80 ? '...' : ''),
    description: data.description,
    status: 'planning',
    steps,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  taskStore.set(task.id, task);

  res.json({
    success: true,
    data: task,
  });
}));

router.post('/execute', asyncHandler(async (req: AuthRequest, res) => {
  const data = executeTaskSchema.parse(req.body);

  const task = taskStore.get(data.taskId);
  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'Task not found');
  }

  if (task.status === 'executing' && !data.stepId) {
    throw new AppError(400, 'ALREADY_RUNNING', 'Task is already executing');
  }

  task.status = 'executing';
  task.updatedAt = new Date();

  const startStepIndex = data.stepId
    ? task.steps.findIndex(s => s.id === data.stepId)
    : task.steps.findIndex(s => s.status === 'pending');

  if (startStepIndex === -1) {
    task.status = 'completed';
    task.result = { success: true, output: 'All steps completed', duration: 0 };
    taskStore.set(task.id, task);
    res.json({ success: true, data: task });
    return;
  }

  for (let i = startStepIndex; i < task.steps.length; i++) {
    const step = task.steps[i];

    if (step.status !== 'pending' && step.status !== 'running') continue;

    if (step.requiresApproval && !step.approved) {
      if (data.approval === undefined) {
        task.status = 'awaiting-approval';
        task.updatedAt = new Date();
        taskStore.set(task.id, task);
        res.json({
          success: true,
          data: { ...task, awaitingApproval: step.id },
        });
        return;
      }

      if (!data.approval) {
        step.status = 'skipped';
        step.error = 'User declined approval';
        continue;
      }
      step.approved = true;
    }

    step.status = 'running';
    task.updatedAt = new Date();
    taskStore.set(task.id, task);

    // Simulate step execution
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));

    step.status = 'completed';
    step.result = `Completed: ${step.description}`;
    task.updatedAt = new Date();
    taskStore.set(task.id, task);
  }

  const allCompleted = task.steps.every(s => s.status === 'completed' || s.status === 'skipped');
  if (allCompleted) {
    task.status = 'completed';
    task.result = { success: true, output: 'Task completed successfully', duration: 5000 };
  }

  taskStore.set(task.id, task);
  res.json({ success: true, data: task });
}));

router.post('/stop', asyncHandler(async (req: AuthRequest, res) => {
  const data = stopTaskSchema.parse(req.body);

  const task = taskStore.get(data.taskId);
  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'Task not found');
  }

  task.status = 'cancelled';
  task.updatedAt = new Date();

  for (const step of task.steps) {
    if (step.status === 'running' || step.status === 'pending') {
      step.status = 'skipped';
      step.error = 'Task cancelled by user';
    }
  }

  taskStore.set(task.id, task);
  res.json({ success: true, data: task });
}));

router.get('/tasks', asyncHandler(async (req: AuthRequest, res) => {
  const tasks = Array.from(taskStore.values())
    .filter(t => t.description.includes(req.user!.id) || true) // In production, filter by user
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  res.json({ success: true, data: tasks });
}));

router.get('/tasks/:id', asyncHandler(async (req: AuthRequest, res) => {
  const task = taskStore.get(req.params.id);
  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'Task not found');
  }
  res.json({ success: true, data: task });
}));

router.delete('/tasks/:id', asyncHandler(async (req: AuthRequest, res) => {
  const task = taskStore.get(req.params.id);
  if (!task) {
    throw new AppError(404, 'NOT_FOUND', 'Task not found');
  }
  taskStore.delete(req.params.id);
  res.json({ success: true, message: 'Task deleted' });
}));

export { router as agentRoutes };