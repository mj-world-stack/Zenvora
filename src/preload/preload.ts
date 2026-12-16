import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';

interface BubbleConfig {
  x: number;
  y: number;
  size: number;
  alwaysOnTop: boolean;
  clickThrough: boolean;
  reducedMotion: boolean;
  theme: 'light' | 'dark' | 'system';
  language: string;
  voiceEnabled: boolean;
  proactiveEnabled: boolean;
}

interface PanelState {
  x: number;
  y: number;
  width: number;
  height: number;
  isVisible: boolean;
}

interface DisplayInfo {
  id: string;
  bounds: { x: number; y: number; width: number; height: number };
  workArea: { x: number; y: number; width: number; height: number };
  scaleFactor: number;
  rotation: number;
  touchSupport: string;
}

const validChannels = {
  send: [
    'toggle-panel',
    'show-panel',
    'hide-panel',
    'update-bubble-state',
    'set-click-through',
    'set-always-on-top',
    'quit-app',
  ],
  invoke: [
    'get-config',
    'set-config',
    'get-panel-state',
    'set-panel-state',
    'get-displays',
    'capture-screen',
  ],
  receive: [
    'bubble-state-changed',
    'config-updated',
    'panel-visibility-changed',
    'open-settings',
  ],
};

contextBridge.exposeInMainWorld('electronAPI', {
  getConfig: () => ipcRenderer.invoke('get-config'),
  setConfig: (config: Partial<BubbleConfig>) => ipcRenderer.invoke('set-config', config),
  getPanelState: () => ipcRenderer.invoke('get-panel-state'),
  setPanelState: (state: Partial<PanelState>) => ipcRenderer.invoke('set-panel-state', state),
  togglePanel: () => ipcRenderer.send('toggle-panel'),
  showPanel: () => ipcRenderer.send('show-panel'),
  hidePanel: () => ipcRenderer.send('hide-panel'),
  updateBubbleState: (state: string) => ipcRenderer.send('update-bubble-state', state),
  setClickThrough: (enabled: boolean) => ipcRenderer.send('set-click-through', enabled),
  setAlwaysOnTop: (enabled: boolean) => ipcRenderer.send('set-always-on-top', enabled),
  getDisplays: () => ipcRenderer.invoke('get-displays'),
  captureScreen: (options?: { displayId?: number; region?: { x: number; y: number; width: number; height: number } }) =>
    ipcRenderer.invoke('capture-screen', options),
  quitApp: () => ipcRenderer.send('quit-app'),
  aiChat: (history: { role: string; content: string }[]) => ipcRenderer.invoke('ai-chat', history),
  aiScreen: (history: { role: string; content: string }[], question: string) => ipcRenderer.invoke('ai-screen', history, question),
  aiTranscribe: (bytes: ArrayBuffer, mime: string) => ipcRenderer.invoke('ai-transcribe', bytes, mime),
  fixApply: () => ipcRenderer.invoke('fix-apply'),
  fixUndo: () => ipcRenderer.invoke('fix-undo'),
  fixDismiss: () => ipcRenderer.invoke('fix-dismiss'),
  fixPending: () => ipcRenderer.invoke('fix-pending'),
  onCodeNudge: (callback: (n: any) => void) => {
    ipcRenderer.on('code-nudge', (_e, n) => callback(n));
    return () => ipcRenderer.removeAllListeners('code-nudge');
  },
  onBubbleStateUpdate: (callback: (state: string) => void) => ipcRenderer.on('bubble-state-update', (_e, state) => callback(state)),
  onActiveFileChanged: (callback: (path: string) => void) => ipcRenderer.on('active-file-changed', (_e, path) => callback(path)),
  onActiveFileAnalysis: (callback: (data: any) => void) => ipcRenderer.on('active-file-analysis', (_e, data) => callback(data)),
  setActiveFile: (path: string) => ipcRenderer.invoke('set-active-file', path),
  aiTextStream: (code: string, path: string) => ipcRenderer.invoke('ai-text-stream', code, path),
  aiGetConfig: () => ipcRenderer.invoke('ai-get-config'),
  aiSetConfig: (cfg: { provider?: string; model?: string; apiKey?: string }) => ipcRenderer.invoke('ai-set-config', cfg),
  onBubbleStateChanged: (callback: (state: string) => void) => {
    ipcRenderer.on('bubble-state-changed', (_event, state) => callback(state));
    return () => ipcRenderer.removeAllListeners('bubble-state-changed');
  },
  onConfigUpdated: (callback: (config: BubbleConfig) => void) => {
    ipcRenderer.on('config-updated', (_event, config) => callback(config));
    return () => ipcRenderer.removeAllListeners('config-updated');
  },
  onPanelVisibilityChanged: (callback: (visible: boolean) => void) => {
    ipcRenderer.on('panel-visibility-changed', (_event, visible) => callback(visible));
    return () => ipcRenderer.removeAllListeners('panel-visibility-changed');
  },
  onOpenSettings: (callback: () => void) => {
    ipcRenderer.on('open-settings', () => callback());
    return () => ipcRenderer.removeAllListeners('open-settings');
  },
});

