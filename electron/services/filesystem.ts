import fs from 'node:fs';
import path from 'node:path';
import chokidar, { type FSWatcher } from 'chokidar';
import type { LocalFileNode } from '../../shared/types.js';

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'dist-server',
  'dist-electron',
  'release',
  '.next',
  '.turbo',
  '__pycache__',
]);

export function readDirectoryTree(
  rootDir: string,
  maxDepth = 5,
  currentDepth = 0,
  baseRoot = rootDir
): LocalFileNode[] {
  if (currentDepth > maxDepth || !fs.existsSync(rootDir)) return [];
  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(rootDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const nodes: LocalFileNode[] = [];
  for (const entry of entries) {
    if (entry.isDirectory() && IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(rootDir, entry.name);
    const relativePath = path.relative(baseRoot, fullPath).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      nodes.push({
        name: entry.name,
        path: fullPath,
        relativePath,
        isDirectory: true,
        children: readDirectoryTree(fullPath, maxDepth, currentDepth + 1, baseRoot),
      });
    } else {
      nodes.push({
        name: entry.name,
        path: fullPath,
        relativePath,
        isDirectory: false,
      });
    }
  }

  nodes.sort((a, b) => {
    if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  return nodes;
}

export function resolveSafeWorkspacePath(rootDir: string, targetPath: string): string {
  const resolved = path.isAbsolute(targetPath)
    ? path.resolve(targetPath)
    : path.resolve(rootDir, targetPath);
  const normalizedRoot = path.resolve(rootDir);
  if (
    resolved !== normalizedRoot &&
    !resolved.startsWith(normalizedRoot + path.sep)
  ) {
    throw new Error('Çalışma alanı dışındaki dosya yollarına erişim engellendi.');
  }
  return resolved;
}

export function readFileText(rootDir: string, relOrAbsPath: string): string {
  const full = resolveSafeWorkspacePath(rootDir, relOrAbsPath);
  return fs.readFileSync(full, 'utf-8');
}

export function readFileBase64(
  rootDir: string,
  relOrAbsPath: string
): { mime: string; base64: string; size: number } {
  const full = resolveSafeWorkspacePath(rootDir, relOrAbsPath);
  const stat = fs.statSync(full);
  if (stat.size > 25 * 1024 * 1024) {
    throw new Error('Dosya boyutu 25 MB önizleme sınırını aşıyor.');
  }
  const ext = path.extname(full).toLowerCase();
  const mime =
    ext === '.pdf'
      ? 'application/pdf'
      : ext === '.png'
        ? 'image/png'
        : ext === '.jpg' || ext === '.jpeg'
          ? 'image/jpeg'
          : 'application/octet-stream';
  return {
    mime,
    base64: fs.readFileSync(full).toString('base64'),
    size: stat.size,
  };
}

export function writeFileText(
  rootDir: string,
  relOrAbsPath: string,
  content: string
): void {
  const full = resolveSafeWorkspacePath(rootDir, relOrAbsPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf-8');
}

export function createFolderOnDisk(rootDir: string, relOrAbsPath: string): void {
  const full = resolveSafeWorkspacePath(rootDir, relOrAbsPath);
  fs.mkdirSync(full, { recursive: true });
}

export function renameOnDisk(
  rootDir: string,
  oldRelOrAbs: string,
  newRelOrAbs: string
): void {
  const from = resolveSafeWorkspacePath(rootDir, oldRelOrAbs);
  const to = resolveSafeWorkspacePath(rootDir, newRelOrAbs);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.renameSync(from, to);
}

export function deleteOnDisk(rootDir: string, relOrAbsPath: string): void {
  const full = resolveSafeWorkspacePath(rootDir, relOrAbsPath);
  if (fs.existsSync(full)) {
    fs.rmSync(full, { recursive: true, force: true });
  }
}

export interface SearchMatch {
  relativePath: string;
  fullPath: string;
  line: number;
  preview: string;
}

export function searchInFolder(
  rootDir: string,
  query: string,
  limit = 100
): SearchMatch[] {
  const q = query.trim().toLowerCase();
  if (!q || !fs.existsSync(rootDir)) return [];
  const matches: SearchMatch[] = [];

  const walk = (dir: string) => {
    if (matches.length >= limit) return;
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (matches.length >= limit) return;
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) walk(path.join(dir, entry.name));
        continue;
      }
      const fullPath = path.join(dir, entry.name);
      try {
        const stat = fs.statSync(fullPath);
        if (stat.size > 512 * 1024) continue;
        const content = fs.readFileSync(fullPath, 'utf-8');
        if (content.includes('\u0000')) continue;
        const lines = content.split(/\r?\n/);
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].toLowerCase().includes(q)) {
            matches.push({
              relativePath: path.relative(rootDir, fullPath).replace(/\\/g, '/'),
              fullPath,
              line: i + 1,
              preview: lines[i].trim().slice(0, 180),
            });
            if (matches.length >= limit) return;
          }
        }
      } catch {
        // Ignore unreadable binary/locked file
      }
    }
  };

  walk(rootDir);
  return matches;
}

let activeWatcher: FSWatcher | null = null;

export async function watchWorkspace(
  rootDir: string,
  onChange: () => void
): Promise<void> {
  if (activeWatcher) {
    await activeWatcher.close().catch(() => {});
    activeWatcher = null;
  }
  let timer: NodeJS.Timeout | null = null;
  const trigger = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(onChange, 220);
  };
  activeWatcher = chokidar.watch(rootDir, {
    ignored: (p: string) =>
      Array.from(IGNORED_DIRS).some(
        (d) => p.includes(`${path.sep}${d}${path.sep}`) || p.endsWith(`${path.sep}${d}`)
      ),
    ignoreInitial: true,
    depth: 5,
  });
  activeWatcher.on('add', trigger);
  activeWatcher.on('unlink', trigger);
  activeWatcher.on('addDir', trigger);
  activeWatcher.on('unlinkDir', trigger);
}
