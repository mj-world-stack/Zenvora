import * as fs from 'fs';
import * as path from 'path';
import { getActiveEditorFile, isSensitiveName } from './editor';
import { getCurrentApp, isMuted } from './watcher';
import { BrowserWindow, app } from 'electron';
import { chat } from './aiProvider';

function setOrb(state: string) {
  for (const w of BrowserWindow.getAllWindows()) {
    if (w.webContents.getURL().includes('bubble.html')) w.webContents.send('bubble-state-changed', state);
  }
}


let watched: string | null = null;
let prev: string | null = null;
let debounce: ReturnType<typeof setTimeout> | null = null;
let lastCheck = 0;
let checking = false;

function setWatched(p: string | null) {
  if (watched === p) return;
  if (watched) fs.unwatchFile(watched);
  watched = p;
  prev = null;
  if (!p) return;
  try {
    if (fs.statSync(p).size > 200000) return;
    prev = fs.readFileSync(p, 'utf-8');
  } catch {}
  fs.watchFile(p, { interval: 1000 }, () => {
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => run(p), 2500);
  });
}

async function run(p: string) {
  if (checking || getCurrentApp() !== 'Code' || isMuted()) return;
  let cur: string;
  try {
    cur = fs.readFileSync(p, 'utf-8');
  } catch {
    return;
  }
  if (prev === null || cur === prev) {
    prev = cur;
    return;
  }
  const a = prev.split('\n');
  const b = cur.split('\n');
  prev = cur;

  let first = 0;
  while (first < a.length && first < b.length && a[first] === b[first]) first++;
  let k = 0;
  while (k < a.length - first && k < b.length - first && a[a.length - 1 - k] === b[b.length - 1 - k]) k++;
  const endB = b.length - 1 - k;
  if (endB < first || endB - first > 80) return;

  if (Date.now() - lastCheck < 30000) return;
  lastCheck = Date.now();
  checking = true;
  try {
    const start = Math.max(0, first - 12);
    const end = Math.min(b.length - 1, endB + 12);
    const whole = start === 0 && end === b.length - 1;
    let snippet = '';
    for (let i = start; i <= end; i++) snippet += i + 1 + ': ' + b[i] + '\n';

    const prompt =
      'You review code that the user just edited. File: ' + path.basename(p) + '. ' +
      'Below are numbered lines. The recently changed lines are ' + (first + 1) + ' to ' + (endB + 1) + '. ' +
      'Find a clear, definite mistake ONLY in the changed lines: typo in an identifier or keyword, syntax error, unbalanced bracket or quote, wrong variable name. ' +
      'Do not comment on style or incomplete code. ' +
      (whole
        ? 'This snippet is the ENTIRE file, so a variable or function that is used but never defined or imported here IS a definite mistake. '
        : 'Do not flag names that may be defined elsewhere in the file. ') +
      'Reply with ONLY this JSON: {"line": <number>, "problem": "<one short sentence in Telugu-English mix, Roman script>", "fix": "<the full corrected line>"} ' +
      'or exactly CLEAN if you are not sure.\n\n' + snippet;

    console.log('[code] checking lines', first + 1, '-', endB + 1, 'of', path.basename(p));
    const out = String(await chat([{ role: 'user', content: prompt }])).trim();
    const m = out.match(/\{[\s\S]*\}/);
    if (!m) {
      console.log('[code] CLEAN');
      return;
    }
    const j = JSON.parse(m[0]);
    const line = Number(j.line);
    const original = b[line - 1];
    if (!Number.isInteger(line) || line < first + 1 || line > endB + 1 || original === undefined) {
      console.log('[code] ignored (line outside changed region)');
      return;
    }
    const fix = String(j.fix ?? '');
    if (!fix || fix.trim() === original.trim() || fix.length > 400) {
      console.log('[code] ignored (no real fix)');
      return;
    }
    setOrb('alert');
    setTimeout(() => setOrb('idle'), 12000);
    pending = { path: p, file: path.basename(p), line, problem: String(j.problem ?? ''), original, fix };
    sendToPanel('code-nudge', pending);
    nudgeHook?.();
    console.log('[code] NUDGE:', JSON.stringify({ file: path.basename(p), line, problem: j.problem, original, fix }));
  } catch (err) {
    console.log('[code] error:', err);
  } finally {
    checking = false;
  }
}

