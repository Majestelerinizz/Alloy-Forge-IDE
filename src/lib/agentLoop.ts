import type { AgentToolName, LocalFileNode, ProjectFile } from '../../shared/types';

export interface AgentToolContext {
  workspacePath: string | null;
  localTree: LocalFileNode[];
  localFilesCache: Record<string, string>;
  cloudFiles: ProjectFile[];
  checkpointCreated: boolean;
  onCheckpointCreated: () => void;
  onCacheUpdate: (path: string, content: string) => void;
  onOpenFile: (path: string) => Promise<void>;
  onRefreshTreeAndGit: () => Promise<void>;
  onUpdateCloudFile: (path: string, content: string) => Promise<void>;
}

export interface AgentToolResult {
  status: 'ok' | 'error' | 'blocked';
  output: string;
  exitCode?: number;
}

const UNSAFE_PATTERNS: Array<{ re: RegExp; reason: string }> = [
  { re: /\brm\s+-[a-z]*r[a-z]*f/i, reason: 'Özyinelemeli zorla silme (rm -rf) engellendi.' },
  { re: /\bdel\s+\/s/i, reason: 'Toplu dosya silme (del /s) engellendi.' },
  { re: /\brmdir\s+\/s/i, reason: 'Klasör silme (rmdir /s) engellendi.' },
  { re: /\bremove-item\b.*-recurse/i, reason: 'PowerShell Remove-Item -Recurse engellendi.' },
  { re: /\bformat\s+[a-z]:/i, reason: 'Disk biçimlendirme engellendi.' },
  { re: /\bshutdown\b|\brestart-computer\b/i, reason: 'Sistem kapatma/yeniden başlatma engellendi.' },
  { re: /\breg\s+delete\b/i, reason: 'Kayıt defteri silme engellendi.' },
];

export function isSafeCommand(cmd: string): { safe: boolean; reason?: string } {
  const trimmed = cmd.trim();
  if (!trimmed) return { safe: false, reason: 'Boş komut çalıştırılamaz.' };
  for (const rule of UNSAFE_PATTERNS) {
    if (rule.re.test(trimmed)) {
      return { safe: false, reason: rule.reason };
    }
  }
  return { safe: true };
}

export function flattenWorkspacePaths(
  nodes: LocalFileNode[],
  limit = 150,
  acc: string[] = []
): string[] {
  for (const n of nodes) {
    if (acc.length >= limit) break;
    if (n.isDirectory && n.children) {
      flattenWorkspacePaths(n.children, limit, acc);
    } else if (!n.isDirectory) {
      acc.push(n.relativePath);
    }
  }
  return acc;
}

