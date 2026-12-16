import { safeStorage, net } from 'electron';
import Store from 'electron-store';

export type ProviderId = 'groq' | 'openrouter' | 'openai' | 'ollama' | 'gemini';
export type ChatMsg = { role: 'system' | 'user' | 'assistant'; content: string | any[] };

interface ProviderInfo {
  baseUrl: string;
  defaultModel: string;
  needsKey: boolean;
}

export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  groq: { baseUrl: 'https://api.groq.com/openai/v1', defaultModel: 'openai/gpt-oss-120b', needsKey: true },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', defaultModel: 'openai/gpt-4o-mini', needsKey: true },
  openai: { baseUrl: 'https://api.openai.com/v1', defaultModel: 'gpt-4o-mini', needsKey: true },
  gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', defaultModel: 'gemini-2.5-flash', needsKey: true },
  ollama: { baseUrl: 'http://127.0.0.1:11434/v1', defaultModel: 'llama3.2', needsKey: false },
};

interface AIStore {
  provider: ProviderId;
  models: Partial<Record<ProviderId, string>>;
  keys: Partial<Record<ProviderId, string>>; // encrypted, base64
}

const store = new Store<AIStore>({
  name: 'circle-bubble-ai',
  defaults: { provider: 'groq', models: {}, keys: {} },
});

const SYSTEM_PROMPT =
  "You are Circle Bubble, a friendly AI companion that lives on the user's screen. " +
  'Reply in the same language the user writes in (English, Telugu, or a mix). Be concise and helpful.';

function readKey(p: ProviderId): string | null {
  const enc = store.get('keys')[p];
  if (!enc) return null;
  try {
    return safeStorage.decryptString(Buffer.from(enc, 'base64'));
  } catch {
    return null;
  }
}

// Safe to send to renderer: never includes the key itself
export function getAIConfig() {
  const provider = store.get('provider');
  const models = store.get('models');
  const keys = store.get('keys');
  return {
    provider,
    models: Object.fromEntries(
      (Object.keys(PROVIDERS) as ProviderId[]).map((p) => [p, models[p] || PROVIDERS[p].defaultModel])
    ),
    hasKey: Object.fromEntries((Object.keys(PROVIDERS) as ProviderId[]).map((p) => [p, !!keys[p]])),
  };
}

export function setAIConfig(cfg: { provider?: ProviderId; model?: string; apiKey?: string }) {
  const provider = cfg.provider ?? store.get('provider');
  if (cfg.provider) store.set('provider', cfg.provider);
  if (cfg.model) store.set('models', { ...store.get('models'), [provider]: cfg.model });
  if (cfg.apiKey !== undefined) {
    const keys = { ...store.get('keys') };
    if (cfg.apiKey === '') {
      delete keys[provider];
    } else {
      if (!safeStorage.isEncryptionAvailable()) throw new Error('Secure storage not available');
      keys[provider] = safeStorage.encryptString(cfg.apiKey).toString('base64');
    }
    store.set('keys', keys);
  }
  return getAIConfig();
}

export async function chat(history: ChatMsg[]): Promise<string> {
  const provider = store.get('provider');
  const info = PROVIDERS[provider];
  const model = store.get('models')[provider] || info.defaultModel;
  const key = readKey(provider);

  if (info.needsKey && !key) {
    return `${provider} API key ledu. Settings lo key pettandi.`;
  }

  try {
    const doFetch = () => net.fetch(`${info.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...history],
        temperature: 0.7,
      }),
    });

    let res = await doFetch();
    for (let i = 0; i < 3 && (res.status === 503 || res.status === 429); i++) {
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
      res = await doFetch();
    }

    if (!res.ok) {
      const err = await res.text();
      return `AI error (${res.status}): ${err.slice(0, 200)}`;
    }
    const data: any = await res.json();
    return data.choices?.[0]?.message?.content ?? 'Empty response vachindi.';
  } catch (e: any) {
    return `Network error (${provider}): ${e?.cause?.code ?? e?.cause?.message ?? e?.message ?? e}`;
  }
}

export async function transcribeAudio(audio: Buffer, mime: string): Promise<string> {
  const key = readKey('groq');
  if (!key) return 'Groq key ledu. Settings lo Groq key save chey.';

  const boundary = '----circlebubble' + Date.now();
  const ext = mime.includes('ogg') ? 'ogg' : mime.includes('mp4') ? 'mp4' : 'webm';
  const head = Buffer.from(
    '--' + boundary + '\r\n' +
    'Content-Disposition: form-data; name="model"\r\n\r\n' +
    'whisper-large-v3\r\n' +
    '--' + boundary + '\r\n' +
    'Content-Disposition: form-data; name="response_format"\r\n\r\n' +
    'verbose_json\r\n' +
    '--' + boundary + '\r\n' +
    'Content-Disposition: form-data; name="file"; filename="audio.' + ext + '"\r\n' +
    'Content-Type: ' + mime + '\r\n\r\n'
  );
  const tail = Buffer.from('\r\n--' + boundary + '--\r\n');
  const body = Buffer.concat([head, audio, tail]);

  try {
    const res = await net.fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'multipart/form-data; boundary=' + boundary,
      },
      body: body as any,
    });
    const data: any = await res.json();
    if (!res.ok) {
      console.log('[stt] error', res.status, JSON.stringify(data).slice(0, 300));
      return '';
    }
    console.log('[stt] lang:', data.language, '| text:', data.text);
    return (data.text || '').trim();
  } catch (err) {
    console.log('[stt] failed:', err);
    return '';
  }
}
