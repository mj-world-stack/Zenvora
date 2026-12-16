import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info, Loader2 } from 'lucide-react';
import { cn } from '../utils/cn';

interface NotificationToastProps {
  type: 'info' | 'success' | 'warning' | 'error' | 'proactive' | 'task';
  title: string;
  message: string;
  onDismiss: () => void;
  duration?: number;
}

const typeConfig: Record<NotificationToastProps['type'], { icon: React.ComponentType<{className?: string}>; bg: string; border: string; iconColor: string }> = {
  info: { icon: Info, bg: 'bg-bubble-50 dark:bg-bubble-900/20', border: 'border-bubble-200 dark:border-bubble-800', iconColor: 'text-bubble-500' },
  success: { icon: CheckCircle, bg: 'bg-green-50 dark:bg-green-900/20', border: 'border-green-200 dark:border-green-800', iconColor: 'text-green-500' },
  warning: { icon: AlertTriangle, bg: 'bg-warning/10', border: 'border-warning/20', iconColor: 'text-warning' },
  error: { icon: AlertCircle, bg: 'bg-error/10', border: 'border-error/20', iconColor: 'text-error' },
  proactive: { icon: AlertTriangle, bg: 'bg-purple-50 dark:bg-purple-900/20', border: 'border-purple-200 dark:border-purple-800', iconColor: 'text-purple-500' },
  task: { icon: Loader2, bg: 'bg-bubble-50 dark:bg-bubble-900/20', border: 'border-bubble-200 dark:border-bubble-800', iconColor: 'text-bubble-500' },
};

export function NotificationToast({ type, title, message, onDismiss, duration = 5000 }: NotificationToastProps) {
  const { icon: Icon, bg, border, iconColor } = typeConfig[type];

  useEffect(() => {
    const timer = setTimeout(onDismiss, duration);
    return () => clearTimeout(timer);
  }, [onDismiss, duration]);

  return (
    <AnimatePresence>
      <motion.div
        className={cn('flex items-start gap-3 p-4 rounded-xl shadow-lg min-w-[300px] max-w-md', bg, border)}
        initial={{ opacity: 0, x: 100, scale: 0.95 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        exit={{ opacity: 0, x: 100, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        role="alert"
      >
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', iconColor)}>
          {type === 'task' && (
            <motion.div
              className="w-5 h-5 border-2 border-current border-t-transparent rounded-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            />
          )}
          {type !== 'task' && <Icon className="w-5 h-5" />}
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-medium text-surface-900 dark:text-surface-100">{title}</p>
          <p className="text-sm text-surface-600 dark:text-surface-400 mt-1">{message}</p>
        </div>

        <button
          onClick={onDismiss}
          className="btn-icon p-1 rounded-lg hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-500 flex-shrink-0"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </motion.div>
    </AnimatePresence>
  );
}