export async function executeAgentTool(
  tool: AgentToolName,
  args: Record<string, string>,
  ctx: AgentToolContext
): Promise<AgentToolResult> {
  const isLocal = Boolean(ctx.workspacePath && window.alloy);

  if (tool === 'list_files') {
    const list = isLocal
      ? flattenWorkspacePaths(ctx.localTree, 150)
      : ctx.cloudFiles.map((f) => f.path).slice(0, 150);
    return {
      status: 'ok',
      output: list.length > 0 ? list.join('\n') : '(Çalışma alanında dosya bulunamadı)',
    };
  }

  if (tool === 'read_file') {
    const rawPath = (args.path || '').replace(/^\/+/, '').trim();
    if (!rawPath) {
      return { status: 'error', output: 'read_file için "path" parametresi gerekli.' };
    }
    try {
      let text = '';
      if (isLocal && ctx.workspacePath && window.alloy) {
        text = await window.alloy.fs.readFile(ctx.workspacePath, rawPath);
        ctx.onCacheUpdate(rawPath, text);
      } else {
        const found = ctx.cloudFiles.find((f) => f.path === rawPath);
        if (!found) {
          return { status: 'error', output: `Dosya bulunamadı: ${rawPath}` };
        }
        text = found.content;
      }
      await ctx.onOpenFile(rawPath);
      const clipped =
        text.length > 9000
          ? text.slice(0, 9000) + `\n... [kısaltıldı: toplam ${text.length} karakter]`
          : text;
      return { status: 'ok', output: clipped || '(Boş dosya)' };
    } catch (err) {
      return {
        status: 'error',
        output: err instanceof Error ? err.message : `Okunamadı: ${rawPath}`,
      };
    }
  }

  if (tool === 'search_code') {
    const query = (args.query || '').trim();
    if (!query) {
      return { status: 'error', output: 'search_code için "query" gerekli.' };
    }
    try {
      if (isLocal && ctx.workspacePath && window.alloy) {
        const hits = await window.alloy.fs.searchInFolder(ctx.workspacePath, query);
        const formatted = hits
          .slice(0, 25)
          .map((h) => `${h.relativePath}:${h.line}: ${h.preview}`);
        return {
          status: 'ok',
          output: formatted.length > 0 ? formatted.join('\n') : `"${query}" için eşleşme yok.`,
        };
      }
      const lower = query.toLowerCase();
      const hits: string[] = [];
      for (const f of ctx.cloudFiles) {
        f.content.split(/\r?\n/).forEach((line, idx) => {
          if (hits.length < 25 && line.toLowerCase().includes(lower)) {
            hits.push(`${f.path}:${idx + 1}: ${line.trim()}`);
          }
        });
      }
      return {
        status: 'ok',
        output: hits.length > 0 ? hits.join('\n') : `"${query}" için eşleşme yok.`,
      };
    } catch (err) {
      return {
        status: 'error',
        output: err instanceof Error ? err.message : 'Arama başarısız.',
      };
    }
  }

  if (tool === 'edit_file') {
    const rawPath = (args.path || '').replace(/^\/+/, '').trim();
    const content = args.content ?? '';
    if (!rawPath) {
      return { status: 'error', output: 'edit_file için "path" gerekli.' };
    }
    try {
      if (isLocal && ctx.workspacePath && window.alloy) {
        if (!ctx.checkpointCreated) {
          await window.alloy.checkpoints.create(
            ctx.workspacePath,
            `Autonomous Agent (${rawPath})`,
            [rawPath]
          );
          ctx.onCheckpointCreated();
        }
        await window.alloy.fs.writeFile(ctx.workspacePath, rawPath, content);
        ctx.onCacheUpdate(rawPath, content);
        await ctx.onRefreshTreeAndGit();
        await ctx.onOpenFile(rawPath);
        return {
          status: 'ok',
          output: `Diske yazıldı (+Shadow Checkpoint alındı): ${rawPath} (${content.split(/\r?\n/).length} satır)`,
        };
      }
      await ctx.onUpdateCloudFile(rawPath, content);
      await ctx.onOpenFile(rawPath);
      return {
        status: 'ok',
        output: `Bulut çalışma alanına yazıldı: ${rawPath}`,
      };
    } catch (err) {
      return {
        status: 'error',
        output: err instanceof Error ? err.message : `Yazılamadı: ${rawPath}`,
      };
    }
  }

  if (tool === 'run_command') {
    const cmd = (args.command || '').trim();
    const check = isSafeCommand(cmd);
    if (!check.safe) {
      return {
        status: 'blocked',
        output: `Güvenlik Kalkanı Komutu Engelledi: ${check.reason}`,
        exitCode: 126,
      };
    }
    if (!isLocal || !ctx.workspacePath || !window.alloy) {
      return {
        status: 'error',
        output: 'Terminal komut çalıştırma yalnızca Electron Masaüstü IDE yerel klasör açıkken kullanılabilir.',
        exitCode: 1,
      };
    }
    try {
      const res = await window.alloy.terminal.runOneShot(ctx.workspacePath, cmd);
      return {
        status: res.exitCode === 0 ? 'ok' : 'error',
        exitCode: res.exitCode,
        output: res.output || `(Çıktı yok · Exit ${res.exitCode})`,
      };
    } catch (err) {
      return {
        status: 'error',
        exitCode: 1,
        output: err instanceof Error ? err.message : 'Komut çalıştırılamadı.',
      };
    }
  }

  return {
    status: 'ok',
    output: args.summary || 'Görev tamamlandı.',
  };
}
