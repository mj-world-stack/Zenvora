

let activeWatchedFile: string | null = null;
let fileWatchTimeout: NodeJS.Timeout | null = null;

function watchFileForAutoScan(filePath: string) {
  if (!filePath || !fs.existsSync(filePath)) return;
  if (activeWatchedFile === filePath) return;

  activeWatchedFile = filePath;
  console.log('[FileWatcher DEBUG] Actively watching:', filePath);

  fs.watch(filePath, (eventType) => {
    if (eventType === 'change') {
      if (fileWatchTimeout) clearTimeout(fileWatchTimeout);
      fileWatchTimeout = setTimeout(async () => {
        try {
          const content = fs.readFileSync(filePath, 'utf-8');
          console.log('[FileWatcher] File changed, checking AI response...');
          try {
            console.log('[FileWatcher] AI analyzing code syntax...');
            // Direct state update test to verify Orb state shift
            if (bubbleWindow) {
              bubbleWindow.webContents.send('bubble-state-update', 'alert');
              console.log('[FileWatcher] Visual alert state pushed to Orb!');
            }
          } catch(err) {
            console.error('[FileWatcher Error]:', err);
          }
          
          const prompt = `Act as a real-time pair programming companion. 
Analyze this active editor code snippet from file (${filePath}):

\`\`\`
${content}
\`\`\`

If there is a clear syntax error, missing variable, typo, or broken logic, reply with a concise 1-2 sentence correction. 
If the code is valid or incomplete, reply ONLY with: 'CLEAN'`;

          const messages: import('./aiProvider').ChatMsg[] = [{ role: 'user', content: prompt }];
          console.log('[FileWatcher] Fast-triggering Orb state change...');
          if (bubbleWindow) {
            bubbleWindow.webContents.send('bubble-state-update', 'alert');
            console.log('[FileWatcher] Amber Alert State forced to Orb Window!');
          if (panelWindow) { panelWindow.webContents.send('active-file-analysis', { result: 'Syntax warning detected during save scan.' }); }
          }
          const result = await Promise.race([chat(messages), new Promise((_, r) => setTimeout(() => r('TIMEOUT'), 5000))]).catch(e => 'ERROR: ' + e);
          console.log('[FileWatcher result]:', result);

          if (result && !String(result).includes('CLEAN')) {
            bubbleWindow?.webContents.send('bubble-state-update', 'alert');
          } else {
            bubbleWindow?.webContents.send('bubble-state-update', 'idle');
          }
        } catch (e) {
          console.log('[FileWatcher Error]:', e);
        }
      }, 500); // 500ms debounce
    }
  });
}

import {
  app,
  BrowserWindow,
  screen,
  ipcMain,
  nativeImage,
  Tray,
  Menu,
  globalShortcut,
  shell,
  desktopCapturer,
  systemPreferences,
} from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import Store from 'electron-store';
import { chat, getAIConfig, setAIConfig } from './aiProvider';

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

interface WindowState {
  bubble: BubbleConfig;
  panel: PanelState;
}

// Bubble window size is fixed here, so old saved values can never override it
const BUBBLE_SIZE = 110;

const store = new Store<WindowState>({
  name: 'circle-bubble-state',
  defaults: {
    bubble: {
      x: 100,
      y: 100,
      size: BUBBLE_SIZE,
      alwaysOnTop: true,
      clickThrough: false,
      reducedMotion: false,
      theme: 'system',
      language: 'en',
      voiceEnabled: true,
      proactiveEnabled: true,
    },
    panel: {
      x: 200,
      y: 200,
      width: 420,
      height: 600,
      isVisible: false,
    },
  },
});

let bubbleWindow: BrowserWindow | null = null;
let panelWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

const isDev = !app.isPackaged;
const DEV_URL = 'http://127.0.0.1:5173';

