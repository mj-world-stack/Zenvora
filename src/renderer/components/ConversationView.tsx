import React, { useRef, useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Mic, MicOff, Paperclip, Copy, Check, Loader2, Sparkles, ArrowUpRight, Flag, MessageSquareCode } from 'lucide-react';
import { cn } from '../utils/cn';
import { Message } from '../shared/types';

interface ConversationViewProps {
  messages: Message[];
  onSendMessage: (content: string, type?: Message['type']) => void;
  isLoading: boolean;
  currentModel: string;
}

export function ConversationView({ messages, onSendMessage, isLoading, currentModel }: ConversationViewProps) {
  const [input, setInput] = useState('');
  const [inputHeight, setInputHeight] = useState(44);
  const [isRecording, setIsRecording] = useState(false);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setInput(value);
    textareaRef.current.style.height = 'auto';
    const newHeight = Math.min(Math.max(textareaRef.current.scrollHeight, 44), 200);
    setInputHeight(newHeight);
    textareaRef.current.style.height = `${newHeight}px`;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleSubmit = () => {
    if (input.trim() && !isLoading) {
      onSendMessage(input.trim());
      setInput('');
      setInputHeight(44);
      if (textareaRef.current) {
        textareaRef.current.style.height = '44px';
      }
    }
  };

  const handleVoiceInput = () => {
    setIsRecording(!isRecording);
    // TODO: Implement voice recording
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
  };

  return (
    <div className="flex flex-col h-full bg-white/30 dark:bg-surface-900/30">
      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin" ref={containerRef}>
        <AnimatePresence>
          {messages.length === 0 && (
            <motion.div
              className="flex flex-col items-center justify-center h-full text-center px-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <motion.div
                className="w-20 h-20 rounded-2xl bg-gradient-bubble flex items-center justify-center mb-6"
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
              >
                <Sparkles className="w-10 h-10 text-white" />
              </motion.div>
              <h2 className="text-xl font-semibold text-surface-900 dark:text-surface-100 mb-2">
                Welcome to Circle Bubble
              </h2>
              <p className="text-surface-500 dark:text-surface-400 mb-6 max-w-xs">
                I'm your AI companion. Ask me anything, share your screen, or let me help you with tasks.
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {[
                  'Help me write a function',
                  'Explain this error',
                  'Review my code',
                  'Plan a task',
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => onSendMessage(suggestion)}
                    className="btn-secondary text-sm px-3 py-1.5"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {messages.map((message, index) => (
          <motion.div
            key={message.id}
            className={cn('flex gap-3', message.role === 'user' && 'flex-row-reverse')}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div
              className={cn(
                'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0',
                message.role === 'user'
                  ? 'bg-gradient-bubble'
                  : 'bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700'
              )}
            >
              {message.role === 'user' ? (
                <span className="text-white text-sm font-medium">You</span>
              ) : (
                <Sparkles className="w-5 h-5 text-bubble-500" />
              )}
            </div>

            <div
              className={cn(
                'max-w-[80%] rounded-2xl px-4 py-3',
                message.role === 'user'
                  ? 'bg-gradient-bubble text-white rounded-br-md'
                  : 'bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-bl-md shadow-sm'
              )}
            >
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <p className="whitespace-pre-wrap break-words">
                  {message.role === 'assistant' && message.content.includes('```') ? (
                    // Simple code block rendering
                    message.content.split('```').map((part, i) => (
                      <React.Fragment key={i}>
                        {i % 2 === 0 ? (
                          <p className="whitespace-pre-wrap">{part}</p>
                        ) : (
                          <div className="bg-surface-900 dark:bg-surface-950 rounded-xl p-3 my-2 overflow-x-auto font-mono text-sm">
                            <pre className="whitespace-pre-wrap">{part.trim()}</pre>
                          </div>
                        )}
                      </React.Fragment>
                    ))
                  ) : (
                    message.content
                  )}
                </p>
              </div>

              <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/20 dark:border-surface-700/50">
                <span className="text-xs text-white/70 dark:text-surface-400/70">
                  {formatTime(message.timestamp)}
                </span>
                <div className="flex items-center gap-1">
                  {message.role === 'assistant' && (
                    <>
                      <button
                        onClick={() => copyMessage(message.content)}
                        className="btn-icon p-1 rounded-lg hover:bg-white/20 dark:hover:bg-surface-700/50 text-white/70 dark:text-surface-400 transition-colors"
                        aria-label="Copy message"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        className="btn-icon p-1 rounded-lg hover:bg-white/20 dark:hover:bg-surface-700/50 text-white/70 dark:text-surface-400 transition-colors"
                        aria-label="Good response"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        className="btn-icon p-1 rounded-lg hover:bg-white/20 dark:hover:bg-surface-700/50 text-white/70 dark:text-surface-400 transition-colors"
                        aria-label="Flag response"
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ))}

        {isLoading && (
          <motion.div
            className="flex gap-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="w-8 h-8 rounded-xl bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700 flex items-center justify-center flex-shrink-0">
              <motion.div
                className="w-5 h-5 rounded-full border-2 border-bubble-500 border-t-transparent"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
            </div>
            <div className="bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm max-w-[80%]">
              <div className="flex gap-1">
                <motion.div
                  className="w-2 h-2 rounded-full bg-bubble-500"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                />
                <motion.div
                  className="w-2 h-2 rounded-full bg-bubble-500"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: 0.15 }}
                />
                <motion.div
                  className="w-2 h-2 rounded-full bg-bubble-500"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: 0.3 }}
                />
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-surface-200 dark:border-surface-700 bg-white/50 dark:bg-surface-900/50 backdrop-blur-xl p-3">
        <div className="flex items-end gap-2">
          <div className="relative flex-1">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Ask Circle Bubble anything... (Shift+Enter for new line)"
              className={cn(
                'w-full px-4 py-3 pr-12 rounded-xl bg-white dark:bg-surface-800 border border-surface-300 dark:border-surface-600 text-surface-900 dark:text-surface-100 placeholder:text-surface-400 dark:placeholder:text-surface-600 focus:outline-none focus:ring-2 focus:ring-bubble-500 focus:border-transparent resize-none transition-all duration-200',
                'font-sans text-base leading-relaxed'
              )}
              style={{ height: inputHeight, minHeight: 44, maxHeight: 200 }}
              rows={1}
              disabled={isLoading}
              aria-label="Message input"
            />
            <div className="absolute bottom-2 right-2 flex items-center gap-1">
              <button
                onClick={handleVoiceInput}
                className={cn(
                  'btn-icon p-1.5 rounded-lg transition-colors',
                  isRecording
                    ? 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400 animate-pulse'
                    : 'hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500'
                )}
                aria-label={isRecording ? 'Stop recording' : 'Voice input'}
              >
                {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                className="btn-icon p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 transition-colors"
                aria-label="Attach file"
              >
                <Paperclip className="w-4 h-4" />
              </button>
            </div>
          </div>
          <button
            onClick={handleSubmit}
            disabled={!input.trim() || isLoading}
            className={cn(
              'btn-primary p-3 rounded-xl transition-all duration-200 flex-shrink-0',
              !input.trim() || isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'
            )}
            aria-label="Send message"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-surface-500 dark:text-surface-400">
            Model: {currentModel}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-surface-500 dark:text-surface-400">
              {input.length} chars
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}