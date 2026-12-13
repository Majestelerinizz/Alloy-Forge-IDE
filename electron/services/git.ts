import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { GitFileStatus, GitWorktreeInfo } from '../../shared/types.js';

const execFileAsync = promisify(execFile);

async function runGit(cwd: string, args: string[]): Promise<string> {
  const { stdout } = await execFileAsync('git', args, {
    cwd,
    maxBuffer: 4 * 1024 * 1024,
  });
  return stdout;
}

export async function getGitStatus(cwd: string): Promise<{
  isRepo: boolean;
  branch: string;
  files: GitFileStatus[];
}> {
  if (!cwd || !fs.existsSync(cwd)) {
    return { isRepo: false, branch: '', files: [] };
  }
  try {
    const out = await runGit(cwd, ['status', '--porcelain=v1', '-b']);
    const lines = out.split(/\r?\n/).filter(Boolean);
    let branch = 'main';
    const files: GitFileStatus[] = [];

    for (const line of lines) {
      if (line.startsWith('## ')) {
        branch = line.slice(3).split('...')[0].trim();
        continue;
      }
      const x = line[0];
      const y = line[1];
      const filePath = line.slice(3).trim();
      const staged = x !== ' ' && x !== '?';
      const status =
        x === '?' && y === '?'
          ? 'U'
          : (staged ? x : y).trim() || 'M';
      files.push({ path: filePath, status, staged });
    }
    return { isRepo: true, branch, files };
  } catch {
    return { isRepo: false, branch: '', files: [] };
  }
}

export async function getGitDiff(cwd: string, filePath?: string): Promise<string> {
  try {
    const args = filePath ? ['diff', '--', filePath] : ['diff'];
    const diff = await runGit(cwd, args);
    if (diff.trim()) return diff;
    if (filePath) {
      return await runGit(cwd, ['diff', '--cached', '--', filePath]);
    }
    return '';
  } catch {
    return '';
  }
}

export async function stageFile(cwd: string, filePath: string): Promise<void> {
  await runGit(cwd, ['add', '--', filePath]);
}

export async function unstageFile(cwd: string, filePath: string): Promise<void> {
  await runGit(cwd, ['reset', 'HEAD', '--', filePath]);
}

export async function commitChanges(cwd: string, message: string): Promise<string> {
  await runGit(cwd, ['add', '-A']);
  return await runGit(cwd, ['commit', '-m', message]);
}

export async function cloneRepository(
  repoUrl: string,
  parentDir: string
): Promise<string> {
  const repoName =
    repoUrl
      .split('/')
      .pop()
      ?.replace(/\.git$/i, '')
      .replace(/[^a-zA-Z0-9_-]/g, '-') || 'cloned-repo';
  const targetDir = path.join(parentDir, repoName);
  await execFileAsync('git', ['clone', repoUrl, targetDir], {
    maxBuffer: 8 * 1024 * 1024,
  });
  return targetDir;
}

export async function listWorktrees(cwd: string): Promise<GitWorktreeInfo[]> {
  try {
    const out = await runGit(cwd, ['worktree', 'list', '--porcelain']);
    const blocks = out.trim().split(/\r?\n\r?\n/).filter(Boolean);
    return blocks.map((block, idx) => {
      const lines = block.split(/\r?\n/);
      let wtPath = '';
      let head = '';
      let branch = 'detached';
      for (const l of lines) {
        if (l.startsWith('worktree ')) wtPath = l.slice(9).trim();
        else if (l.startsWith('HEAD ')) head = l.slice(5, 12).trim();
        else if (l.startsWith('branch ')) {
          branch = l.slice(7).replace('refs/heads/', '').trim();
        }
      }
      return { path: wtPath, head, branch, isMain: idx === 0 };
    });
  } catch {
    return [];
  }
}

export async function createWorktree(
  cwd: string,
  branchName: string
): Promise<string> {
  const safeBranch = branchName.replace(/[^a-zA-Z0-9/_-]/g, '-');
  const wtRoot = path.join(path.dirname(cwd), `${path.basename(cwd)}-worktrees`);
  fs.mkdirSync(wtRoot, { recursive: true });
  const wtDir = path.join(wtRoot, safeBranch.replace(/\//g, '-'));
  await runGit(cwd, ['worktree', 'add', '-b', safeBranch, wtDir]);
  return wtDir;
}

export async function removeWorktree(
  cwd: string,
  worktreePath: string
): Promise<void> {
  await runGit(cwd, ['worktree', 'remove', '--force', worktreePath]);
}

export async function getFileBlameSummary(
  cwd: string,
  filePath: string
): Promise<{ author: string; relativeTime: string; message: string } | null> {
  if (!cwd || !filePath || !fs.existsSync(cwd)) return null;
  try {
    const out = await runGit(cwd, [
      'log',
      '-n',
      '1',
      '--format=%an|%ar|%s',
      '--',
      filePath,
    ]);
    const trimmed = out.trim();
    if (!trimmed) return null;
    const [author, relativeTime, ...msgParts] = trimmed.split('|');
    if (!author) return null;
    return {
      author,
      relativeTime: relativeTime || '',
      message: msgParts.join('|'),
    };
  } catch {
    return null;
  }
}
