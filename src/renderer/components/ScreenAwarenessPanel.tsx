import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Monitor, Camera, Crop, Zap, Brain, AlertTriangle, CheckCircle, XCircle, Loader2, Sparkles, Eye, EyeOff, Download, RefreshCw } from 'lucide-react';
import { cn } from '../utils/cn';
import { BubbleState } from '../shared/types';

interface ScreenAwarenessPanelProps {
  onNotification: (type: string, title: string, message: string) => void;
  onStateChange: (state: BubbleState) => void;
}

export function ScreenAwarenessPanel({ onNotification, onStateChange }: ScreenAwarenessPanelProps) {
  const [isCapturing, setIsCapturing] = useState(false);
  const [captureMode, setCaptureMode] = useState<'full' | 'window' | 'region'>('full');
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [detectedErrors, setDetectedErrors] = useState<Array<{type: string; message: string; severity: string}>>([]);
  const [suggestions, setSuggestions] = useState<Array<{title: string; description: string; type: string}>>([]);
  const [selectedDisplay, setSelectedDisplay] = useState<number>(0);
  const [displays, setDisplays] = useState<Array<{id: string; name: string}>>([]);
  const [permissionStatus, setPermissionStatus] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    checkPermissions();
    loadDisplays();
  }, []);

  const checkPermissions = async () => {
    try {
      const status = await navigator.permissions.query({ name: 'screen-capture' as any });
      setPermissionStatus(status.state);
      status.onchange = () => setPermissionStatus(status.state);
    } catch {
      setPermissionStatus('unknown');
    }
  };

  const loadDisplays = async () => {
    try {
      const displayList = await window.electronAPI?.getDisplays();
      if (displayList) {
        setDisplays(displayList.map((d, i) => ({
          id: d.id,
          name: `Display ${i + 1} (${d.bounds.width}x${d.bounds.height})`
        })));
      }
    } catch (error) {
      console.error('Failed to load displays:', error);
    }
  };

  const startCapture = async () => {
    if (permissionStatus === 'denied') {
      onNotification('error', 'Permission denied', 'Screen capture permission is required. Please enable it in system settings.');
      return;
    }

    try {
      setIsCapturing(true);
      onStateChange('working');

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: captureMode === 'full' ? 'monitor' : 'window',
          cursor: 'always',
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      stream.getVideoTracks()[0].onended = () => {
        setIsCapturing(false);
        onStateChange('idle');
      };

      onNotification('success', 'Screen capture started', 'Click "Capture Screenshot" to analyze the current screen');
    } catch (error) {
      setIsCapturing(false);
      onStateChange('idle');
      onNotification('error', 'Capture failed', 'Could not start screen capture. Please check permissions.');
    }
  };

  const stopCapture = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCapturing(false);
    onStateChange('idle');
  };

  const captureScreenshot = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    try {
      onStateChange('thinking');
      setIsAnalyzing(true);

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx?.drawImage(video, 0, 0);

      const dataUrl = canvas.toDataURL('image/png');
      setScreenshot(dataUrl);

      // Simulate AI analysis
      await new Promise(resolve => setTimeout(resolve, 2000));

      const mockAnalysis = `I can see your screen showing a ${captureMode} capture. The analysis would typically include:
- Text content extraction (OCR)
- UI element detection
- Error identification
- Code analysis if an IDE is visible
- Application context understanding

This is a mock response. In the full implementation, this would use your configured AI provider with vision capabilities to analyze the screenshot.`;

      setAnalysis(mockAnalysis);

      // Mock detected errors
      setDetectedErrors([
        { type: 'syntax', message: 'Missing semicolon on line 42', severity: 'medium' },
        { type: 'warning', message: 'Unused variable "temp" declared', severity: 'low' },
      ]);

      // Mock suggestions
      setSuggestions([
        { title: 'Fix syntax error', description: 'Add semicolon at end of line 42', type: 'fix' },
        { title: 'Remove unused variable', description: 'Delete "temp" variable declaration', type: 'improvement' },
      ]);

      onStateChange('detecting');
      setIsAnalyzing(false);
      onNotification('success', 'Analysis complete', 'Found 2 issues and 2 suggestions');
    } catch (error) {
      setIsAnalyzing(false);
      onStateChange('error');
      onNotification('error', 'Analysis failed', 'Could not analyze screenshot');
    }
  };

  const captureRegion = async () => {
    // In a real implementation, this would show a region selector overlay
    onNotification('info', 'Region capture', 'Region selection would open an overlay to select an area');
  };

  const downloadScreenshot = () => {
    if (screenshot) {
      const link = document.createElement('a');
      link.href = screenshot;
      link.download = `circle-bubble-screenshot-${Date.now()}.png`;
      link.click();
    }
  };

  const clearAnalysis = () => {
    setScreenshot(null);
    setAnalysis(null);
    setDetectedErrors([]);
    setSuggestions([]);
    onStateChange('idle');
  };

  return (
    <div className="flex flex-col h-full bg-white/30 dark:bg-surface-900/30">
      <div className="p-4 border-b border-surface-200 dark:border-surface-700 bg-white/50 dark:bg-surface-900/50 backdrop-blur-xl">
        <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100 mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-bubble-500" />
          Screen Awareness
        </h2>

        <div className="space-y-4">
          <div>
            <label className="label">Capture Mode</label>
            <div className="flex gap-2">
              {(['full', 'window', 'region'] as const).map(mode => (
                <button
                  key={mode}
                  onClick={() => setCaptureMode(mode)}
                  className={cn(
                    'flex-1 btn-secondary text-sm py-2',
                    captureMode === mode && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400 border-bubble-500'
                  )}
                >
                  {mode === 'full' && <Monitor className="w-4 h-4 mr-1" />}
                  {mode === 'window' && <Camera className="w-4 h-4 mr-1" />}
                  {mode === 'region' && <Crop className="w-4 h-4 mr-1" />}
                  {mode.charAt(0).toUpperCase() + mode.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {displays.length > 1 && (
            <div>
              <label className="label">Display</label>
              <select
                value={selectedDisplay}
                onChange={(e) => setSelectedDisplay(Number(e.target.value))}
                className="input"
              >
                {displays.map((display, index) => (
                  <option key={display.id} value={index}>{display.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-2">
            {!isCapturing ? (
              <button
                onClick={startCapture}
                disabled={permissionStatus === 'denied'}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                <Monitor className="w-4 h-4" />
                Start Capture
              </button>
            ) : (
              <>
                <button
                  onClick={captureScreenshot}
                  disabled={isAnalyzing}
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  <Camera className="w-4 h-4" />
                  {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Capture'}
                </button>
                <button
                  onClick={stopCapture}
                  className="btn-secondary flex items-center justify-center gap-2"
                >
                  <XCircle className="w-4 h-4" />
                  Stop
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 text-sm text-surface-500 dark:text-surface-400">
            <span className={cn('w-2 h-2 rounded-full', permissionStatus === 'granted' ? 'bg-green-500' : permissionStatus === 'denied' ? 'bg-red-500' : 'bg-yellow-500')} />
            <span>
              Permission: {permissionStatus === 'granted' ? 'Granted' : permissionStatus === 'denied' ? 'Denied' : 'Unknown'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        {isCapturing && videoRef.current && (
          <div className="relative aspect-video rounded-xl overflow-hidden bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              autoPlay
              playsInline
              muted
            />
            <canvas ref={canvasRef} className="hidden" />
            <div className="absolute bottom-2 left-2 right-2 flex justify-center gap-2 pointer-events-none">
              <div className="bg-black/50 backdrop-blur-sm rounded-full px-3 py-1 text-white text-xs flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                LIVE
              </div>
            </div>
          </div>
        )}

        {screenshot && !isCapturing && (
          <div className="relative">
            <div className="aspect-video rounded-xl overflow-hidden bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700">
              <img src={screenshot} alt="Screenshot" className="w-full h-full object-cover" />
            </div>
            <div className="absolute top-2 right-2 flex gap-1">
              <button
                onClick={downloadScreenshot}
                className="btn-icon p-2 rounded-lg bg-white/90 dark:bg-surface-900/90 backdrop-blur-sm"
                aria-label="Download screenshot"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={clearAnalysis}
                className="btn-icon p-2 rounded-lg bg-white/90 dark:bg-surface-900/90 backdrop-blur-sm"
                aria-label="Clear analysis"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {!isCapturing && !screenshot && (
          <motion.div
            className="flex flex-col items-center justify-center h-64 text-center px-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <motion.div
              className="w-20 h-20 rounded-2xl bg-gradient-to-br from-bubble-500 to-accent-500 flex items-center justify-center mb-6"
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
            >
              <Eye className="w-10 h-10 text-white" />
            </motion.div>
            <h3 className="text-xl font-semibold text-surface-900 dark:text-surface-100 mb-2">
              Screen Awareness
            </h3>
            <p className="text-surface-500 dark:text-surface-400 mb-6 max-w-xs">
              Capture your screen to let Circle Bubble understand what you're working on. It can analyze code, detect errors, explain UI elements, and provide contextual help.
            </p>
            <button
              onClick={startCapture}
              disabled={permissionStatus === 'denied'}
              className="btn-primary"
            >
              <Monitor className="w-4 h-4 mr-2" />
              Start Screen Capture
            </button>
          </motion.div>
        )}

        {analysis && (
          <AnimatePresence>
            <motion.div
              className="card p-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-semibold text-surface-900 dark:text-surface-100 flex items-center gap-2">
                  <Brain className="w-5 h-5 text-bubble-500" />
                  AI Analysis
                </h3>
                <span className="text-xs px-2 py-1 bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400 rounded-full">
                  {detectedErrors.length} issues, {suggestions.length} suggestions
                </span>
              </div>
              <div className="prose prose-sm dark:prose-invert max-w-none text-surface-700 dark:text-surface-300">
                <p className="whitespace-pre-wrap">{analysis}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        {detectedErrors.length > 0 && (
          <AnimatePresence>
            <motion.div
              className="card p-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <h3 className="font-semibold text-surface-900 dark:text-surface-100 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-warning" />
                Detected Issues
              </h3>
              <div className="space-y-2">
                {detectedErrors.map((error, index) => (
                  <motion.div
                    key={index}
                    className={cn(
                      'p-3 rounded-xl border-l-4',
                      error.severity === 'critical' && 'bg-error/10 border-error',
                      error.severity === 'high' && 'bg-error/10 border-error',
                      error.severity === 'medium' && 'bg-warning/10 border-warning',
                      error.severity === 'low' && 'bg-bubble-100 dark:bg-bubble-900/30 border-bubble-500'
                    )}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="font-medium text-surface-900 dark:text-surface-100 capitalize">{error.type}</p>
                        <p className="text-sm text-surface-600 dark:text-surface-400 mt-1">{error.message}</p>
                      </div>
                      <span className={cn(
                        'text-xs px-2 py-1 rounded-full',
                        error.severity === 'critical' && 'bg-error/20 text-error',
                        error.severity === 'high' && 'bg-error/20 text-error',
                        error.severity === 'medium' && 'bg-warning/20 text-warning',
                        error.severity === 'low' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400'
                      )}>
                        {error.severity}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        {suggestions.length > 0 && (
          <AnimatePresence>
            <motion.div
              className="card p-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <h3 className="font-semibold text-surface-900 dark:text-surface-100 mb-3 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-accent-500" />
                Suggestions
              </h3>
              <div className="space-y-2">
                {suggestions.map((suggestion, index) => (
                  <motion.div
                    key={index}
                    className="p-3 rounded-xl bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="font-medium text-surface-900 dark:text-surface-100">{suggestion.title}</p>
                        <p className="text-sm text-surface-600 dark:text-surface-400 mt-1">{suggestion.description}</p>
                      </div>
                      <span className={cn(
                        'text-xs px-2 py-1 rounded-full',
                        suggestion.type === 'fix' && 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
                        suggestion.type === 'improvement' && 'bg-bubble-100 dark:bg-bubble-900/30 text-bubble-600 dark:text-bubble-400',
                        suggestion.type === 'warning' && 'bg-warning/10 text-warning',
                        suggestion.type === 'info' && 'bg-surface-200 dark:bg-surface-700 text-surface-600 dark:text-surface-400'
                      )}>
                        {suggestion.type}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}