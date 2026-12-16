import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, CheckCircle, XCircle, Play, Square as Stop, RotateCw, Trash2, ChevronDown, ChevronUp, Terminal, FileText, Settings, Sparkles, Brain } from 'lucide-react';
import { cn } from '../utils/cn';
import { BubbleState, Task, TaskStep } from '../shared/types';

interface TaskExecutionViewProps {
  onNotification: (type: string, title: string, message: string) => void;
  onStateChange: (state: BubbleState) => void;
}

const mockTasks: Task[] = [
  {
    id: '1',
    title: 'Fix TypeScript errors in project',
    description: 'The project has several TypeScript compilation errors that need to be resolved.',
    status: 'completed',
    steps: [
      { id: '1', description: 'Analyze TypeScript errors', type: 'observe', status: 'completed', requiresApproval: false, result: 'Found 12 errors' },
      { id: '2', description: 'Plan fixes for each error', type: 'plan', status: 'completed', requiresApproval: true, approved: true, result: 'Plan created' },
      { id: '3', description: 'Apply fixes to source files', type: 'execute', status: 'completed', requiresApproval: true, approved: true, result: 'Fixed 12 errors' },
      { id: '4', description: 'Verify compilation succeeds', type: 'verify', status: 'completed', requiresApproval: false, result: 'Build successful' },
    ],
    createdAt: new Date(Date.now() - 3600000),
    updatedAt: new Date(),
    result: { success: true, output: 'All TypeScript errors resolved', duration: 45000 },
  },
  {
    id: '2',
    title: 'Set up new React component',
    description: 'Create a new reusable Button component with TypeScript props.',
    status: 'executing',
    steps: [
      { id: '1', description: 'Analyze component requirements', type: 'observe', status: 'completed', requiresApproval: false, result: 'Requirements gathered' },
      { id: '2', description: 'Design component API', type: 'plan', status: 'completed', requiresApproval: true, approved: true, result: 'API designed' },
      { id: '3', description: 'Create component file', type: 'execute', status: 'running', requiresApproval: true, approved: true },
      { id: '4', description: 'Add Storybook stories', type: 'execute', status: 'pending', requiresApproval: false },
      { id: '5', description: 'Run tests', type: 'verify', status: 'pending', requiresApproval: false },
    ],
    createdAt: new Date(Date.now() - 1800000),
    updatedAt: new Date(),
  },
];

const stepIcons: Record<TaskStep['type'], React.ComponentType<{className?: string}>> = {
  observe: Zap,
  analyze: Brain,
  plan: Settings,
  execute: Terminal,
  verify: CheckCircle,
  report: FileText,
};

