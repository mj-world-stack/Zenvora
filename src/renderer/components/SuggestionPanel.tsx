import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Lightbulb, Zap, Brain, Target, Clock, CheckCircle, XCircle, AlertTriangle, Bell, BellOff, Settings, RefreshCw } from 'lucide-react';
import { cn } from '../utils/cn';
import { BubbleState, Suggestion } from '../shared/types';

interface SuggestionPanelProps {
  onNotification: (type: string, title: string, message: string) => void;
  onStateChange: (state: BubbleState) => void;
}

const mockSuggestions: Suggestion[] = [
  {
    type: 'fix',
    title: 'Fix TypeScript error in Button.tsx',
    description: 'Property "onPress" does not exist on type "ButtonProps". Did you mean "onClick"?',
    action: { label: 'Fix now', type: 'click', payload: { file: 'Button.tsx', line: 12 } },
    confidence: 0.95,
  },
  {
    type: 'improvement',
    title: 'Add error boundary to App',
    description: 'Your React app lacks an error boundary. Adding one would prevent crashes from propagating.',
    action: { label: 'Add boundary', type: 'command', payload: { command: 'npx create-error-boundary' } },
    confidence: 0.8,
  },
  {
    type: 'next-step',
    title: 'Run tests after changes',
    description: 'You\'ve modified 3 files. Consider running the test suite to verify nothing broke.',
    action: { label: 'Run tests', type: 'command', payload: { command: 'npm test' } },
    confidence: 0.9,
  },
  {
    type: 'warning',
    title: 'Large dependency detected',
    description: 'Package "heavy-lib" adds 2.3MB to your bundle. Consider a lighter alternative.',
    action: { label: 'Find alternative', type: 'navigate', payload: { url: 'https://bundlephobia.com' } },
    confidence: 0.7,
  },
  {
    type: 'info',
    title: 'New VS Code update available',
    description: 'Version 1.85 includes improved TypeScript support and faster debugging.',
    action: { label: 'Update now', type: 'click', payload: { action: 'update-vscode' } },
    confidence: 0.6,
  },
];

const proactiveTips = [
  'Enable proactive mode to get real-time suggestions while you work',
  'Circle Bubble can detect common coding mistakes automatically',
  'Use screen awareness to get contextual help on any application',
  'Voice commands work in English and Telugu naturally',
  'Tasks can be created from natural language descriptions',
];