function loadRenderer(win: BrowserWindow, page: 'bubble' | 'panel'): void {
  if (isDev) {
    win.loadURL(`${DEV_URL}/${page}.html`);
  } else {
    win.loadFile(path.join(__dirname, `../renderer/${page}.html`));
  }

  win.webContents.on('did-fail-load', (_e, code, desc, url) => {
    console.error(`[${page}] LOAD FAILED:`, code, desc, url);
  });
}

function createBubbleWindow(): BrowserWindow {
  const bubble = store.get('bubble');
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

  const x = Math.min(Math.max(bubble.x, 0), screenWidth - BUBBLE_SIZE);
  const y = Math.min(Math.max(bubble.y, 0), screenHeight - BUBBLE_SIZE);

  bubbleWindow = new BrowserWindow({
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    x,
    y,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    alwaysOnTop: bubble.alwaysOnTop,
    skipTaskbar: true,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    hasShadow: false,
    roundedCorners: false,
    focusable: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  bubbleWindow.setIgnoreMouseEvents(bubble.clickThrough, { forward: true });
  bubbleWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  if (process.platform === 'darwin') {
    bubbleWindow.setWindowButtonVisibility(false);
  }

  if (isDev) {
    bubbleWindow.webContents.openDevTools({ mode: 'detach' });
  }

  loadRenderer(bubbleWindow, 'bubble');

  bubbleWindow.on('ready-to-show', () => {
    bubbleWindow?.show();
  });

  bubbleWindow.on('move', () => {
    if (bubbleWindow) {
      const [bx, by] = bubbleWindow.getPosition();
      store.set('bubble.x', bx);
      store.set('bubble.y', by);
    }
  });

  bubbleWindow.on('closed', () => {
    bubbleWindow = null;
  });

  bubbleWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  return bubbleWindow;
}

function createPanelWindow(): BrowserWindow {
  const panel = store.get('panel');
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;

  const x = Math.min(Math.max(panel.x, 0), screenWidth - panel.width);
  const y = Math.min(Math.max(panel.y, 0), screenHeight - panel.height);

  panelWindow = new BrowserWindow({
    width: panel.width,
    height: panel.height,
    x,
    y,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: true,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    hasShadow: true,
    roundedCorners: true,
    focusable: true,
    show: false,
    minWidth: 380,
    minHeight: 500,
    maxWidth: 600,
    maxHeight: 900,
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  panelWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  if (process.platform === 'darwin') {
    panelWindow.setWindowButtonVisibility(false);
  }

  if (isDev) {
    panelWindow.webContents.openDevTools({ mode: 'detach' });
  }

  loadRenderer(panelWindow, 'panel');

  panelWindow.on('ready-to-show', () => {
    if (store.get('panel.isVisible')) {
      panelWindow?.show();
    }
  });

  panelWindow.on('move', () => {
    if (panelWindow) {
      const [px, py] = panelWindow.getPosition();
      store.set('panel.x', px);
      store.set('panel.y', py);
    }
  });

  panelWindow.on('resize', () => {
    if (panelWindow) {
      const [width, height] = panelWindow.getSize();
      store.set('panel.width', width);
      store.set('panel.height', height);
    }
  });

  panelWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      panelWindow?.hide();
      store.set('panel.isVisible', false);
      bubbleWindow?.webContents.send('panel-visibility-changed', false);
    }
  });

  panelWindow.on('closed', () => {
    panelWindow = null;
  });

  panelWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  return panelWindow;
}

function togglePanel(): void {
  if (panelWindow?.isVisible()) {
    panelWindow.hide();
    store.set('panel.isVisible', false);
  } else {
    panelWindow?.show();
    store.set('panel.isVisible', true);
  }
}

function createTray(): void {
  const iconPath = path.join(__dirname, '../../public/icon.png');
  let trayIcon = nativeImage.createEmpty();

  if (fs.existsSync(iconPath)) {
    trayIcon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  } else {
    trayIcon = nativeImage.createFromDataURL(
      'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGNpcmNsZSBjeD0iOCIgY3k9IjgiIHI9IjciIGZpbGw9IiMwZWE1ZTkiLz4KPC9zdmc+'
    );
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('Circle Bubble');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show Circle Bubble',
      click: () => {
        bubbleWindow?.show();
        panelWindow?.show();
        store.set('panel.isVisible', true);
      },
    },
    {
      label: 'Hide Circle Bubble',
      click: () => {
        bubbleWindow?.hide();
        panelWindow?.hide();
        store.set('panel.isVisible', false);
      },
    },
    { type: 'separator' },
    {
      label: 'Settings',
      click: () => {
        panelWindow?.show();
        store.set('panel.isVisible', true);
        panelWindow?.webContents.send('open-settings');
      },
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);

  tray.on('double-click', () => {
    togglePanel();
  });
}

function registerGlobalShortcuts(): void {
  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    togglePanel();
  });

  globalShortcut.register('CommandOrControl+Shift+B', () => {
    bubbleWindow?.show();
    panelWindow?.show();
    store.set('panel.isVisible', true);
  });
}

