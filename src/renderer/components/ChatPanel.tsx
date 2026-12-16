import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Mic, Monitor, Settings, Square, X } from 'lucide-react';
import { askAI } from '../lib/ai';
import NudgeCard from './NudgeCard';

type Msg = { id: string; role: 'user' | 'assistant'; text: string };

interface ChatPanelProps {
  onClose: () => void;
  onOpenSettings: () => void;
}

const drag = { WebkitAppRegion: 'drag' } as React.CSSProperties;
const noDrag = { WebkitAppRegion: 'no-drag' } as React.CSSProperties;

function speak(text: string) {
  const synth = window.speechSynthesis;
  if (!synth || !text) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
      { const lg = /[\u0C00-\u0C7F]/.test(text) ? 'te-IN' : /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-US';
        u.lang = lg;
        if (lg !== 'en-US') {
          const v = window.speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-').toLowerCase().startsWith(lg.slice(0, 2)));
          if (v) u.voice = v;
        } }
  u.rate = 1;
  u.onstart = () => window.electronAPI?.updateBubbleState?.('speaking');
  u.onend = () => window.electronAPI?.updateBubbleState?.('idle');
  u.onerror = () => window.electronAPI?.updateBubbleState?.('idle');
  synth.speak(u);
}

export function ChatPanel({ onClose, onOpenSettings }: ChatPanelProps) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const [recording, setRecording] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 140) + 'px';
  }, [input]);

  const send = async (override?: string) => {
    const text = (typeof override === 'string' ? override : input).trim();
    if (!text || busy) return;
    setInput('');

    const userMsg: Msg = { id: crypto.randomUUID(), role: 'user', text };
    const next = [...messages, userMsg];
    setMessages(next);
    setBusy(true);
    window.electronAPI?.updateBubbleState?.('thinking');

    const history = next.map((m) => ({ role: m.role, content: m.text }));
    const reply = await askAI(history);

    setMessages((m) => [...m, { id: crypto.randomUUID(), role: 'assistant', text: reply }]);
    setBusy(false);
    if (typeof override === 'string') speak(reply);
    else window.electronAPI?.updateBubbleState?.('idle');
  };

  const sendRef = useRef<(t?: string) => void>();
  sendRef.current = send;

  const askScreen = async () => {
    if (busy) return;
    const q = input.trim() || 'Ee screen lo em undi? Mistakes leka problems unte cheppu, ela fix cheyyalo kuda cheppu.';
    setInput('');
    const userMsg: Msg = { id: crypto.randomUUID(), role: 'user', text: '🖥 ' + q };
    const history = [...messages, userMsg].map((m) => ({ role: m.role, content: m.text }));
    setMessages((m) => [...m, userMsg]);
    setBusy(true);
    window.electronAPI?.updateBubbleState?.('thinking');
    const reply = await window.electronAPI.aiScreen(history.slice(0, -1), q);
    setMessages((m) => [...m, { id: crypto.randomUUID(), role: 'assistant', text: reply }]);
    setBusy(false);
    window.electronAPI?.updateBubbleState?.('idle');
  };


  const testTextStream = async (code: string) => {
    if (!code) return;
    console.log('[TextStream] Sending code to AI...');
    const result = await window.electronAPI.aiTextStream(code, 'activeFile.ts');
    console.log('[TextStream] Result:', result);
  };
  const toggleMic = async () => {
    if (recording) {
      recRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType });
        console.log('[mic] recorded KB:', Math.round(blob.size / 1024), 'type:', blob.type);
        window.electronAPI?.updateBubbleState?.('thinking');
        blob.arrayBuffer().then(async (buf) => {
          const text = await window.electronAPI.aiTranscribe(buf, blob.type);
          console.log('[mic] text:', text);
          if (text) sendRef.current?.(text);
          else window.electronAPI?.updateBubbleState?.('idle');
        });
        setRecording(false);
        window.electronAPI?.updateBubbleState?.('idle');
      };
      recRef.current = rec;
      rec.start();
      setRecording(true);
      window.electronAPI?.updateBubbleState?.('listening');
    } catch (err) {
      console.log('[mic] error:', err);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="cp-root">
      <style>{`
        .cp-root {
          --bg: #ffffff; --fg: #1f1f1f; --muted: #8a8a8a;
          --line: #e7e7e7; --user: #f1f1f1; --input: #f7f7f7;
          width: 100%; height: 100%; display: flex; flex-direction: column;
          background: var(--bg); color: var(--fg);
          border: 1px solid var(--line); border-radius: 16px; overflow: hidden;
          font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif;
          font-size: 14.5px; line-height: 1.55;
        }
        @media (prefers-color-scheme: dark) {
          .cp-root {
            --bg: #212121; --fg: #ececec; --muted: #9b9b9b;
            --line: #333333; --user: #2f2f2f; --input: #2a2a2a;
          }
        }
        .cp-head {
          height: 46px; flex-shrink: 0; display: flex; align-items: center;
          justify-content: space-between; padding: 0 10px 0 16px;
          border-bottom: 1px solid var(--line);
        }
        .cp-title { font-weight: 600; font-size: 14px; }
        .cp-icons { display: flex; gap: 2px; }
        .cp-icon {
          width: 30px; height: 30px; border: none; background: transparent;
          color: var(--muted); border-radius: 8px; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
        }
        .cp-icon:hover { background: var(--user); color: var(--fg); }
        .cp-body { flex: 1; overflow-y: auto; padding: 20px 16px 8px; }
        .cp-empty {
          height: 100%; display: flex; align-items: center; justify-content: center;
          font-size: 22px; font-weight: 500; color: var(--fg); text-align: center;
        }
        .cp-msg { margin-bottom: 20px; display: flex; }
        .cp-msg.user { justify-content: flex-end; }
        .cp-user {
          max-width: 80%; background: var(--user); padding: 8px 14px;
          border-radius: 18px; white-space: pre-wrap; word-break: break-word;
        }
        .cp-ai { max-width: 100%; white-space: pre-wrap; word-break: break-word; }
        .cp-dots { display: flex; gap: 4px; padding: 6px 0; }
        .cp-dots span {
          width: 6px; height: 6px; border-radius: 50%; background: var(--muted);
          animation: cp-blink 1.2s infinite ease-in-out;
        }
        .cp-dots span:nth-child(2) { animation-delay: .2s; }
        .cp-dots span:nth-child(3) { animation-delay: .4s; }
        @keyframes cp-blink { 0%,80%,100% { opacity: .25; } 40% { opacity: 1; } }
        .cp-foot { padding: 8px 14px 14px; flex-shrink: 0; }
        .cp-box {
          display: flex; align-items: flex-end; gap: 8px; background: var(--input);
          border: 1px solid var(--line); border-radius: 22px; padding: 8px 8px 8px 16px;
        }
        .cp-box textarea {
          flex: 1; resize: none; border: none; outline: none; background: transparent;
          color: var(--fg); font: inherit; max-height: 140px; padding: 5px 0;
        }
        .cp-box textarea::placeholder { color: var(--muted); }
        .cp-send {
          width: 32px; height: 32px; border-radius: 50%; border: none; flex-shrink: 0;
          background: var(--fg); color: var(--bg); cursor: pointer;
          display: flex; align-items: center; justify-content: center;
        }
        .cp-send:disabled { opacity: .25; cursor: default; }
      `}</style>

      <div className="cp-head" style={drag}>
        <span className="cp-title">Circle Bubble</span>
        <div className="cp-icons" style={noDrag}>
          <button className="cp-icon" onClick={onOpenSettings} aria-label="Settings">
            <Settings size={16} />
          </button>
          <button className="cp-icon" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
      </div>

      <div style={{ padding: "0 12px", flexShrink: 0 }}><NudgeCard /></div>
      <div className="cp-body">
        {messages.length === 0 && !busy ? (
          <div className="cp-empty">Ela help cheyyali?</div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`cp-msg ${m.role}`}>
              {m.role === 'user' ? (
                <div className="cp-user">{m.text}</div>
              ) : (
                <div className="cp-ai">{m.text}</div>
              )}
            </div>
          ))
        )}
        {busy && (
          <div className="cp-msg">
            <div className="cp-dots"><span /><span /><span /></div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="cp-foot">
        <div className="cp-box">
          <textarea
            ref={taRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Message Circle Bubble"
          />
          <button className="cp-icon" onClick={toggleMic} aria-label="Mic" title="Matladu">
            {recording ? <Square size={15} /> : <Mic size={17} />}
          </button>
          <button className="cp-icon" onClick={askScreen} disabled={busy} aria-label="Look at my screen" title="Screen chudu">
            <Monitor size={17} />
          </button>
          <button className="cp-send" onClick={send} disabled={!input.trim() || busy} aria-label="Send">
            <ArrowUp size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
