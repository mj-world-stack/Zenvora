import { desktopCapturer } from 'electron';
import { isMuted, getCurrentApp } from './watcher';

let prev: number[] | null = null;
let dirty = false;
let timer: ReturnType<typeof setInterval> | null = null;
let busy = false;

async function tinyFrame(): Promise<number[] | null> {
  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: { width: 160, height: 90 },
  });
  const img = sources[0]?.thumbnail;
  if (!img || img.isEmpty()) return null;
  const buf = img.resize({ width: 32, height: 18 }).toBitmap();
  const out: number[] = [];
  for (let i = 0; i + 3 < buf.length; i += 4) {
    out.push(0.114 * buf[i] + 0.587 * buf[i + 1] + 0.299 * buf[i + 2]);
  }
  return out;
}

export function startAutoWatch(onSettled?: (app: string) => void) {
  if (timer) return;
  timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      if (isMuted()) {
        prev = null;
        dirty = false;
        return;
      }
      const frame = await tinyFrame();
      if (!frame) return;
      if (prev && prev.length === frame.length) {
        let sum = 0;
        for (let i = 0; i < frame.length; i++) sum += Math.abs(frame[i] - prev[i]);
        const diff = sum / frame.length;
        if (diff > 6) {
          dirty = true;
        } else if (dirty) {
          dirty = false;
          console.log('[auto] settled on', getCurrentApp());
          onSettled?.(getCurrentApp());
        }
      }
      prev = frame;
    } catch (err) {
      console.log('[auto] error:', err);
    } finally {
      busy = false;
    }
  }, 3000);
}

export function stopAutoWatch() {
  if (timer) clearInterval(timer);
  timer = null;
  prev = null;
  dirty = false;
}
