import { execFile } from 'child_process';

const APP_SCRIPT =
  'tell application "System Events" to get name of first application process whose frontmost is true';
const CHROME_SCRIPT =
  'tell application "Google Chrome" to return (mode of front window) & "|" & (URL of active tab of front window)';

const MUTED_APPS = [
  'WhatsApp',
  'Messages',
  'Signal',
  'Telegram',
  '1Password',
  'Bitwarden',
  'Keychain Access',
  'Passwords',
  'Mail',
];

const MUTED_HOSTS = [
  'mail.google.com',
  'outlook.live.com',
  'outlook.office.com',
  'web.whatsapp.com',
  'web.telegram.org',
  'accounts.google.com',
  'claude.ai',
  'chatgpt.com',
  'gemini.google.com',
  'chat.openai.com',
  'paypal.com',
  'bank',
  '1password.com',
  'bitwarden.com',
  'lastpass.com',
];

let timer: ReturnType<typeof setInterval> | null = null;
let busy = false;
let lastSig = '';
let currentApp = '';
let muted = false;

export function isMutedApp(appName: string): boolean {
  const n = appName.toLowerCase();
  return MUTED_APPS.some((m) => n.includes(m.toLowerCase()));
}

function isMutedHost(host: string): boolean {
  const h = host.toLowerCase();
  return MUTED_HOSTS.some((m) => h.includes(m));
}

export function isMuted(): boolean {
  return muted;
}

export function getCurrentApp(): string {
  return currentApp;
}

function report(app: string, detail: string, isMute: boolean, onChange?: (a: string) => void) {
  currentApp = app;
  muted = isMute;
  const sig = app + '|' + detail + '|' + isMute;
  if (sig !== lastSig) {
    lastSig = sig;
    console.log('[watch]', app, detail, isMute ? '(MUTED)' : '');
    onChange?.(app);
  }
}

export function startWatcher(onChange?: (appName: string) => void) {
  if (timer) return;
  timer = setInterval(() => {
    if (busy) return;
    busy = true;
    execFile('osascript', ['-e', APP_SCRIPT], { timeout: 3000 }, (err, stdout) => {
      if (err) {
        busy = false;
        return;
      }
      const app = String(stdout).trim();
      if (!app) {
        busy = false;
        return;
      }
      if (isMutedApp(app)) {
        report(app, '', true, onChange);
        busy = false;
        return;
      }
      if (app !== 'Google Chrome') {
        report(app, '', false, onChange);
        busy = false;
        return;
      }
      execFile('osascript', ['-e', CHROME_SCRIPT], { timeout: 3000 }, (err2, out2) => {
        busy = false;
        if (err2) {
          report(app, 'url unknown', true, onChange);
          return;
        }
        const [mode, url] = String(out2).trim().split('|');
        if (mode === 'incognito') {
          report(app, 'incognito', true, onChange);
          return;
        }
        let host = '';
        try {
          host = new URL(url).hostname;
        } catch {
          report(app, 'url unknown', true, onChange);
          return;
        }
        report(app, host, isMutedHost(host), onChange);
      });
    });
  }, 2000);
}

export function stopWatcher() {
  if (timer) clearInterval(timer);
  timer = null;
}