contextBridge.exposeInMainWorld('electronStore', {
  get: (key: string) => ipcRenderer.invoke('store-get', key),
  set: (key: string, value: unknown) => ipcRenderer.invoke('store-set', key, value),
  delete: (key: string) => ipcRenderer.invoke('store-delete', key),
});

declare global {
  interface Window {
    electronAPI: {
      getConfig: () => Promise<BubbleConfig>;
      setConfig: (config: Partial<BubbleConfig>) => Promise<BubbleConfig>;
      getPanelState: () => Promise<PanelState>;
      setPanelState: (state: Partial<PanelState>) => Promise<PanelState>;
      togglePanel: () => void;
      showPanel: () => void;
      hidePanel: () => void;
      updateBubbleState: (state: string) => void;
      setClickThrough: (enabled: boolean) => void;
      setAlwaysOnTop: (enabled: boolean) => void;
      getDisplays: () => Promise<DisplayInfo[]>;
      captureScreen: (options?: { displayId?: number; region?: { x: number; y: number; width: number; height: number } }) => Promise<string | null>;
      quitApp: () => void;
      aiChat: (history: { role: string; content: string }[]) => Promise<string>;
      aiScreen: (history: { role: string; content: string }[], question: string) => Promise<string>;
      aiTranscribe: (bytes: ArrayBuffer, mime: string) => Promise<string>;
      onActiveFileChanged: (callback: (path: string) => void) => void;
      setActiveFile: (path: string) => Promise<boolean>;
      aiTextStream: (code: string, path: string) => Promise<string | null>;
      fixApply: () => Promise<{ ok: boolean; msg: string }>;
      fixUndo: () => Promise<{ ok: boolean; msg: string }>;
      fixDismiss: () => Promise<boolean>;
      fixPending: () => Promise<any>;
      onCodeNudge: (callback: (n: any) => void) => () => void;
      aiGetConfig: () => Promise<{ provider: string; models: Record<string, string>; hasKey: Record<string, boolean> }>;
      aiSetConfig: (cfg: { provider?: string; model?: string; apiKey?: string }) => Promise<{ ok: boolean; error?: string; config?: any }>;
      onBubbleStateChanged: (callback: (state: string) => void) => () => void;
      onConfigUpdated: (callback: (config: BubbleConfig) => void) => () => void;
      onPanelVisibilityChanged: (callback: (visible: boolean) => void) => () => void;
      onOpenSettings: (callback: () => void) => () => void;
    };
    electronStore: {
      get: (key: string) => Promise<unknown>;
      set: (key: string, value: unknown) => Promise<void>;
      delete: (key: string) => Promise<void>;
    };
  }
}