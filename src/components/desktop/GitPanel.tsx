import React, { useState } from 'react';
import {
  Check,
  GitBranch,
  GitFork,
  History,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';

export function GitPanel() {
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const workspacePath = useIdeStore((s) => s.workspacePath);
  const gitStatus = useIdeStore((s) => s.gitStatus);
  const worktrees = useIdeStore((s) => s.worktrees);
  const checkpoints = useIdeStore((s) => s.checkpoints);

  const refreshGitState = useIdeStore((s) => s.refreshGitState);
  const stageGitFile = useIdeStore((s) => s.stageGitFile);
  const unstageGitFile = useIdeStore((s) => s.unstageGitFile);
  const commitGit = useIdeStore((s) => s.commitGit);
  const createGitWorktree = useIdeStore((s) => s.createGitWorktree);
  const removeGitWorktree = useIdeStore((s) => s.removeGitWorktree);
  const rollbackCheckpoint = useIdeStore((s) => s.rollbackCheckpoint);
  const openLocalFolder = useIdeStore((s) => s.openLocalFolder);

  const [commitMsg, setCommitMsg] = useState('');
  const [branchInput, setBranchInput] = useState('');

  const isDark = ideTheme === 'dark';
  const shellCls = isDark
    ? 'border-[#262522] bg-[#141311] text-[#E7E5DF]'
    : 'border-[#E6E4DD] bg-[#F7F6F1] text-[#141413]';
  const borderCls = isDark ? 'border-[#262522]' : 'border-[#E6E4DD]';
  const inputCls = isDark
    ? 'border-[#2E2D2A] bg-[#111110] text-white focus:border-[#FF542E]'
    : 'border-[#D9D7CE] bg-white text-[#141413] focus:border-[#FF542E]';
  const mutedCls = isDark ? 'text-[#9C9990]' : 'text-[#57544F]';

  if (!workspacePath) {
    return (
      <div className={`flex h-full w-64 shrink-0 flex-col border-r p-4 text-xs ${shellCls} ${mutedCls}`}>
        Git ve Worktree yönetimi için önce bilgisayardan bir proje klasörü açın.
      </div>
    );
  }

  return (
    <div className={`flex h-full w-64 shrink-0 flex-col overflow-y-auto border-r text-xs ${shellCls}`}>
      <div className={`flex items-center justify-between border-b px-3 py-2 ${borderCls}`}>
        <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
          <GitBranch className="h-3.5 w-3.5 text-[#FF542E]" />
          {gitStatus.isRepo ? gitStatus.branch : 'Git Yok'}
        </span>
        <button
          onClick={() => void refreshGitState()}
          className={`rounded p-1 ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Commit Box */}
      {gitStatus.isRepo && (
        <div className={`border-b p-2.5 ${borderCls}`}>
          <textarea
            rows={2}
            value={commitMsg}
            onChange={(e) => setCommitMsg(e.target.value)}
            placeholder="Commit mesajı..."
            className={`w-full rounded-lg border p-2 text-xs outline-none ${inputCls}`}
          />
          <button
            onClick={() => {
              void commitGit(commitMsg);
              setCommitMsg('');
            }}
            disabled={!commitMsg.trim() || gitStatus.files.length === 0}
            className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-lg bg-[#FF542E] py-1.5 font-bold text-white hover:bg-[#FF6845] disabled:opacity-40"
          >
            <Check className="h-3.5 w-3.5" />
            Commit ({gitStatus.files.length})
          </button>

          <div className="mt-3 space-y-1">
            {gitStatus.files.map((f) => (
              <div
                key={f.path}
                className={`flex items-center justify-between rounded px-2 py-1 ${
                  isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'
                }`}
              >
                <span className="truncate font-mono text-[11px]">{f.path}</span>
                <button
                  onClick={() =>
                    void (f.staged ? unstageGitFile(f.path) : stageGitFile(f.path))
                  }
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    f.staged
                      ? 'bg-[#10B981]/20 text-[#10B981]'
                      : 'bg-[#F59E0B]/20 text-[#F59E0B]'
                  }`}
                >
                  {f.status}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Parallel Agent Worktrees */}
      <div className={`border-b p-2.5 ${borderCls}`}>
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#F59E0B]">
          <GitFork className="h-3.5 w-3.5" />
          Parallel Agent Worktrees
        </div>
        <div className="flex gap-1">
          <input
            value={branchInput}
            onChange={(e) => setBranchInput(e.target.value)}
            placeholder="feat/agent-task"
            className={`min-w-0 flex-1 rounded-lg border px-2 py-1 text-[11px] outline-none ${inputCls}`}
          />
          <button
            onClick={() => {
              if (!branchInput.trim()) return;
              void createGitWorktree(branchInput.trim());
              setBranchInput('');
            }}
            className="rounded-lg bg-[#F59E0B]/20 p-1.5 text-[#F59E0B] hover:bg-[#F59E0B]/30"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-2 space-y-1">
          {worktrees.map((wt) => (
            <div
              key={wt.path}
              className={`flex items-center justify-between rounded-lg px-2 py-1.5 text-[11px] ${
                isDark ? 'bg-[#1A1917]' : 'bg-white border border-[#E6E4DD]'
              }`}
            >
              <button
                onClick={() => void openLocalFolder(wt.path)}
                className="min-w-0 flex-1 truncate text-left hover:text-[#FF542E]"
              >
                {wt.branch} {wt.isMain ? '(Ana)' : ''}
              </button>
              {!wt.isMain && (
                <button
                  onClick={() => void removeGitWorktree(wt.path)}
                  className={`${mutedCls} hover:text-rose-400`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Shadow Checkpoints */}
      <div className="p-2.5">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold text-[#10B981]">
          <History className="h-3.5 w-3.5" />
          Shadow Checkpoints
        </div>
        {checkpoints.length === 0 ? (
          <p className={`text-[11px] ${mutedCls}`}>
            AI düzenleme uyguladığında otomatik snapshot alınır.
          </p>
        ) : (
          <div className="space-y-1.5">
            {checkpoints.map((c) => (
              <div
                key={c.id}
                className={`flex items-center justify-between gap-2 rounded-lg border p-2 ${
                  isDark ? 'border-[#262522] bg-[#111110]' : 'border-[#E6E4DD] bg-white'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">{c.label}</div>
                  <div className={`text-[10px] ${mutedCls}`}>
                    {new Date(c.createdAt).toLocaleTimeString('tr-TR')}
                  </div>
                </div>
                <button
                  onClick={() => void rollbackCheckpoint(c.id)}
                  title="Geri Al"
                  className="flex items-center gap-1 rounded bg-[#F59E0B]/20 px-2 py-1 text-[10px] font-semibold text-[#F59E0B] hover:bg-[#F59E0B]/30"
                >
                  <RotateCcw className="h-3 w-3" />
                  Geri Al
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
