import React, { useEffect } from 'react';
import { BubbleOrb } from './BubbleOrb';
import { useBubbleStore } from '../stores/bubbleStore';
import { useConfigStore } from '../stores/configStore';
import { useVoiceChat } from '../lib/voice';

export function BubbleApp() {
  const { bubbleState, setBubbleState } = useBubbleStore();
  const { config, initialize } = useConfigStore();
  const { toggle } = useVoiceChat();

  useEffect(() => {
    initialize();
    const unsub = window.electronAPI?.onBubbleStateChanged?.((s: any) => setBubbleState(s));
    return () => unsub?.();
  }, [initialize, setBubbleState]);

  return (
    <BubbleOrb
      state={bubbleState}
      reducedMotion={config?.reducedMotion}
      onClick={toggle}
    />
  );
}
