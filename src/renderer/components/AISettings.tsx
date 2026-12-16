import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const PROVIDERS = [
  { id: 'groq', label: 'Groq' },
  { id: 'gemini', label: 'Gemini (vision)' },
  { id: 'openrouter', label: 'OpenRouter' },
  { id: 'openai', label: 'OpenAI' },
  { id: 'ollama', label: 'Ollama (local, no key)' },
];

export function AISettings({ onClose }: { onClose: () => void }) {
  const [provider, setProvider] = useState('groq');
  const [models, setModels] = useState<Record<string, string>>({});
  const [hasKey, setHasKey] = useState<Record<string, boolean>>({});
  const [apiKey, setApiKey] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    window.electronAPI?.aiGetConfig().then((c) => {
      setProvider(c.provider);
      setModels(c.models);
      setHasKey(c.hasKey);
    });
  }, []);

  const save = async () => {
    const res = await window.electronAPI.aiSetConfig({
      provider,
      model: models[provider],
      ...(apiKey ? { apiKey } : {}),
    });
    if (res.ok) {
      setHasKey(res.config.hasKey);
      setApiKey('');
      setStatus('Saved');
    } else {
      setStatus('Error: ' + res.error);
    }
  };

  const field: React.CSSProperties = {
    width: '100%', padding: '9px 12px', borderRadius: 10, border: '1px solid #e7e7e7',
    background: '#f7f7f7', font: 'inherit', color: '#1f1f1f', outline: 'none', boxSizing: 'border-box',
  };
  const label: React.CSSProperties = { fontSize: 12, color: '#8a8a8a', margin: '14px 0 6px' };

  return (
    <div style={{
      position: 'absolute', inset: 0, background: '#fff', color: '#1f1f1f', borderRadius: 16,
      padding: 20, overflowY: 'auto', fontFamily: '-apple-system, Inter, sans-serif', fontSize: 14,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 16 }}>AI Settings</strong>
        <button onClick={onClose} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
          <X size={18} />
        </button>
      </div>

      <div style={label}>Provider</div>
      <select style={field} value={provider} onChange={(e) => setProvider(e.target.value)}>
        {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
      </select>

      <div style={label}>Model</div>
      <input style={field} value={models[provider] ?? ''}
        onChange={(e) => setModels({ ...models, [provider]: e.target.value })} />

      {provider !== 'ollama' && (
        <>
          <div style={label}>API key {hasKey[provider] ? '(saved, new key pettithe replace avutundi)' : ''}</div>
          <input style={field} type="password" value={apiKey} placeholder={hasKey[provider] ? '••••••••' : 'Paste key'}
            onChange={(e) => setApiKey(e.target.value)} />
        </>
      )}

      <button onClick={save} style={{
        marginTop: 20, width: '100%', padding: 10, borderRadius: 10, border: 'none',
        background: '#1f1f1f', color: '#fff', cursor: 'pointer', font: 'inherit',
      }}>Save</button>
      {status && <div style={{ marginTop: 10, fontSize: 13, color: '#8a8a8a' }}>{status}</div>}
    </div>
  );
}
