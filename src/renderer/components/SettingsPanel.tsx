import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, User, Mic, Monitor, Brain, Shield, Globe, Bell, Palette, Keyboard, Download, Trash2, RefreshCw, Eye, EyeOff, Key, Server, Database, Cloud, Zap, Sparkles, Settings } from 'lucide-react';
import { cn } from '../utils/cn';
import { useConfigStore } from '../stores/configStore';
import { useConversationStore } from '../stores/conversationStore';
import type { BubbleConfig } from '../../shared/types';

interface SettingsPanelProps {
  onClose: () => void;
  onNotification: (type: string, title: string, message: string) => void;
}

const tabs = [
  { id: 'general', label: 'General', icon: User },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'bubble', label: 'Bubble', icon: Sparkles },
  { id: 'voice', label: 'Voice', icon: Mic },
  { id: 'ai', label: 'AI Models', icon: Brain },
  { id: 'privacy', label: 'Privacy', icon: Shield },
  { id: 'proactive', label: 'Proactive', icon: Zap },
  { id: 'advanced', label: 'Advanced', icon: Settings },
] as const;

export function SettingsPanel({ onClose, onNotification }: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<typeof tabs[number]['id']>('general');
  const { config, updateConfig, resetConfig } = useConfigStore();
  const { conversations, deleteConversation, clearCurrentConversation } = useConversationStore();

  const [settings, setSettings] = useState({
    // General
    language: config.language,
    theme: config.theme,
    startup: true,
    minimizeToTray: true,
    // Appearance
    reducedMotion: config.reducedMotion,
    bubbleSize: config.size,
    animationsEnabled: true,
    // Bubble
    alwaysOnTop: config.alwaysOnTop,
    clickThrough: config.clickThrough,
    showStateLabel: true,
    // Voice
    voiceEnabled: config.voiceEnabled,
    autoPlayVoice: true,
    interruptible: true,
    voiceLanguage: config.language,
    voiceSpeed: 1,
    voicePitch: 1,
    voiceVolume: 0.8,
    // AI
    defaultProvider: 'openai',
    defaultModel: 'gpt-4',
    temperature: 0.7,
    maxTokens: 4096,
    systemPrompt: 'You are Circle Bubble, a helpful AI companion that lives on the user\'s device. You can see their screen (with permission), hear their voice, and help them with tasks.',
    // Privacy
    screenCapture: 'on-demand' as 'never' | 'on-demand' | 'continuous',
    dataRetention: 30,
    analytics: false,
    crashReports: true,
    // Proactive
    proactiveEnabled: config.proactiveEnabled,
    quietMode: false,
    proactiveFrequency: 'medium' as 'low' | 'medium' | 'high',
    excludedApps: ['Chrome', 'Terminal'],
    // Advanced
    apiKeys: { openai: '', anthropic: '', google: '', groq: '' },
    backendUrl: 'http://localhost:3001',
    syncEnabled: false,
    autoUpdate: true,
  });

  useEffect(() => {
    setSettings(prev => ({
      ...prev,
      language: config.language,
      theme: config.theme,
      reducedMotion: config.reducedMotion,
      bubbleSize: config.size,
      alwaysOnTop: config.alwaysOnTop,
      clickThrough: config.clickThrough,
      voiceEnabled: config.voiceEnabled,
      proactiveEnabled: config.proactiveEnabled,
    }));
  }, [config]);

  const handleSettingChange = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const saveSettings = async () => {
    await updateConfig({
      language: settings.language,
      theme: settings.theme,
      reducedMotion: settings.reducedMotion,
      size: settings.bubbleSize,
      alwaysOnTop: settings.alwaysOnTop,
      clickThrough: settings.clickThrough,
      voiceEnabled: settings.voiceEnabled,
      proactiveEnabled: settings.proactiveEnabled,
    });
    onNotification('success', 'Settings saved', 'Your preferences have been updated');
  };

  const handleReset = async () => {
    if (window.confirm('Are you sure you want to reset all settings to defaults?')) {
      await resetConfig();
      setSettings({
        language: 'en',
        theme: 'system',
        startup: true,
        minimizeToTray: true,
        reducedMotion: false,
        bubbleSize: 64,
        animationsEnabled: true,
        alwaysOnTop: true,
        clickThrough: false,
        showStateLabel: true,
        voiceEnabled: true,
        autoPlayVoice: true,
        interruptible: true,
        voiceLanguage: 'en',
        voiceSpeed: 1,
        voicePitch: 1,
        voiceVolume: 0.8,
        defaultProvider: 'openai',
        defaultModel: 'gpt-4',
        temperature: 0.7,
        maxTokens: 4096,
        systemPrompt: 'You are Circle Bubble, a helpful AI companion that lives on the user\'s device. You can see their screen (with permission), hear their voice, and help them with tasks.',
        screenCapture: 'on-demand',
        dataRetention: 30,
        analytics: false,
        crashReports: true,
        proactiveEnabled: true,
        quietMode: false,
        proactiveFrequency: 'medium',
        excludedApps: ['Chrome', 'Terminal'],
        apiKeys: { openai: '', anthropic: '', google: '', groq: '' },
        backendUrl: 'http://localhost:3001',
        syncEnabled: false,
        autoUpdate: true,
      });
      onNotification('success', 'Settings reset', 'All settings have been restored to defaults');
    }
  };

  const exportData = () => {
    const data = {
      conversations,
      settings,
      timestamp: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `circle-bubble-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotification('success', 'Data exported', 'Your data has been downloaded');
  };

  const clearAllData = () => {
    if (window.confirm('This will delete ALL conversations and settings. This cannot be undone. Are you sure?')) {
      conversations.forEach(c => deleteConversation(c.id));
      clearCurrentConversation();
      handleReset();
      onNotification('success', 'Data cleared', 'All data has been removed');
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'general':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Language & Region</h3>
              <div className="space-y-4">
                <div>
                  <label className="label">Language</label>
                  <select
                    value={settings.language}
                    onChange={(e) => handleSettingChange('language', e.target.value)}
                    className="input"
                  >
                    <option value="en">English</option>
                    <option value="te">Telugu (తెలుగు)</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="ja">Japanese</option>
                    <option value="ko">Korean</option>
                    <option value="zh">Chinese</option>
                  </select>
                </div>
                <div>
                  <label className="label">Theme</label>
                  <div className="flex gap-2">
                    {['light', 'dark', 'system'].map(t => (
                      <button
                        key={t}
                        onClick={() => handleSettingChange('theme', t)}
                        className={cn(
                          'flex-1 btn-secondary py-2',
                          settings.theme === t && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400 border-bubble-500'
                        )}
                      >
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Application Behavior</h3>
              <div className="space-y-3">
                {[
                  { key: 'startup', label: 'Start on login', description: 'Launch Circle Bubble when you log in' },
                  { key: 'minimizeToTray', label: 'Minimize to tray', description: 'Keep running in background when closed' },
                ].map(item => (
                  <label key={item.key} className="flex items-center justify-between cursor-pointer">
                    <div>
                      <p className="font-medium text-surface-900 dark:text-surface-100">{item.label}</p>
                      <p className="text-sm text-surface-500 dark:text-surface-400">{item.description}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings[item.key as keyof typeof settings]}
                      onChange={(e) => handleSettingChange(item.key, e.target.checked)}
                      className="w-5 h-5 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>
        );

      case 'appearance':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Animations</h3>
              <div className="space-y-3">
                {[
                  { key: 'reducedMotion', label: 'Reduced motion', description: 'Minimize animations for accessibility' },
                  { key: 'animationsEnabled', label: 'Enable animations', description: 'Allow smooth transitions and effects' },
                ].map(item => (
                  <label key={item.key} className="flex items-center justify-between cursor-pointer">
                    <div>
                      <p className="font-medium text-surface-900 dark:text-surface-100">{item.label}</p>
                      <p className="text-sm text-surface-500 dark:text-surface-400">{item.description}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings[item.key as keyof typeof settings]}
                      onChange={(e) => handleSettingChange(item.key, e.target.checked)}
                      className="w-5 h-5 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Bubble Size</h3>
              <div className="space-y-2">
                <input
                  type="range"
                  min="48"
                  max="96"
                  step="4"
                  value={settings.bubbleSize}
                  onChange={(e) => handleSettingChange('bubbleSize', Number(e.target.value))}
                  className="w-full h-2 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none accent-bubble-500"
                />
                <div className="flex justify-between text-sm text-surface-500">
                  <span>Small (48px)</span>
                  <span>{settings.bubbleSize}px</span>
                  <span>Large (96px)</span>
                </div>
              </div>
            </div>
          </div>
        );

      case 'bubble':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Window Behavior</h3>
              <div className="space-y-3">
                {[
                  { key: 'alwaysOnTop', label: 'Always on top', description: 'Keep bubble above all other windows' },
                  { key: 'clickThrough', label: 'Click through', description: 'Allow clicks to pass through to windows behind' },
                  { key: 'showStateLabel', label: 'Show state label', description: 'Display current state text under bubble' },
                ].map(item => (
                  <label key={item.key} className="flex items-center justify-between cursor-pointer">
                    <div>
                      <p className="font-medium text-surface-900 dark:text-surface-100">{item.label}</p>
                      <p className="text-sm text-surface-500 dark:text-surface-400">{item.description}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings[item.key as keyof typeof settings]}
                      onChange={(e) => handleSettingChange(item.key, e.target.checked)}
                      className="w-5 h-5 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Keyboard Shortcuts</h3>
              <div className="space-y-2 text-sm">
                {[
                  { keys: '⌘⇧Space', action: 'Toggle panel' },
                  { keys: '⌘⇧B', action: 'Show bubble' },
                  { keys: '⌘⇧V', action: 'Voice input' },
                  { keys: '⌘⇧S', action: 'Screen capture' },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between py-2 px-3 bg-surface-100 dark:bg-surface-800 rounded-lg">
                    <kbd className="px-2 py-1 bg-surface-200 dark:bg-surface-700 rounded text-xs font-mono">{item.keys}</kbd>
                    <span className="text-surface-600 dark:text-surface-400">{item.action}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'voice':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Voice Settings</h3>
              <div className="space-y-3">
                {[
                  { key: 'voiceEnabled', label: 'Enable voice', description: 'Allow voice input and output' },
                  { key: 'autoPlayVoice', label: 'Auto-play responses', description: 'Automatically speak AI responses' },
                  { key: 'interruptible', label: 'Interruptible', description: 'Allow stopping speech by tapping bubble' },
                ].map(item => (
                  <label key={item.key} className="flex items-center justify-between cursor-pointer">
                    <div>
                      <p className="font-medium text-surface-900 dark:text-surface-100">{item.label}</p>
                      <p className="text-sm text-surface-500 dark:text-surface-400">{item.description}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings[item.key as keyof typeof settings]}
                      onChange={(e) => handleSettingChange(item.key, e.target.checked)}
                      className="w-5 h-5 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Voice Configuration</h3>
              <div className="space-y-4">
                <div>
                  <label className="label">Voice Language</label>
                  <select
                    value={settings.voiceLanguage}
                    onChange={(e) => handleSettingChange('voiceLanguage', e.target.value)}
                    className="input"
                  >
                    <option value="en">English</option>
                    <option value="te">Telugu</option>
                    <option value="hi">Hindi</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="ja">Japanese</option>
                    <option value="ko">Korean</option>
                    <option value="zh">Chinese</option>
                  </select>
                </div>
                {[
                  { key: 'voiceSpeed', label: 'Speed', min: 0.5, max: 2, step: 0.1, unit: 'x' },
                  { key: 'voicePitch', label: 'Pitch', min: 0.5, max: 2, step: 0.1, unit: '' },
                  { key: 'voiceVolume', label: 'Volume', min: 0, max: 1, step: 0.1, unit: '' },
                ].map(item => (
                  <div key={item.key}>
                    <label className="label flex justify-between">
                      {item.label}
                      <span>{settings[item.key as keyof typeof settings]}{item.unit}</span>
                    </label>
                    <input
                      type="range"
                      min={item.min}
                      max={item.max}
                      step={item.step}
                      value={settings[item.key as keyof typeof settings]}
                      onChange={(e) => handleSettingChange(item.key, Number(e.target.value))}
                      className="w-full h-2 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none accent-bubble-500"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'ai':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Default Model</h3>
              <div className="space-y-4">
                <div>
                  <label className="label">Provider</label>
                  <select
                    value={settings.defaultProvider}
                    onChange={(e) => handleSettingChange('defaultProvider', e.target.value)}
                    className="input"
                  >
                    <option value="openai">OpenAI</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="google">Google</option>
                    <option value="groq">Groq</option>
                    <option value="local">Local (Ollama)</option>
                  </select>
                </div>
                <div>
                  <label className="label">Model</label>
                  <select
                    value={settings.defaultModel}
                    onChange={(e) => handleSettingChange('defaultModel', e.target.value)}
                    className="input"
                  >
                    <option value="gpt-4">GPT-4</option>
                    <option value="gpt-4-turbo">GPT-4 Turbo</option>
                    <option value="claude-3-opus">Claude 3 Opus</option>
                    <option value="claude-3-sonnet">Claude 3 Sonnet</option>
                    <option value="gemini-pro">Gemini Pro</option>
                    <option value="llama-3-70b">Llama 3 70B</option>
                  </select>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Generation Parameters</h3>
              <div className="space-y-4">
                {[
                  { key: 'temperature', label: 'Temperature', min: 0, max: 2, step: 0.1 },
                  { key: 'maxTokens', label: 'Max Tokens', min: 512, max: 8192, step: 512 },
                ].map(item => (
                  <div key={item.key}>
                    <label className="label flex justify-between">
                      {item.label}
                      <span>{settings[item.key as keyof typeof settings]}</span>
                    </label>
                    <input
                      type="range"
                      min={item.min}
                      max={item.max}
                      step={item.step}
                      value={settings[item.key as keyof typeof settings]}
                      onChange={(e) => handleSettingChange(item.key, Number(e.target.value))}
                      className="w-full h-2 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none accent-bubble-500"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">System Prompt</h3>
              <textarea
                value={settings.systemPrompt}
                onChange={(e) => handleSettingChange('systemPrompt', e.target.value)}
                className="input min-h-[120px] font-mono text-sm resize-y"
                rows={6}
                placeholder="Enter system prompt..."
              />
            </div>
          </div>
        );

      case 'privacy':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Screen Capture</h3>
              <div className="space-y-3">
                {[
                  { value: 'never', label: 'Never', description: 'Disable screen capture entirely' },
                  { value: 'on-demand', label: 'On demand', description: 'Only capture when you explicitly request it' },
                  { value: 'continuous', label: 'Continuous', description: 'Allow continuous monitoring (requires explicit consent)' },
                ].map(item => (
                  <label key={item.value} className="flex items-start gap-3 cursor-pointer p-3 rounded-xl border transition-colors hover:bg-surface-50 dark:hover:bg-surface-800/50">
                    <input
                      type="radio"
                      name="screenCapture"
                      value={item.value}
                      checked={settings.screenCapture === item.value}
                      onChange={(e) => handleSettingChange('screenCapture', e.target.value)}
                      className="mt-1 w-4 h-4 text-bubble-500 border-surface-300 focus:ring-bubble-500"
                    />
                    <div>
                      <p className="font-medium text-surface-900 dark:text-surface-100">{item.label}</p>
                      <p className="text-sm text-surface-500 dark:text-surface-400">{item.description}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Data Management</h3>
              <div className="space-y-4">
                <div>
                  <label className="label">Data Retention (days)</label>
                  <input
                    type="number"
                    value={settings.dataRetention}
                    onChange={(e) => handleSettingChange('dataRetention', Number(e.target.value))}
                    min="1"
                    max="365"
                    className="input"
                  />
                </div>
                <div className="space-y-3">
                  {[
                    { key: 'analytics', label: 'Share usage analytics', description: 'Help improve Circle Bubble with anonymous data' },
                    { key: 'crashReports', label: 'Send crash reports', description: 'Automatically send crash logs for debugging' },
                  ].map(item => (
                    <label key={item.key} className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings[item.key as keyof typeof settings]}
                        onChange={(e) => handleSettingChange(item.key, e.target.checked)}
                        className="mt-1 w-4 h-4 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                      />
                      <div>
                        <p className="font-medium text-surface-900 dark:text-surface-100">{item.label}</p>
                        <p className="text-sm text-surface-500 dark:text-surface-400">{item.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Data Export & Deletion</h3>
              <div className="flex gap-2">
                <button onClick={exportData} className="btn-secondary">
                  <Download className="w-4 h-4 mr-1" />
                  Export All Data
                </button>
                <button onClick={clearAllData} className="btn-danger">
                  <Trash2 className="w-4 h-4 mr-1" />
                  Clear All Data
                </button>
              </div>
            </div>
          </div>
        );

      case 'proactive':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Proactive Assistance</h3>
              <div className="space-y-3">
                {[
                  { key: 'proactiveEnabled', label: 'Enable proactive suggestions', description: 'Get helpful suggestions while you work' },
                  { key: 'quietMode', label: 'Quiet mode', description: 'Only show critical notifications' },
                ].map(item => (
                  <label key={item.key} className="flex items-center justify-between cursor-pointer">
                    <div>
                      <p className="font-medium text-surface-900 dark:text-surface-100">{item.label}</p>
                      <p className="text-sm text-surface-500 dark:text-surface-400">{item.description}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings[item.key as keyof typeof settings]}
                      onChange={(e) => handleSettingChange(item.key, e.target.checked)}
                      className="w-5 h-5 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Frequency</h3>
              <div className="flex gap-2">
                {['low', 'medium', 'high'].map(f => (
                  <button
                    key={f}
                    onClick={() => handleSettingChange('proactiveFrequency', f)}
                    className={cn(
                      'flex-1 btn-secondary py-2',
                      settings.proactiveFrequency === f && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400 border-bubble-500'
                    )}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Excluded Applications</h3>
              <p className="text-sm text-surface-500 dark:text-surface-400 mb-3">
                Proactive suggestions won't appear when these apps are focused
              </p>
              <div className="flex flex-wrap gap-2">
                {['Chrome', 'Terminal', 'VS Code', 'Slack', 'Discord', 'Spotify', 'Figma', 'Docker'].map(app => (
                  <button
                    key={app}
                    onClick={() => handleSettingChange('excludedApps', settings.excludedApps.includes(app)
                      ? settings.excludedApps.filter(a => a !== app)
                      : [...settings.excludedApps, app]
                    )}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-sm border transition-colors',
                      settings.excludedApps.includes(app)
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
        );

      case 'advanced':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">API Keys</h3>
              <p className="text-sm text-surface-500 dark:text-surface-400 mb-4">
                Enter your API keys for each provider. Keys are stored securely on your device.
              </p>
              <div className="space-y-3">
                {[
                  { key: 'openai', label: 'OpenAI', placeholder: 'sk-...' },
                  { key: 'anthropic', label: 'Anthropic', placeholder: 'sk-ant-...' },
                  { key: 'google', label: 'Google', placeholder: 'AIza...' },
                  { key: 'groq', label: 'Groq', placeholder: 'gsk_...' },
                ].map(item => (
                  <div key={item.key}>
                    <label className="label">{item.label} API Key</label>
                    <input
                      type="password"
                      value={settings.apiKeys[item.key as keyof typeof settings.apiKeys]}
                      onChange={(e) => handleSettingChange('apiKeys', { ...settings.apiKeys, [item.key]: e.target.value })}
                      placeholder={item.placeholder}
                      className="input font-mono text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Backend Connection</h3>
              <div className="space-y-4">
                <div>
                  <label className="label">Backend URL</label>
                  <input
                    type="text"
                    value={settings.backendUrl}
                    onChange={(e) => handleSettingChange('backendUrl', e.target.value)}
                    className="input font-mono text-sm"
                    placeholder="http://localhost:3001"
                  />
                </div>
                <div className="space-y-3">
                  {[
                    { key: 'syncEnabled', label: 'Enable cross-device sync', description: 'Sync conversations and settings across devices' },
                    { key: 'autoUpdate', label: 'Auto-update', description: 'Automatically check for and install updates' },
                  ].map(item => (
                    <label key={item.key} className="flex items-center justify-between cursor-pointer">
                      <div>
                        <p className="font-medium text-surface-900 dark:text-surface-100">{item.label}</p>
                        <p className="text-sm text-surface-500 dark:text-surface-400">{item.description}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={settings[item.key as keyof typeof settings]}
                        onChange={(e) => handleSettingChange(item.key, e.target.checked)}
                        className="w-5 h-5 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Danger Zone</h3>
              <button onClick={handleReset} className="btn-danger">
                <RefreshCw className="w-4 h-4 mr-1" />
                Reset All Settings
              </button>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="glass-panel rounded-2xl shadow-panel dark:shadow-panel-dark w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col pointer-events-auto"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
      >
        <div className="flex items-center justify-between p-4 border-b border-surface-200 dark:border-surface-700 bg-white/50 dark:bg-surface-900/50 backdrop-blur-xl">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100">Settings</h2>
          <button
            onClick={onClose}
            className="btn-icon p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="w-48 border-r border-surface-200 dark:border-surface-700 bg-white/30 dark:bg-surface-900/30 overflow-y-auto">
            <nav className="p-2 space-y-1">
              {tabs.map(tab => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left transition-colors',
                      activeTab === tab.id
                        ? 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400'
                        : 'text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800'
                    )}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" />
                    <span className="font-medium">{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {renderTabContent()}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-4 border-t border-surface-200 dark:border-surface-700 bg-white/50 dark:bg-surface-900/50 backdrop-blur-xl">
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button onClick={saveSettings} className="btn-primary">
            <Save className="w-4 h-4 mr-1" />
            Save Settings
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}