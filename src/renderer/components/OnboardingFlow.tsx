import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check, Mic, Monitor, Sparkles, Shield, Globe, Bell, Settings, Zap, Brain, Heart } from 'lucide-react';
import { cn } from '../utils/cn';
import { useConfigStore } from '../stores/configStore';

interface OnboardingFlowProps {
  onComplete: () => void;
  onNotification: (type: string, title: string, message: string) => void;
}

const steps = [
  {
    id: 'welcome',
    title: 'Welcome to Circle Bubble',
    description: 'Your intelligent AI companion that lives on your device, understands what you\'re doing, and helps you in real time.',
    icon: Sparkles,
    gradient: 'from-bubble-500 to-accent-500',
  },
  {
    id: 'language',
    title: 'Choose Your Language',
    description: 'Circle Bubble supports multiple languages including English and Telugu for natural mixed conversations.',
    icon: Globe,
    gradient: 'from-emerald-500 to-teal-500',
  },
  {
    id: 'voice',
    title: 'Voice Conversation',
    description: 'Talk naturally with Circle Bubble. It listens, understands, and responds with voice. Supports interruption and multiple languages.',
    icon: Mic,
    gradient: 'from-pink-500 to-rose-500',
  },
  {
    id: 'screen',
    title: 'Screen Awareness',
    description: 'Let Circle Bubble see your screen (with your permission) to understand context, detect errors, and provide relevant help.',
    icon: Monitor,
    gradient: 'from-purple-500 to-violet-500',
  },
  {
    id: 'privacy',
    title: 'Your Privacy First',
    description: 'All processing happens locally when possible. You control what\'s shared. No data leaves your device without explicit consent.',
    icon: Shield,
    gradient: 'from-green-500 to-emerald-500',
  },
  {
    id: 'proactive',
    title: 'Proactive Assistance',
    description: 'Get helpful suggestions automatically while you work. Detect mistakes, get next steps, and stay in flow.',
    icon: Zap,
    gradient: 'from-amber-500 to-orange-500',
  },
  {
    id: 'ready',
    title: 'You\'re All Set!',
    description: 'Circle Bubble is ready to help. The floating bubble will stay accessible above your apps. Click it anytime to chat.',
    icon: Heart,
    gradient: 'from-bubble-500 to-accent-500',
  },
] as const;

