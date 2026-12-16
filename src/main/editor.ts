import { execFile } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

const TITLE_SCRIPT =
  'tell application "System Events" to tell process "Code" to get name of front window';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', 'venv', '.venv', '__pycache__']);

export type EditorFile =
  | { kind: 'file'; path: string; name: string; project: string }
  | { kind: 'sensitive'; name: string }
  | { kind: 'unknown'; reason: string };

export function isSensitiveName(name: string): boolean {
  const n = name.toLowerCase();
  if (n.startsWith('.env')) return true;
  if (/\.(pem|key|p12|pfx|keystore|jks|kdbx)$/.test(n)) return true;
  if (/^(id_rsa|id_ed25519|id_ecdsa|credentials|secrets?|\.npmrc|\.netrc)/.test(n)) return true;
  return false;
}

function getTitle(): Promise<string | null> {
  return new Promise((resolve) => {
    execFile('osascript', ['-e', TITLE_SCRIPT], { timeout: 3000 }, (err, stdout) => {
      if (err) return resolve(null);
      resolve(String(stdout).trim() || null);
    });
  });
}

function findProjectDir(project: string): string | null {
  const home = os.homedir();
  const roots = ['Documents', 'Desktop', 'Projects', 'dev', 'code', 'Developer', 'src', ''];
  for (const r of roots) {
    const p = path.join(home, r, project);
    try {
      if (fs.statSync(p).isDirectory()) return p;
    } catch {}
  }
  return null;
}

function findFile(root: string, fileName: string): string[] {
  const found: string[] = [];
  const queue: { dir: string; depth: number }[] = [{ dir: root, depth: 0 }];
  let visited = 0;
  while (queue.length && visited < 5000) {
    const { dir, depth } = queue.shift()!;
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      visited++;
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name) && depth < 6) queue.push({ dir: path.join(dir, e.name), depth: depth + 1 });
      } else if (e.name === fileName) {
        found.push(path.join(dir, e.name));
      }
    }
  }
  return found;
}

export async function getActiveEditorFile(): Promise<EditorFile> {
  const title = await getTitle();
  if (!title) return { kind: 'unknown', reason: 'no window title' };
  const raw = title.replace(/^[\u25CF\u2022]\s*/, '');
  const parts = raw.split(' \u2014 ');
  const name = (parts[0] || '').trim();
  const project = (parts[1] || '').trim();
  if (!name.includes('.')) return { kind: 'unknown', reason: 'not a file window' };
  if (isSensitiveName(name)) return { kind: 'sensitive', name };
  if (!project) return { kind: 'unknown', reason: 'no project in title' };
  const dir = findProjectDir(project);
  if (!dir) return { kind: 'unknown', reason: 'project folder not found' };
  const matches = findFile(dir, name);
  if (matches.length === 0) return { kind: 'unknown', reason: 'file not found' };
  if (matches.length > 1) return { kind: 'unknown', reason: 'same file name in ' + matches.length + ' places' };
  if (isSensitiveName(path.basename(matches[0])) || matches[0].includes(path.sep + '.ssh' + path.sep)) {
    return { kind: 'sensitive', name };
  }
  return { kind: 'file', path: matches[0], name, project };
}