export function SuggestionPanel({ onNotification, onStateChange }: SuggestionPanelProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>(mockSuggestions);
  const [proactiveEnabled, setProactiveEnabled] = useState(true);
  const [quietMode, setQuietMode] = useState(false);
  const [frequency, setFrequency] = useState<'low' | 'medium' | 'high'>('medium');
  const [excludedApps, setExcludedApps] = useState<string[]>(['Chrome', 'Terminal']);
  const [showSettings, setShowSettings] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());
  const [tipIndex, setTipIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setTipIndex(prev => (prev + 1) % proactiveTips.length);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const dismissSuggestion = (index: number) => {
    setDismissedIds(prev => new Set([...prev, index.toString()]));
    onNotification('info', 'Suggestion dismissed', 'You can restore it from settings');
  };

  const applySuggestion = (suggestion: Suggestion, index: number) => {
    onStateChange('working');
    setTimeout(() => {
      onNotification('success', 'Applied', `"${suggestion.title}" has been applied`);
      dismissSuggestion(index);
      onStateChange('idle');
    }, 1000);
  };

  const toggleExcludedApp = (app: string) => {
    setExcludedApps(prev => prev.includes(app)
      ? prev.filter(a => a !== app)
      : [...prev, app]
    );
  };

  const visibleSuggestions = suggestions.filter((_, index) => !dismissedIds.has(index.toString()));

  return (
    <div className="flex flex-col h-full bg-white/30 dark:bg-surface-900/30">
      <div className="p-4 border-b border-surface-200 dark:border-surface-700 bg-white/50 dark:bg-surface-900/50 backdrop-blur-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-accent-500" />
            Proactive Suggestions
          </h2>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="btn-icon p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
            aria-label="Suggestion settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

        {showSettings && (
          <motion.div
            className="card p-4"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-surface-900 dark:text-surface-100">Proactive Assistance</p>
                  <p className="text-sm text-surface-500 dark:text-surface-400">Get suggestions automatically while you work</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={proactiveEnabled}
                    onChange={(e) => setProactiveEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-surface-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-bubble-500 dark:peer-focus:ring-bubble-500/30 dark:bg-surface-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-surface-600 peer-checked:bg-bubble-500"></div>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-surface-900 dark:text-surface-100">Quiet Mode</p>
                  <p className="text-sm text-surface-500 dark:text-surface-400">Suppress non-critical notifications</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quietMode}
                    onChange={(e) => setQuietMode(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-surface-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-bubble-500 dark:peer-focus:ring-bubble-500/30 dark:bg-surface-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-surface-600 peer-checked:bg-bubble-500"></div>
                </label>
              </div>

              <div>
                <label className="label">Notification Frequency</label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value as any)}
                  className="input"
                >
                  <option value="low">Low - Only critical suggestions</option>
                  <option value="medium">Medium - Balanced</option>
                  <option value="high">High - All suggestions</option>
                </select>
              </div>

              <div>
                <label className="label">Excluded Applications</label>
                <div className="flex flex-wrap gap-2">
                  {['Chrome', 'Terminal', 'VS Code', 'Slack', 'Discord', 'Spotify'].map(app => (
                    <button
                      key={app}
                      onClick={() => toggleExcludedApp(app)}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-sm border transition-colors',
                        excludedApps.includes(app)
                          ? 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400 border-bubble-500'
                          : 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400 border-surface-200 dark:border-surface-700'
                      )}
                    >
                      {app}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div className="bg-bubble-50 dark:bg-bubble-900/20 border border-bubble-200 dark:border-bubble-800 rounded-xl p-3">
          <div className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-bubble-500 flex-shrink-0" />
            <p className="text-sm text-bubble-700 dark:text-bubble-300 flex-1">
              {proactiveTips[tipIndex]}
            </p>
            <RefreshCw className="w-4 h-4 text-bubble-500 cursor-pointer hover:rotate-90 transition-transform"
              onClick={() => setTipIndex(prev => (prev + 1) % proactiveTips.length)}
              aria-label="Next tip"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
        {visibleSuggestions.length === 0 && (
          <motion.div
            className="flex flex-col items-center justify-center h-full text-center px-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <motion.div
              className="w-20 h-20 rounded-2xl bg-gradient-to-br from-accent-500 to-bubble-500 flex items-center justify-center mb-6"
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            >
              <Sparkles className="w-10 h-10 text-white" />
            </motion.div>
            <h3 className="text-xl font-semibold text-surface-900 dark:text-surface-100 mb-2">
              No Suggestions
            </h3>
            <p className="text-surface-500 dark:text-surface-400 mb-6 max-w-xs">
              All suggestions have been dismissed or there are no new ones. New suggestions will appear as you work.
            </p>
            <button
              onClick={() => setDismissedIds(new Set())}
              className="btn-secondary"
            >
              <RotateCw className="w-4 h-4 mr-2" />
              Restore Dismissed
            </button>
          </motion.div>
        )}

        <AnimatePresence>
          {visibleSuggestions.map((suggestion, index) => (
            <motion.div
              key={`${suggestion.type}-${index}`}
              className={cn(
                'card p-4 relative overflow-hidden',
                suggestion.type === 'fix' && 'border-l-4 border-green-500',
                suggestion.type === 'improvement' && 'border-l-4 border-bubble-500',
                suggestion.type === 'next-step' && 'border-l-4 border-purple-500',
                suggestion.type === 'warning' && 'border-l-4 border-warning',
                suggestion.type === 'info' && 'border-l-4 border-surface-400',
              )}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: index * 0.05 }}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                  suggestion.type === 'fix' && 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
                  suggestion.type === 'improvement' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400',
                  suggestion.type === 'next-step' && 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
                  suggestion.type === 'warning' && 'bg-warning/10 text-warning',
                  suggestion.type === 'info' && 'bg-surface-100 dark:bg-surface-800 text-surface-500',
                )}>
                  {suggestion.type === 'fix' && <CheckCircle className="w-5 h-5" />}
                  {suggestion.type === 'improvement' && <Lightbulb className="w-5 h-5" />}
                  {suggestion.type === 'next-step' && <Target className="w-5 h-5" />}
                  {suggestion.type === 'warning' && <AlertTriangle className="w-5 h-5" />}
                  {suggestion.type === 'info' && <Sparkles className="w-5 h-5" />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-surface-900 dark:text-surface-100">
                        {suggestion.title}
                      </h3>
                      <p className="text-sm text-surface-600 dark:text-surface-400 mt-1">
                        {suggestion.description}
                      </p>
                    </div>
                    <span className={cn(
                      'text-xs px-2 py-1 rounded-full flex-shrink-0',
                      suggestion.type === 'fix' && 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
                      suggestion.type === 'improvement' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400',
                      suggestion.type === 'next-step' && 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
                      suggestion.type === 'warning' && 'bg-warning/10 text-warning',
                      suggestion.type === 'info' && 'bg-surface-100 dark:bg-surface-800 text-surface-500',
                    )}>
                      {suggestion.type}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-surface-200 dark:border-surface-700">
                    <div className="flex items-center gap-1 text-xs text-surface-500 dark:text-surface-400">
                      <Brain className="w-3 h-3" />
                      <span>Confidence: {Math.round(suggestion.confidence * 100)}%</span>
                    </div>

                    {suggestion.action && (
                      <button
                        onClick={() => applySuggestion(suggestion, index)}
                        className="btn-primary text-sm px-3 py-1.5"
                      >
                        {suggestion.action.label}
                      </button>
                    )}

                    <button
                      onClick={() => dismissSuggestion(index)}
                      className="btn-icon p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 ml-auto"
                      aria-label="Dismiss suggestion"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}