export function OnboardingFlow({ onComplete, onNotification }: OnboardingFlowProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const { updateConfig } = useConfigStore();

  const current = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;

  const nextStep = () => {
    setDirection('forward');
    if (isLastStep) {
      completeOnboarding();
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    setDirection('backward');
    setCurrentStep(prev => prev - 1);
  };

  const completeOnboarding = async () => {
    await updateConfig({ language: 'en' });
    onNotification('success', 'Welcome!', 'Circle Bubble is ready to help you');
    onComplete();
  };

  const handleLanguageSelect = (lang: string) => {
    updateConfig({ language: lang });
    nextStep();
  };

  const handlePermissionRequest = async (permission: 'microphone' | 'screen') => {
    try {
      if (permission === 'microphone') {
        await navigator.mediaDevices.getUserMedia({ audio: true });
        onNotification('success', 'Microphone access granted', 'Voice conversation is now available');
      } else if (permission === 'screen') {
        // Just show info - actual screen capture will be requested when needed
        onNotification('info', 'Screen capture', 'You can enable screen capture anytime from the Screen tab');
      }
      nextStep();
    } catch (error) {
      onNotification('warning', 'Permission declined', 'You can enable this later in settings');
      nextStep();
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-950/90 backdrop-blur-sm pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="glass-panel rounded-3xl shadow-panel dark:shadow-panel-dark w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden flex flex-col pointer-events-auto"
        initial={{ opacity: 0, scale: 0.9, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: -30 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <div className="flex items-center justify-between p-4 border-b border-surface-200 dark:border-surface-700">
          <div className="flex items-center gap-2">
            <motion.div
              className="w-10 h-10 rounded-2xl bg-gradient-to-br from-bubble-500 to-accent-500 flex items-center justify-center"
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            >
              <Sparkles className="w-6 h-6 text-white" />
            </motion.div>
            <span className="font-semibold text-surface-900 dark:text-surface-100">Circle Bubble</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-surface-500 dark:text-surface-400">
            <span>{currentStep + 1} / {steps.length}</span>
            <button
              onClick={completeOnboarding}
              className="text-surface-500 hover:text-surface-700 dark:hover:text-surface-300"
              aria-label="Skip onboarding"
            >
              Skip
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              className="flex flex-col items-center text-center"
              initial={{ opacity: 0, x: direction === 'forward' ? 50 : -50, y: 20 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, x: direction === 'forward' ? -50 : 50, y: -20 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <motion.div
                className="w-24 h-24 rounded-3xl flex items-center justify-center mb-8"
                style={{ background: `linear-gradient(135deg, ${current.gradient.replace('from-', '').replace('to-', '')})` }}
                initial={{ scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 20 }}
              >
                <current.icon className="w-12 h-12 text-white" />
              </motion.div>

              <motion.h1
                className="text-3xl font-bold text-surface-900 dark:text-surface-100 mb-4 max-w-lg"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                {current.title}
              </motion.h1>

              <motion.p
                className="text-lg text-surface-500 dark:text-surface-400 mb-8 max-w-xl leading-relaxed"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                {current.description}
              </motion.p>

              {current.id === 'language' && (
                <motion.div
                  className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-lg"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  {['en', 'te', 'hi', 'es', 'fr', 'de', 'ja', 'ko', 'zh'].map(lang => {
                    const labels: Record<string, string> = {
                      en: 'English', te: 'Telugu', hi: 'Hindi',
                      es: 'Spanish', fr: 'French', de: 'German',
                      ja: 'Japanese', ko: 'Korean', zh: 'Chinese'
                    };
                    return (
                      <button
                        key={lang}
                        onClick={() => handleLanguageSelect(lang)}
                        className={cn(
                          'px-4 py-3 rounded-xl border-2 transition-all',
                          'bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700 hover:border-bubble-500'
                        )}
                      >
                        {labels[lang]}
                      </button>
                    );
                  })}
                </motion.div>
              )}

              {(current.id === 'voice' || current.id === 'screen') && (
                <motion.div
                  className="flex gap-3"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <button
                    onClick={() => handlePermissionRequest(current.id === 'voice' ? 'microphone' : 'screen')}
                    className="btn-primary flex-1"
                  >
                    {current.id === 'voice' ? 'Enable Microphone' : 'Enable Screen Capture'}
                  </button>
                  <button
                    onClick={nextStep}
                    className="btn-secondary flex-1"
                  >
                    Not Now
                  </button>
                </motion.div>
              )}

              {current.id === 'proactive' && (
                <motion.div
                  className="space-y-3 w-full max-w-lg"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <label className="flex items-center justify-between cursor-pointer p-4 rounded-xl bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700">
                    <div className="text-left">
                      <p className="font-medium text-surface-900 dark:text-surface-100">Enable proactive suggestions</p>
                      <p className="text-sm text-surface-500 dark:text-surface-400">Get helpful tips while you work</p>
                    </div>
                    <input
                      type="checkbox"
                      defaultChecked
                      className="w-5 h-5 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                    />
                  </label>
                  <label className="flex items-center justify-between cursor-pointer p-4 rounded-xl bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700">
                    <div className="text-left">
                      <p className="font-medium text-surface-900 dark:text-surface-100">Quiet mode</p>
                      <p className="text-sm text-surface-500 dark:text-surface-400">Only show critical notifications</p>
                    </div>
                    <input
                      type="checkbox"
                      className="w-5 h-5 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                    />
                  </label>
                </motion.div>
              )}

              {current.id === 'ready' && (
                <motion.div
                  className="space-y-3 w-full max-w-lg"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                >
                  <div className="p-4 rounded-xl bg-gradient-to-r from-bubble-500/10 to-accent-500/10 border border-bubble-200 dark:border-bubble-800">
                    <div className="flex items-center gap-3 text-bubble-700 dark:text-bubble-300">
                      <Brain className="w-5 h-5" />
                      <span className="font-medium">Click the bubble</span> to open the assistant panel
                    </div>
                    <div className="flex items-center gap-3 text-bubble-700 dark:text-bubble-300 mt-2">
                      <Mic className="w-5 h-5" />
                      <span className="font-medium">Press ⌘⇧Space</span> to toggle panel quickly
                    </div>
                    <div className="flex items-center gap-3 text-bubble-700 dark:text-bubble-300 mt-2">
                      <Zap className="w-5 h-5" />
                      <span className="font-medium">Drag the bubble</span> anywhere on screen
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between p-4 border-t border-surface-200 dark:border-surface-700 bg-white/50 dark:bg-surface-900/50">
          <AnimatePresence>
            {!isFirstStep && (
              <motion.button
                onClick={prevStep}
                className="btn-secondary"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <ArrowRight className="w-4 h-4 mr-1 rotate-180" />
                Back
              </motion.button>
            )}
          </AnimatePresence>

          <div className="flex-1" />

          <AnimatePresence>
            {isLastStep ? (
              <motion.button
                onClick={completeOnboarding}
                className="btn-primary text-lg px-8 py-3"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                Get Started
                <ArrowRight className="w-4 h-4 ml-1" />
              </motion.button>
            ) : (
              <motion.button
                onClick={nextStep}
                className="btn-primary"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                Next
                <ArrowRight className="w-4 h-4 ml-1" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}