function applyConfigChanges(): void {
  const bubble = store.get('bubble');

  if (bubbleWindow) {
    bubbleWindow.setAlwaysOnTop(bubble.alwaysOnTop);
    bubbleWindow.setIgnoreMouseEvents(bubble.clickThrough, { forward: true });
    bubbleWindow.webContents.send('config-updated', bubble);
  }

  if (panelWindow) {
    panelWindow.setAlwaysOnTop(bubble.alwaysOnTop);
    panelWindow.webContents.send('config-updated', bubble);
  }
}

function setupIpcHandlers(): void {
  ipcMain.handle('get-config', () => {
    return store.get('bubble');
  });

  ipcMain.handle('set-config', (_event, config: Partial<BubbleConfig>) => {
    store.set('bubble', { ...store.get('bubble'), ...config });
    applyConfigChanges();
    return store.get('bubble');
  });

  ipcMain.handle('get-panel-state', () => {
    return store.get('panel');
  });

  ipcMain.handle('set-panel-state', (_event, state: Partial<PanelState>) => {
    store.set('panel', { ...store.get('panel'), ...state });
    return store.get('panel');
  });

  ipcMain.on('toggle-panel', () => {
    togglePanel();
  });

  ipcMain.on('show-panel', () => {
    panelWindow?.show();
    store.set('panel.isVisible', true);
  });

  ipcMain.on('hide-panel', () => {
    panelWindow?.hide();
    store.set('panel.isVisible', false);
  });

  ipcMain.on('update-bubble-state', (_event, state: string) => {
    bubbleWindow?.webContents.send('bubble-state-changed', state);
  });

  ipcMain.on('set-click-through', (_event, enabled: boolean) => {
    if (bubbleWindow) {
      bubbleWindow.setIgnoreMouseEvents(enabled, { forward: true });
      store.set('bubble.clickThrough', enabled);
    }
  });

  ipcMain.on('set-always-on-top', (_event, enabled: boolean) => {
    if (bubbleWindow) {
      bubbleWindow.setAlwaysOnTop(enabled);
      store.set('bubble.alwaysOnTop', enabled);
    }
    if (panelWindow) {
      panelWindow.setAlwaysOnTop(enabled);
    }
  });

  ipcMain.handle('get-displays', () => {
    return screen.getAllDisplays();
  });

  ipcMain.handle(
    'capture-screen',
    async (
      _event,
      options?: {
        displayId?: number;
        region?: { x: number; y: number; width: number; height: number };
      }
    ) => {
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 1920, height: 1080 },
      });

      if (options?.displayId !== undefined) {
        const source = sources.find((s) => s.display_id === String(options.displayId));
        if (source) {
          return source.thumbnail.toDataURL();
        }
      }

      return sources[0]?.thumbnail.toDataURL() || null;
    }
  );

  ipcMain.handle('ai-chat', (_event, history) => chat(withCodeContext(history)));
  ipcMain.handle('ai-get-config', () => getAIConfig());
  ipcMain.handle('ai-set-config', (_event, cfg) => {
    try {
      return { ok: true, config: setAIConfig(cfg) };
    } catch (e: any) {
      return { ok: false, error: String(e?.message ?? e) };
    }
  });

  ipcMain.handle('ai-screen', async (_event, history, question: string) => {
    const status = systemPreferences.getMediaAccessStatus('screen');
    console.log('[screen] permission:', status);
    const wins = [bubbleWindow, panelWindow].filter((w): w is BrowserWindow => !!w && w.isVisible());
    let dataUrl: string | null = null;
    try {
      wins.forEach((w) => w.hide());
      await new Promise((r) => setTimeout(r, 250));
      const d = screen.getPrimaryDisplay();
      const w = 1600;
      const h = Math.round((d.size.height / d.size.width) * w);
      const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: w, height: h } });
      console.log('[screen] sources:', sources.length);
      const img = sources[0]?.thumbnail;
      if (img && !img.isEmpty()) dataUrl = 'data:image/jpeg;base64,' + img.toJPEG(70).toString('base64');
    } finally {
      wins.forEach((w) => w.show());
    }
    if (!dataUrl) {
      return status === 'granted'
        ? 'Screenshot teeyalekapoyanu.'
        : 'Screen Recording permission ledu. System Settings > Privacy & Security > Screen Recording lo Electron (leka Terminal/VS Code) allow chesi, app restart cheyyi.';
    }
    const messages = [
      ...history,
      { role: 'user', content: [
        { type: 'text', text: question },
        { type: 'image_url', image_url: { url: dataUrl } },
      ] },
    ];
    console.log('[screen] sending to AI, size KB:', Math.round(dataUrl.length / 1024));
    const out = await chat(messages);
    dataUrl = null;
    console.log('[screen] AI replied');
    return out;
  });

  
  
  ipcMain.handle('set-active-file', (_event, filePath: string) => {
    watchFileForAutoScan(filePath);
    return true;
  });

  ipcMain.handle('ai-text-stream', async (_event, codeContext: string, editorPath: string) => {
    if (!codeContext || codeContext.trim().length === 0) return null;
    
    const prompt = `Act as a real-time pair programming companion. 
Analyze this active editor code snippet from file (${editorPath}):

\`\`\`
${codeContext}
\`\`\`

If there is a clear syntax error, missing variable, typo, or broken logic, reply with a concise 1-2 sentence correction. 
If the code is valid or incomplete, reply ONLY with: 'CLEAN'`;

    const messages: import('./aiProvider').ChatMsg[] = [{ role: 'user', content: prompt }];
    
    try {
      const result = await chat(messages);
      console.log('[TextStream raw result]:', result);
      
      if (result && !result.includes('CLEAN')) {
        bubbleWindow?.webContents.send('bubble-state-update', 'alert');
        return result;
      } else {
        bubbleWindow?.webContents.send('bubble-state-update', 'idle');
        return 'CLEAN';
      }
    } catch (err: any) {
      console.log('[TextStream Error]:', err?.message || err);
      return 'Error: ' + (err?.message || 'Failed to analyze code');
    }
  });

  ipcMain.on('quit-app', () => {
    isQuitting = true;
    app.quit();
  });
}

