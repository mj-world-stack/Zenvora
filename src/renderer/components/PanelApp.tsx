import React, { useState, useEffect } from 'react';
import { ChatPanel } from './ChatPanel';
import { AISettings } from './AISettings';

export function PanelApp() {
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const unsub = window.electronAPI?.onOpenSettings?.(() => setShowSettings(true));
    return () => unsub?.();
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <ChatPanel
        onClose={() => window.electronAPI?.hidePanel?.()}
        onOpenSettings={() => setShowSettings(true)}
      />
      {showSettings && <AISettings onClose={() => setShowSettings(false)} />}
    </div>
  );
}