export function startCodeCheck() {
  setInterval(async () => {
    if (getCurrentApp() !== 'Code' || isMuted()) return;
    const f = await getActiveEditorFile();
    if (f.kind === 'file') {
      lastFile = { path: f.path, at: Date.now() };
      setWatched(f.path);
    } else if (f.kind === 'sensitive') {
      lastFile = null;
      setWatched(null);
    }
  }, 3000);
}

let lastFile: { path: string; at: number } | null = null;

export function getRecentFile(maxAgeMs: number): string | null {
  if (!lastFile || Date.now() - lastFile.at > maxAgeMs) return null;
  return lastFile.path;
}

type Pending = { path: string; file: string; line: number; problem: string; original: string; fix: string };
let pending: Pending | null = null;
let lastApplied: { path: string; line: number; before: string; after: string } | null = null;

function sendToPanel(channel: string, data: unknown) {
  let n = 0;
  for (const w of BrowserWindow.getAllWindows()) {
    if (w.webContents.getURL().includes('panel.html')) {
      w.webContents.send(channel, data);
      n++;
    }
  }
  console.log('[fix] nudge sent to', n, 'panel window(s)');
}

export function getPendingFix(): Pending | null {
  return pending;
}

export function dismissPendingFix(): boolean {
  pending = null;
  setOrb('idle');
  return true;
}

export function applyPendingFix(): { ok: boolean; msg: string } {
  const n = pending;
  if (!n) return { ok: false, msg: 'Fix ledu.' };
  try {
    if (isSensitiveName(path.basename(n.path))) return { ok: false, msg: 'Sensitive file, muttukoledu.' };
    const content = fs.readFileSync(n.path, 'utf-8');
    const lines = content.split('\n');
    const cur = lines[n.line - 1];
    if (cur === undefined || cur.replace(/\r$/, '') !== n.original.replace(/\r$/, '')) {
      pending = null;
      setOrb('idle');
      return { ok: false, msg: 'Aa line marindi, apply cheyyaledu. File save chesava?' };
    }
    const cr = cur.endsWith('\r') ? '\r' : '';
    const indent = (cur.match(/^\s*/) || [''])[0];
    const after = indent + n.fix.trim() + cr;
    const dir = path.join(app.getPath('userData'), 'backups');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, Date.now() + '-' + path.basename(n.path)), content);
    lines[n.line - 1] = after;
    const next = lines.join('\n');
    fs.writeFileSync(n.path, next);
    if (watched === n.path) prev = next;
    lastApplied = { path: n.path, line: n.line, before: cur, after };
    pending = null;
    setOrb('idle');
    console.log('[fix] applied line', n.line, 'of', path.basename(n.path));
    return { ok: true, msg: 'Line ' + n.line + ' fix ayyindi.' };
  } catch (err) {
    console.log('[fix] error:', err);
    return { ok: false, msg: 'Fix apply cheyyaledu: ' + String(err) };
  }
}

export function undoLastFix(): { ok: boolean; msg: string } {
  const a = lastApplied;
  if (!a) return { ok: false, msg: 'Undo cheyyadaniki emi ledu.' };
  try {
    const content = fs.readFileSync(a.path, 'utf-8');
    const lines = content.split('\n');
    if (lines[a.line - 1] !== a.after) return { ok: false, msg: 'Aa line malli marindi, undo cheyyaledu.' };
    lines[a.line - 1] = a.before;
    const next = lines.join('\n');
    fs.writeFileSync(a.path, next);
    if (watched === a.path) prev = next;
    lastApplied = null;
    console.log('[fix] undone line', a.line);
    return { ok: true, msg: 'Undo ayyindi.' };
  } catch (err) {
    console.log('[fix] undo error:', err);
    return { ok: false, msg: 'Undo cheyyaledu: ' + String(err) };
  }
}

let nudgeHook: (() => void) | null = null;

export function setNudgeHook(fn: () => void) {
  nudgeHook = fn;
}