export function TaskExecutionView({ onNotification, onStateChange }: TaskExecutionViewProps) {
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [expandedTask, setExpandedTask] = useState<string | null>('2');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);

  const createTask = () => {
    if (!newTaskTitle.trim()) return;

    const task: Task = {
      id: crypto.randomUUID(),
      title: newTaskTitle,
      description: newTaskDescription,
      status: 'pending',
      steps: [
        { id: '1', description: 'Analyze request', type: 'observe', status: 'pending', requiresApproval: false },
        { id: '2', description: 'Plan approach', type: 'plan', status: 'pending', requiresApproval: true },
        { id: '3', description: 'Execute plan', type: 'execute', status: 'pending', requiresApproval: true },
        { id: '4', description: 'Verify result', type: 'verify', status: 'pending', requiresApproval: false },
        { id: '5', description: 'Report outcome', type: 'report', status: 'pending', requiresApproval: false },
      ],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    setTasks(prev => [task, ...prev]);
    setExpandedTask(task.id);
    setNewTaskTitle('');
    setNewTaskDescription('');
    setShowCreateTask(false);
    onNotification('success', 'Task created', 'New task has been added to the queue');
  };

  const executeTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    setIsExecuting(true);
    onStateChange('working');

    const updatedTask = { ...task, status: 'executing' as const, updatedAt: new Date() };
    setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));

    for (const step of updatedTask.steps) {
      if (step.status !== 'pending') continue;

      if (step.requiresApproval && !step.approved) {
        // Wait for approval
        const approved = window.confirm(`Approve step: ${step.description}?`);
        if (!approved) {
          step.status = 'skipped';
          onNotification('warning', 'Step skipped', `Step "${step.description}" was skipped`);
          continue;
        }
        step.approved = true;
      }

      step.status = 'running';
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, steps: [...t.steps] } : t));

      // Simulate work
      await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1000));

      step.status = 'completed';
      step.result = `Completed: ${step.description}`;
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, steps: [...t.steps], updatedAt: new Date() } : t));
    }

    const completedTask = tasks.find(t => t.id === taskId);
    if (completedTask) {
      const allCompleted = completedTask.steps.every(s => s.status === 'completed' || s.status === 'skipped');
      if (allCompleted) {
        setTasks(prev => prev.map(t => t.id === taskId ? {
          ...t,
          status: 'completed',
          updatedAt: new Date(),
          result: { success: true, output: 'Task completed successfully', duration: 30000 }
        } : t));
        onStateChange('idle');
        onNotification('success', 'Task completed', `"${completedTask.title}" finished successfully`);
      }
    }

    setIsExecuting(false);
  };

  const stopTask = (taskId: string) => {
    setTasks(prev => prev.map(t => t.id === taskId ? {
      ...t,
      status: 'cancelled',
      updatedAt: new Date(),
    } : t));
    onStateChange('idle');
    onNotification('info', 'Task stopped', 'Task execution was cancelled');
  };

  const retryTask = (taskId: string) => {
    setTasks(prev => prev.map(t => t.id === taskId ? {
      ...t,
      status: 'pending',
      steps: t.steps.map(s => ({ ...s, status: 'pending' as const, result: undefined, error: undefined })),
      updatedAt: new Date(),
      result: undefined,
    } : t));
    onNotification('info', 'Task reset', 'Task has been reset for retry');
  };

  const deleteTask = (taskId: string) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
    if (expandedTask === taskId) setExpandedTask(null);
    onNotification('info', 'Task deleted', 'Task has been removed');
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDuration = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  const getStatusColor = (status: Task['status']) => {
    switch (status) {
      case 'pending': return 'text-surface-500 dark:text-surface-400 bg-surface-100 dark:bg-surface-800';
      case 'planning': return 'text-bubble-600 dark:text-bubble-400 bg-bubble-100 dark:bg-bubble-900/30';
      case 'awaiting-approval': return 'text-warning dark:text-warning bg-warning/10';
      case 'executing': return 'text-bubble-600 dark:text-bubble-400 bg-bubble-100 dark:bg-bubble-900/30';
      case 'completed': return 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30';
      case 'failed': return 'text-error dark:text-error bg-error/10';
      case 'cancelled': return 'text-surface-500 dark:text-surface-400 bg-surface-100 dark:bg-surface-800';
    }
  };

  return (
    <div className="flex flex-col h-full bg-white/30 dark:bg-surface-900/30">
      <div className="p-4 border-b border-surface-200 dark:border-surface-700 bg-white/50 dark:bg-surface-900/50 backdrop-blur-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100 flex items-center gap-2">
            <Zap className="w-5 h-5 text-bubble-500" />
            Task Execution
          </h2>
          <button
            onClick={() => setShowCreateTask(!showCreateTask)}
            className="btn-primary text-sm"
          >
            <Sparkles className="w-4 h-4 mr-1" />
            New Task
          </button>
        </div>

        {showCreateTask && (
          <motion.div
            className="card p-4"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            <div className="space-y-3">
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="Task title (e.g., 'Fix login bug')"
                className="input"
              />
              <textarea
                value={newTaskDescription}
                onChange={(e) => setNewTaskDescription(e.target.value)}
                placeholder="Describe what you want Circle Bubble to do..."
                className="input min-h-[80px] resize-none"
                rows={3}
              />
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowCreateTask(false)} className="btn-secondary text-sm">Cancel</button>
                <button onClick={createTask} disabled={!newTaskTitle.trim()} className="btn-primary text-sm">Create Task</button>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {tasks.length === 0 && !showCreateTask && (
          <motion.div
            className="flex flex-col items-center justify-center h-full text-center px-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <motion.div
              className="w-20 h-20 rounded-2xl bg-gradient-to-br from-bubble-500 to-accent-500 flex items-center justify-center mb-6"
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            >
              <Zap className="w-10 h-10 text-white" />
            </motion.div>
            <h3 className="text-xl font-semibold text-surface-900 dark:text-surface-100 mb-2">
              No Tasks Yet
            </h3>
            <p className="text-surface-500 dark:text-surface-400 mb-6 max-w-xs">
              Create a task for Circle Bubble to execute. It can help with coding, file operations, research, and more.
            </p>
            <button onClick={() => setShowCreateTask(true)} className="btn-primary">
              <Sparkles className="w-4 h-4 mr-2" />
              Create Your First Task
            </button>
          </motion.div>
        )}

        {tasks.map((task, index) => (
          <motion.div
            key={task.id}
            className="card overflow-hidden"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <button
              onClick={() => setExpandedTask(expandedTask === task.id ? null : task.id)}
              className="w-full p-4 flex items-start gap-3 hover:bg-surface-50 dark:hover:bg-surface-800/50 transition-colors"
            >
              <div className={cn(
                'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                getStatusColor(task.status)
              )}>
                {task.status === 'executing' && (
                  <motion.div
                    className="w-5 h-5 border-2 border-current border-t-transparent rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  />
                )}
                {task.status === 'completed' && <CheckCircle className="w-5 h-5" />}
                {task.status === 'failed' && <XCircle className="w-5 h-5" />}
                {task.status === 'pending' && <Zap className="w-5 h-5" />}
                {task.status === 'cancelled' && <RotateCw className="w-5 h-5" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-surface-900 dark:text-surface-100 truncate">
                    {task.title}
                  </h3>
                  <span className={cn(
                    'text-xs px-2 py-1 rounded-full',
                    getStatusColor(task.status)
                  )}>
                    {task.status.replace('-', ' ')}
                  </span>
                </div>
                <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 truncate">
                  {task.description}
                </p>
                <div className="flex items-center gap-4 mt-2 text-xs text-surface-500 dark:text-surface-400">
                  <span>{formatTime(task.createdAt)}</span>
                  <span>{task.steps.filter(s => s.status === 'completed').length}/{task.steps.length} steps</span>
                  {task.result && <span>{formatDuration(task.result.duration)}</span>}
                </div>
              </div>

              <div className="flex items-center gap-1">
                {expandedTask === task.id ? (
                  <ChevronUp className="w-5 h-5 text-surface-500" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-surface-500" />
                )}
              </div>
            </button>

            <AnimatePresence>
              {expandedTask === task.id && (
                <motion.div
                  className="border-t border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <div className="p-4 space-y-3">
                    {task.steps.map((step, stepIndex) => (
                      <motion.div
                        key={step.id}
                        className={cn(
                          'flex items-start gap-3 p-3 rounded-xl',
                          step.status === 'running' && 'bg-bubble-50 dark:bg-bubble-900/20 border border-bubble-200 dark:border-bubble-800',
                          step.status === 'completed' && 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800',
                          step.status === 'failed' && 'bg-error/10 border border-error/20',
                        )}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: stepIndex * 0.05 }}
                      >
                        <div className={cn(
                          'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                          step.status === 'completed' && 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
                          step.status === 'running' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400',
                          step.status === 'failed' && 'bg-error/10 text-error',
                          step.status === 'pending' && 'bg-surface-100 dark:bg-surface-800 text-surface-500',
                          step.status === 'skipped' && 'bg-surface-100 dark:bg-surface-800 text-surface-400',
                        )}>
                          {step.status === 'running' && (
                            <motion.div
                              className="w-4 h-4 border-2 border-current border-t-transparent rounded-full"
                              animate={{ rotate: 360 }}
                              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                            />
                          )}
                          {step.status === 'completed' && <CheckCircle className="w-4 h-4" />}
                          {step.status === 'failed' && <XCircle className="w-4 h-4" />}
                          {step.status === 'pending' &&
                            React.createElement(stepIcons[step.type], { className: 'w-4 h-4' })}
                          {step.status === 'skipped' && <RotateCw className="w-4 h-4" />}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium text-surface-900 dark:text-surface-100">
                              {step.description}
                            </p>
                            <span className={cn(
                              'text-xs px-2 py-0.5 rounded-full',
                              step.status === 'completed' && 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
                              step.status === 'running' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400',
                              step.status === 'failed' && 'bg-error/10 text-error',
                              step.status === 'pending' && 'bg-surface-100 dark:bg-surface-800 text-surface-500',
                              step.status === 'skipped' && 'bg-surface-100 dark:bg-surface-800 text-surface-400',
                            )}>
                              {step.status}
                            </span>
                          </div>
                          <p className="text-sm text-surface-500 dark:text-surface-400 mt-1 capitalize">{step.type}</p>
                          {step.requiresApproval && (
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs px-2 py-0.5 rounded-full bg-warning/10 text-warning">
                                Requires approval
                              </span>
                              {step.approved && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                                  Approved
                                </span>
                              )}
                            </div>
                          )}
                          {step.result && (
                            <p className="text-sm text-surface-600 dark:text-surface-400 mt-1 font-mono bg-surface-100 dark:bg-surface-800 px-2 py-1 rounded">
                              {step.result}
                            </p>
                          )}
                          {step.error && (
                            <p className="text-sm text-error mt-1">{step.error}</p>
                          )}
                        </div>
                      </motion.div>
                    ))}

                    <div className="flex gap-2 pt-2 border-t border-surface-200 dark:border-surface-700">
                      {task.status === 'pending' && (
                        <button
                          onClick={() => executeTask(task.id)}
                          className="btn-primary flex-1"
                          disabled={isExecuting}
                        >
                          <Play className="w-4 h-4 mr-1" />
                          Execute
                        </button>
                      )}
                      {task.status === 'executing' && (
                        <button
                          onClick={() => stopTask(task.id)}
                          className="btn-danger flex-1"
                        >
                          <Stop className="w-4 h-4 mr-1" />
                          Stop
                        </button>
                      )}
                      {(task.status === 'completed' || task.status === 'failed' || task.status === 'cancelled') && (
                        <>
                          <button
                            onClick={() => retryTask(task.id)}
                            className="btn-secondary flex-1"
                          >
                            <RotateCw className="w-4 h-4 mr-1" />
                            Retry
                          </button>
                          <button
                            onClick={() => deleteTask(task.id)}
                            className="btn-secondary"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>

                    {task.result && (
                      <div className="p-3 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                        <p className="font-medium text-green-700 dark:text-green-400">Result</p>
                        <p className="text-sm text-green-600 dark:text-green-300 mt-1">{task.result.output}</p>
                        <p className="text-xs text-green-500 dark:text-green-500 mt-1">Duration: {formatDuration(task.result.duration)}</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </div>
  );
}