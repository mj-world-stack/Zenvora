import { useCallback, useRef } from 'react';
import { askAI } from './ai';
import { useBubbleStore } from '../stores/bubbleStore';

type Hist = { role: 'user' | 'assistant'; content: string };

export function useVoiceChat() {
  const { setBubbleState } = useBubbleStore();
  const setOrb = (s: string) => (setBubbleState as any)(s);
  const phase = useRef<'idle' | 'listening' | 'busy' | 'speaking'>('idle');
  const history = useRef<Hist[]>([]);
  const stopRec = useRef<(() => void) | null>(null);

  const speak = (text: string) =>
    new Promise<void>((resolve) => {
      const synth = window.speechSynthesis;
      if (!synth || !text) return resolve();
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      { const lg = /[\u0C00-\u0C7F]/.test(text) ? 'te-IN' : /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-US';
        u.lang = lg;
        if (lg !== 'en-US') {
          const v = window.speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-').toLowerCase().startsWith(lg.slice(0, 2)));
          if (v) u.voice = v;
        } }
      u.onend = () => resolve();
      u.onerror = () => resolve();
      synth.speak(u);
    });

  const listen = async (): Promise<Blob | null> => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Uint8Array(analyser.fftSize);

    let heard = false;
    const startedAt = Date.now();
    let lastVoice = startedAt;
    let timer: ReturnType<typeof setInterval>;

    return new Promise<Blob | null>((resolve) => {
      rec.onstop = () => {
        clearInterval(timer);
        stream.getTracks().forEach((t) => t.stop());
        ctx.close();
        resolve(heard ? new Blob(chunks, { type: rec.mimeType }) : null);
      };

      timer = setInterval(() => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / buf.length);
        const now = Date.now();
        if (rms > 0.03) {
          heard = true;
          lastVoice = now;
        }
        const silentAfterSpeech = heard && now - lastVoice > 1300;
        const nobodySpoke = !heard && now - startedAt > 7000;
        const tooLong = now - startedAt > 20000;
        if ((silentAfterSpeech || nobodySpoke || tooLong) && rec.state !== 'inactive') {
          rec.stop();
        }
      }, 100);

      stopRec.current = () => {
        if (rec.state !== 'inactive') rec.stop();
      };
      rec.start();
    });
  };

  const active = useRef(false);

  const toggle = useCallback(async () => {
    if (phase.current === 'listening') {
      stopRec.current?.();
      return;
    }
    if (phase.current === 'speaking') {
      active.current = false;
      window.speechSynthesis.cancel();
      return;
    }
    if (phase.current === 'busy') {
      active.current = false;
      return;
    }

    active.current = true;
    while (active.current) {
      try {
        phase.current = 'listening';
        setOrb('listening');
        const blob = await listen();
        if (!blob) break;

        phase.current = 'busy';
        setOrb('thinking');
        const text = await window.electronAPI.aiTranscribe(await blob.arrayBuffer(), blob.type);
        console.log('[voice] heard:', text);
        if (!text) break;

        history.current.push({ role: 'user', content: text });
        history.current = history.current.slice(-20);
        const reply = await askAI(history.current);
        history.current.push({ role: 'assistant', content: reply });
        if (!active.current) break;

        phase.current = 'speaking';
        setOrb('speaking');
        await speak(reply);
      } catch (err) {
        console.log('[voice] error:', err);
        break;
      }
    }
    active.current = false;
    phase.current = 'idle';
    setOrb('idle');
  }, []);

  return { toggle };
}
