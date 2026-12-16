import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mic, MicOff, Send, Settings, ChevronDown, Paperclip, Maximize2, Minimize2, Copy, Check, AlertCircle, Loader2, Sparkles, Brain, Zap } from 'lucide-react';
import { ConversationView } from './ConversationView';
import { VoiceInterface } from './VoiceInterface';
import { TaskExecutionView } from './TaskExecutionView';
import { ScreenAwarenessPanel } from './ScreenAwarenessPanel';
import { SuggestionPanel } from './SuggestionPanel';
import { useConversationStore } from '../stores/conversationStore';
import { useConfigStore } from '../stores/configStore';
import { useBubbleStore } from '../stores/bubbleStore';
import { cn } from '../utils/cn';
import { BubbleState, Message, Task } from '../shared/types';

interface AssistantPanelProps {
  onClose: () => void;
  onOpenSettings: () => void;
  onNotification: (type: string, title: string, message: string) => void;
}

const tabs = [
  { id: 'chat', label: 'Chat', icon: '💬' },
  { id: 'voice', label: 'Voice', icon: '🎤' },
  { id: 'screen', label: 'Screen', icon: '🖥️' },
  { id: 'tasks', label: 'Tasks', icon: '⚡' },
  { id: 'suggestions', label: 'Suggestions', icon: '💡' },
] as const;

export function AssistantPanel({ onClose, onOpenSettings, onNotification }: AssistantPanelProps) {
  const [activeTab, setActiveTab] = useState<'chat' | 'voice' | 'screen' | 'tasks' | 'suggestions'>('chat');
  const [isExpanded, setIsExpanded] = useState(false);
  const [panelSize, setPanelSize] = useState({ width: 420, height: 600 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  const { config } = useConfigStore();
  const { bubbleState, setBubbleState } = useBubbleStore();
  const { currentConversation, messages, sendMessage, createConversation, setCurrentConversation } = useConversationStore();

  useEffect(() => {
    const handleResize = (e: MouseEvent) => {
      if (!dragStart) return;
      const newWidth = Math.max(380, Math.min(600, panelSize.width + (e.clientX - dragStart.x)));
      const newHeight = Math.max(500, Math.min(900, panelSize.height + (e.clientY - dragStart.y)));
      setPanelSize({ width: newWidth, height: newHeight });
    };

    const handleMouseUp = () => {
      setDragStart(null);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleResize);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    if (dragStart) {
      window.addEventListener('mousemove', handleResize);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleResize);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragStart, panelSize]);

  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement) return;
    e.preventDefault();
    setDragStart({ x: e.clientX, y: e.clientY });
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  };

  const handleSendMessage = useCallback(async (content: string, type?: Message['type']) => {
    if (!content.trim()) return;
    setBubbleState('thinking');
    try {
      await sendMessage(content, type);
      setBubbleState('idle');
    } catch (error) {
      setBubbleState('error');
      onNotification('error', 'Failed to send message', 'Please try again');
    }
  }, [sendMessage, setBubbleState, onNotification]);

  return (
    <motion.div
      ref={panelRef}
      className={cn('fixed glass-panel rounded-2xl shadow-panel dark:shadow-panel-dark overflow-hidden flex flex-col', isExpanded ? 'w-[600px] h-[900px]' : '')}
      style={{
        width: panelSize.width,
        height: panelSize.height,
        minWidth: 380,
        minHeight: 500,
        maxWidth: 600,
        maxHeight: 900,
      }}
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <div
        ref={headerRef}
        className={cn('flex items-center justify-between px-4 py-3 border-b border-surface-200 dark:border-surface-700 bg-white/50 dark:bg-surface-900/50 backdrop-blur-xl', !isExpanded && 'cursor-grab active:cursor-grabbing')}
        onMouseDown={handleHeaderMouseDown}
        style={{ userSelect: 'none' }}
      >
        <div className="flex items-center gap-3">
          <motion.div
            className="relative w-10 h-10 rounded-xl bg-gradient-bubble flex items-center justify-center"
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          >
            <Sparkles className="w-5 h-5 text-white" />
            <motion.div
              className="absolute inset-0 rounded-xl bg-gradient-bubble opacity-30"
              animate={{ scale: [1, 1.2], opacity: [0.3, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
            />
          </motion.div>
          <div>
            <h1 className="font-semibold text-surface-900 dark:text-surface-100 text-lg">Circle Bubble</h1>
            <p className="text-xs text-surface-500 dark:text-surface-400 capitalize">{bubbleState}</p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveTab('chat')}
            className={cn('btn-icon p-1.5 rounded-lg transition-colors', activeTab === 'chat' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400')}
            aria-label="Chat"
          >
            <Brain className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTab('voice')}
            className={cn('btn-icon p-1.5 rounded-lg transition-colors', activeTab === 'voice' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400')}
            aria-label="Voice"
          >
            <Mic className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTab('screen')}
            className={cn('btn-icon p-1.5 rounded-lg transition-colors', activeTab === 'screen' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400')}
            aria-label="Screen Awareness"
          >
            <Zap className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={cn('btn-icon p-1.5 rounded-lg transition-colors', activeTab === 'tasks' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400')}
            aria-label="Tasks"
          >
            <AlertCircle className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTab('suggestions')}
            className={cn('btn-icon p-1.5 rounded-lg transition-colors', activeTab === 'suggestions' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400')}
            aria-label="Suggestions"
          >
            <Sparkles className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="btn-icon p-1.5 rounded-lg transition-colors hover:bg-surface-100 dark:hover:bg-surface-800"
            aria-label={isExpanded ? 'Minimize' : 'Expand'}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onOpenSettings}
            className="btn-icon p-1.5 rounded-lg transition-colors hover:bg-surface-100 dark:hover:bg-surface-800"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            onClick={onClose}
            className="btn-icon p-1.5 rounded-lg transition-colors hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 hover:text-error"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        <AnimatePresence mode="wait">
          {activeTab === 'chat' && (
            <ConversationView
              key="chat"
              messages={messages}
              onSendMessage={handleSendMessage}
              isLoading={bubbleState === 'thinking' || bubbleState === 'working'}
              currentModel={config.defaultModel || 'gpt-4'}
            />
          )}
          {activeTab === 'voice' && (
            <VoiceInterface
              key="voice"
              onNotification={onNotification}
              onStateChange={setBubbleState}
              language={config.language}
            />
          )}
          {activeTab === 'screen' && (
            <ScreenAwarenessPanel
              key="screen"
              onNotification={onNotification}
              onStateChange={setBubbleState}
            />
          )}
          {activeTab === 'tasks' && (
            <TaskExecutionView
              key="tasks"
              onNotification={onNotification}
              onStateChange={setBubbleState}
            />
          )}
          {activeTab === 'suggestions' && (
            <SuggestionPanel
              key="suggestions"
              onNotification={onNotification}
              onStateChange={setBubbleState}
            />
          )}
        </AnimatePresence>
      </div>

      <div className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize bg-gradient-to-tr from-transparent via-surface-200 dark:via-surface-700 to-bubble-500/50 rounded-bl-2xl hover:from-bubble-500/20"
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragStart({ x: e.clientX, y: e.clientY });
          document.body.style.cursor = 'se-resize';
          document.body.style.userSelect = 'none';
        }}
      />
    </motion.div>
  );
}