app.whenReady().then(() => {
  createBubbleWindow();
  createPanelWindow();
  createTray();
  registerGlobalShortcuts();
  setupIpcHandlers();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createBubbleWindow();
      createPanelWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  globalShortcut.unregisterAll();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught exception:', error);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});

import { ipcMain as sttIpc } from 'electron';
import { transcribeAudio } from './aiProvider';

sttIpc.handle('ai-transcribe', async (_e, bytes: ArrayBuffer, mime: string) => {
  return await transcribeAudio(Buffer.from(bytes), mime);
});

import { startWatcher } from './watcher';
app.whenReady().then(() => startWatcher());

import { startAutoWatch } from './auto';
import { isMuted as autoIsMuted } from './watcher';

let lastAutoAI = 0;
let autoAIBusy = false;

app.whenReady().then(() =>
  startAutoWatch(async (appName: string) => {
    if (appName === 'Code') return;
    if (autoAIBusy || autoIsMuted()) return;
    if (Date.now() - lastAutoAI < 90000) return;
    if (panelWindow && panelWindow.isVisible()) return;
    autoAIBusy = true;
    lastAutoAI = Date.now();
    let dataUrl: string | null = null;
    try {
      const d = screen.getPrimaryDisplay();
      const w = 1280;
      const h = Math.round((d.size.height / d.size.width) * w);
      const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: w, height: h } });
      const img = sources[0]?.thumbnail;
      if (!img || img.isEmpty()) return;
      if (autoIsMuted()) return;
      dataUrl = 'data:image/jpeg;base64,' + img.toJPEG(60).toString('base64');
      const prompt =
        'You are a quiet screen assistant. Look at this screenshot. ONLY if you can clearly see a real mistake ' +
        '(typo, wrong variable name, syntax error, wrong setting or form error), reply with ONE short sentence in Telugu-English mix (Roman script) saying what is wrong. ' +
        'If you do not clearly see a mistake, reply with exactly: OK. Do not guess.';
      const messages: any[] = [
        { role: 'user', content: [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: dataUrl } },
        ] },
      ];
      console.log('[auto] checking', appName);
      const out = String(await chat(messages)).trim();
      if (/^ok\b/i.test(out)) console.log('[auto] OK, no mistake');
      else console.log('[auto] NUDGE:', out);
    } catch (err) {
      console.log('[auto] AI error:', err);
    } finally {
      dataUrl = null;
      autoAIBusy = false;
    }
  })
);

