import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Settings, VolumeX, Sparkles, Play, AudioWaveform } from 'lucide-react';
import { cn } from '../utils/cn';
import type { BubbleState } from '../../shared/types';

interface VoiceInterfaceProps {
  onNotification: (type: string, title: string, message: string) => void;
  onStateChange: (state: BubbleState) => void;
  language: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

const languages = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'te', name: 'Telugu', flag: '🇮🇳' },
  { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
  { code: 'es', name: 'Spanish', flag: '🇪🇸' },
  { code: 'fr', name: 'French', flag: '🇫🇷' },
  { code: 'de', name: 'German', flag: '🇩🇪' },
  { code: 'ja', name: 'Japanese', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', flag: '🇰🇷' },
  { code: 'zh', name: 'Chinese', flag: '🇨🇳' },
];

export function VoiceInterface({ onNotification, onStateChange, language }: VoiceInterfaceProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [speed, setSpeed] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [selectedVoice] = useState('default');
  const [selectedLanguage, setSelectedLanguage] = useState(language);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [conversationHistory, setConversationHistory] = useState<ChatMessage[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [interruptible, setInterruptible] = useState(true);
  const [isMuted] = useState(false);

  const synthesisRef = useRef<SpeechSynthesisUtterance | null>(null);
  const recognitionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Refs so recognition callbacks never go stale
  const isListeningRef = useRef(false);
  const onNotificationRef = useRef(onNotification);
  const onStateChangeRef = useRef(onStateChange);
  const handleVoiceInputRef = useRef<(text: string) => void>(() => {});

  useEffect(() => {
    onNotificationRef.current = onNotification;
    onStateChangeRef.current = onStateChange;
  }, [onNotification, onStateChange]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  // ---------- Speech synthesis ----------
  const speak = useCallback(
    (text: string) => {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = selectedLanguage;
      utterance.rate = speed;
      utterance.pitch = pitch;
      utterance.volume = isMuted ? 0 : volume;

      const voices = window.speechSynthesis.getVoices();
      const voice =
        voices.find((v) => v.name === selectedVoice) ||
        voices.find((v) => v.lang.startsWith(selectedLanguage));
      if (voice) utterance.voice = voice;

      utterance.onstart = () => {
        setIsSpeaking(true);
        onStateChangeRef.current('speaking' as BubbleState);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        onStateChangeRef.current('idle' as BubbleState);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        onStateChangeRef.current('idle' as BubbleState);
      };

      synthesisRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [selectedLanguage, speed, pitch, volume, selectedVoice, isMuted]
  );

  // ---------- Handle recognized text ----------
  const handleVoiceInput = useCallback(
    async (text: string) => {
      setConversationHistory((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'user', text, timestamp: new Date() },
      ]);

      onStateChangeRef.current('thinking' as BubbleState);

      // TODO: replace with real AI call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const response = `I heard you say: "${text}". This is a voice response from Circle Bubble.`;

      setConversationHistory((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', text: response, timestamp: new Date() },
      ]);

      if (autoPlay && !isMuted) {
        speak(response);
      } else {
        onStateChangeRef.current('idle' as BubbleState);
      }
    },
    [autoPlay, isMuted, speak]
  );

  useEffect(() => {
    handleVoiceInputRef.current = handleVoiceInput;
  }, [handleVoiceInput]);

  // ---------- Speech recognition setup (only re-runs when language changes) ----------
  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = selectedLanguage;

    recognition.onresult = (event: any) => {
      let finalText = '';
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalText += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      if (finalText) {
        setTranscript((prev) => prev + finalText);
        handleVoiceInputRef.current(finalText);
      }
      setInterimTranscript(interim);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      if (event.error !== 'no-speech') {
        onNotificationRef.current('error', 'Voice recognition error', event.error);
      }
      setIsListening(false);
      onStateChangeRef.current('idle' as BubbleState);
    };

    recognition.onend = () => {
      if (isListeningRef.current) {
        try {
          recognition.start();
        } catch {
          /* already started */
        }
      }
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.onend = null;
      try {
        recognition.stop();
      } catch {
        /* ignore */
      }
    };
  }, [selectedLanguage]);

  // ---------- Mic analyser (for the visualizer) ----------
  const startAnalyser = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      ctx.createMediaStreamSource(stream).connect(analyser);
      audioContextRef.current = ctx;
      analyserRef.current = analyser;
    } catch (err) {
      console.warn('Mic analyser unavailable:', err);
    }
  }, []);

  const stopAnalyser = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    audioContextRef.current?.close().catch(() => {});
    audioContextRef.current = null;
    analyserRef.current = null;
  }, []);

  useEffect(() => stopAnalyser, [stopAnalyser]);

  // ---------- Canvas visualizer ----------
  useEffect(() => {
    if (!isListening) return;
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 0.8;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height * 0.8;
        const hue = 200 + (i / bufferLength) * 60;
        ctx.fillStyle = `hsl(${hue}, 70%, 50%)`;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        x += canvas.width / bufferLength;
      }
    };
    draw();

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isListening]);

  // ---------- Auto-scroll ----------
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversationHistory]);

  // ---------- Controls ----------
  const toggleListening = useCallback(async () => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      onNotificationRef.current(
        'error',
        'Not supported',
        'Speech recognition is not supported here'
      );
      return;
    }

    if (isListening) {
      isListeningRef.current = false;
      recognition.stop();
      stopAnalyser();
      setIsListening(false);
      onStateChangeRef.current('idle' as BubbleState);
    } else {
      setTranscript('');
      setInterimTranscript('');
      await startAnalyser();
      try {
        recognition.lang = selectedLanguage;
        recognition.start();
        isListeningRef.current = true;
        setIsListening(true);
        onStateChangeRef.current('listening' as BubbleState);
      } catch (err) {
        console.error(err);
      }
    }
  }, [isListening, selectedLanguage, startAnalyser, stopAnalyser]);

  const stopSpeaking = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    onStateChangeRef.current('idle' as BubbleState);
  }, []);

  const handleVolumeChange = (value: number) => {
    setVolume(value);
    if (synthesisRef.current) {
      synthesisRef.current.volume = isMuted ? 0 : value;
    }
  };

  const formatTime = (date: Date) =>
    new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col h-full bg-white/30 dark:bg-surface-900/30">
      <div className="p-4 border-b border-surface-200 dark:border-surface-700 bg-white/50 dark:bg-surface-900/50 backdrop-blur-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100">
            Voice Conversation
          </h2>
          <div className="flex items-center gap-2">
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="input text-sm py-1.5 px-3"
              aria-label="Language"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name}
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="btn-icon p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
              aria-label="Voice settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-6">
          <motion.button
            onClick={toggleListening}
            className={cn(
              'relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300',
              isListening
                ? 'bg-gradient-to-br from-green-500 to-emerald-600 shadow-lg shadow-green-500/50'
                : 'bg-surface-100 dark:bg-surface-800 border border-surface-200 dark:border-surface-700'
            )}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            aria-label={isListening ? 'Stop listening' : 'Start listening'}
          >
            <div className="absolute inset-0 rounded-full bg-current opacity-20 blur-xl" />
            {isListening && (
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-current"
                animate={{ scale: [1, 1.5], opacity: [1, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
              />
            )}
            <Mic
              className={cn(
                'w-8 h-8 relative z-10',
                isListening ? 'text-white' : 'text-surface-600 dark:text-surface-400'
              )}
            />
          </motion.button>

          {isSpeaking && (
            <motion.button
              onClick={stopSpeaking}
              className="relative w-20 h-20 rounded-full bg-gradient-to-br from-pink-500 to-rose-600 shadow-lg shadow-pink-500/50 flex items-center justify-center transition-all duration-300"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              aria-label="Stop speaking"
            >
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-current"
                animate={{ scale: [1, 1.5], opacity: [1, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
              />
              <VolumeX className="w-8 h-8 text-white relative z-10" />
            </motion.button>
          )}
        </div>

        {(isListening || interimTranscript) && (
          <motion.div
            className="mt-4 p-4 bg-bubble-50 dark:bg-bubble-900/20 rounded-xl border border-bubble-200 dark:border-bubble-800"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-sm text-bubble-700 dark:text-bubble-300 font-medium mb-1">
              {isListening ? 'Listening...' : 'Processing...'}
            </p>
            <p className="text-surface-900 dark:text-surface-100 font-mono text-sm">
              {transcript}
              {interimTranscript && <span className="text-bubble-500/70">{interimTranscript}</span>}
            </p>
          </motion.div>
        )}

        {showSettings && (
          <motion.div
            className="mt-4 p-4 bg-surface-100 dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
          >
            <h3 className="font-medium text-surface-900 dark:text-surface-100 mb-4">Voice Settings</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Volume</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={volume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  className="w-full h-2 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none accent-bubble-500"
                />
                <div className="flex justify-between text-xs text-surface-500 mt-1">
                  <span>0%</span>
                  <span>{Math.round(volume * 100)}%</span>
                  <span>100%</span>
                </div>
              </div>
              <div>
                <label className="label">Speed</label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full h-2 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none accent-bubble-500"
                />
                <div className="flex justify-between text-xs text-surface-500 mt-1">
                  <span>0.5x</span>
                  <span>{speed.toFixed(1)}x</span>
                  <span>2x</span>
                </div>
              </div>
              <div>
                <label className="label">Pitch</label>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={pitch}
                  onChange={(e) => setPitch(Number(e.target.value))}
                  className="w-full h-2 bg-surface-200 dark:bg-surface-700 rounded-lg appearance-none accent-bubble-500"
                />
                <div className="flex justify-between text-xs text-surface-500 mt-1">
                  <span>0.5</span>
                  <span>{pitch.toFixed(1)}</span>
                  <span>2</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <label className="label mb-0">Auto-play responses</label>
                <input
                  type="checkbox"
                  checked={autoPlay}
                  onChange={(e) => setAutoPlay(e.target.checked)}
                  className="w-5 h-5 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                />
              </div>
              <div className="flex items-center justify-between">
                <label className="label mb-0">Interruptible</label>
                <input
                  type="checkbox"
                  checked={interruptible}
                  onChange={(e) => setInterruptible(e.target.checked)}
                  className="w-5 h-5 rounded border-surface-300 dark:border-surface-600 text-bubble-500 focus:ring-bubble-500"
                />
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
        <AnimatePresence>
          {conversationHistory.length === 0 && (
            <motion.div
              className="flex flex-col items-center justify-center h-full text-center px-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <motion.div
                className="w-24 h-24 rounded-2xl bg-gradient-to-br from-bubble-500 to-accent-500 flex items-center justify-center mb-6"
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
              >
                <AudioWaveform className="w-12 h-12 text-white" />
              </motion.div>
              <h3 className="text-xl font-semibold text-surface-900 dark:text-surface-100 mb-2">
                Voice Conversation
              </h3>
              <p className="text-surface-500 dark:text-surface-400 mb-6 max-w-xs">
                Tap the microphone button to start talking with Circle Bubble. Supports English and
                Telugu with natural mixed conversation.
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                <button
                  onClick={() => {
                    setTranscript('Hello, how can you help me today?');
                    handleVoiceInput('Hello, how can you help me today?');
                  }}
                  className="btn-secondary text-sm"
                >
                  Try: "Hello"
                </button>
                <button
                  onClick={() => {
                    setTranscript('Explain this code to me');
                    handleVoiceInput('Explain this code to me');
                  }}
                  className="btn-secondary text-sm"
                >
                  Try: "Explain code"
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {conversationHistory.map((msg, index) => (
          <motion.div
            key={msg.id}
            className={cn('flex gap-3', msg.role === 'user' && 'flex-row-reverse')}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div
              className={cn(
                'w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0',
                msg.role === 'user'
                  ? 'bg-gradient-to-br from-green-500 to-emerald-600'
                  : 'bg-gradient-to-br from-pink-500 to-rose-600'
              )}
            >
              {msg.role === 'user' ? (
                <Mic className="w-5 h-5 text-white" />
              ) : (
                <Sparkles className="w-5 h-5 text-white" />
              )}
            </div>
            <div
              className={cn(
                'max-w-[80%] rounded-2xl px-4 py-3',
                msg.role === 'user'
                  ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-br-md'
                  : 'bg-gradient-to-br from-pink-500 to-rose-600 text-white rounded-bl-md'
              )}
            >
              <p className="whitespace-pre-wrap">{msg.text}</p>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/20">
                <span className="text-xs text-white/70">{formatTime(msg.timestamp)}</span>
                {msg.role === 'assistant' && (
                  <button
                    onClick={() => speak(msg.text)}
                    className="btn-icon p-1 rounded-lg hover:bg-white/20 text-white/70 transition-colors"
                    aria-label="Replay"
                  >
                    <Play className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        ))}

        <div className="h-8" ref={endRef} />
      </div>

      <canvas
        ref={canvasRef}
        className="h-16 w-full bg-surface-100 dark:bg-surface-800 border-t border-surface-200 dark:border-surface-700"
        width={400}
        height={80}
        style={{ display: isListening ? 'block' : 'none' }}
      />
    </div>
  );
}