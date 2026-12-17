import React, { useState, useEffect } from 'react';
import { ChatPanel } from './ChatPanel';
import { AISettings } from './AISettings';
import { BubbleOrb } from './BubbleOrb';

export function PanelApp() {
  const isElectron = Boolean(window.electronAPI);

  const [showChat, setShowChat] = useState(isElectron);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    const unsub = window.electronAPI?.onOpenSettings?.(() => setShowSettings(true));
    return () => unsub?.();
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      {!showChat && (
        <div
          style={{
            position: 'fixed',
            right: 28,
            bottom: 28,
            width: 90,
            height: 90,
            zIndex: 9999,
          }}
        >
          <BubbleOrb onClick={() => setShowChat(true)} />
        </div>
      )}

      {showChat && (
        <ChatPanel
          onClose={() => {
            if (isElectron) {
              window.electronAPI?.hidePanel?.();
            } else {
              setShowChat(false);
            }
          }}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {showSettings && (
        <AISettings onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}