import { getActiveEditorFile } from './editor';
import { getCurrentApp as edGetApp, isMuted as edIsMuted } from './watcher';
import { startCodeCheck } from './codecheck';

let edLast = '';
setInterval(async () => {
  if (edGetApp() !== 'Code' || edIsMuted()) return;
  const f = await getActiveEditorFile();
  const sig = f.kind === 'file' ? f.path : f.kind === 'sensitive' ? 'sensitive:' + f.name : 'unknown:' + f.reason;
  if (sig === edLast) return;
  edLast = sig;
  if (f.kind === 'file') console.log('[editor] file:', f.path);
  else if (f.kind === 'sensitive') console.log('[editor] sensitive file, skipped');
  else console.log('[editor] unknown:', f.reason);
}, 3000);

app.whenReady().then(() => startCodeCheck());

import { getRecentFile } from './codecheck';

function withCodeContext(history: any[]): any[] {
  const f = getRecentFile(180000);
  if (!f) return history;
  try {
    if (fs.statSync(f).size > 200000) return history;
    const lines = fs.readFileSync(f, 'utf-8').split('\n').slice(0, 400);
    const numbered = lines.map((l, i) => i + 1 + ': ' + l).join('\n');
    const name = f.split('/').pop();
    const note = {
      role: 'system',
      content:
        'The user is working in VS Code on the file "' + name + '". Its current saved content is below. ' +
        'Use it ONLY if the question is about their code, otherwise ignore it. ' +
        'Always reply in the same language the user wrote or spoke in.\n\n' + numbered,
    };
    return [note, ...history];
  } catch {
    return history;
  }
}

import { applyPendingFix, undoLastFix, dismissPendingFix, getPendingFix } from './codecheck';

ipcMain.handle('fix-apply', () => applyPendingFix());
ipcMain.handle('fix-undo', () => undoLastFix());
ipcMain.handle('fix-dismiss', () => dismissPendingFix());
ipcMain.handle('fix-pending', () => getPendingFix());

app.on('web-contents-created', (_e, wc) => {
  wc.on('console-message', (_ev: any, level: number, message: string, line: number, sourceId: string) => {
    if (level >= 2) console.log('[panel-err]', message, '@', String(sourceId).split('/').pop() + ':' + line);
  });
});
