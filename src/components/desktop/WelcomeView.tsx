import React, { useState } from 'react';
import {
  Cpu,
  FolderOpen,
  GitBranch,
  KeyRound,
  Layers,
  Terminal,
  Zap,
} from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';
import { AlloyLogo } from '../common/AlloyLogo';

export function WelcomeView() {
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const recentProjects = useIdeStore((s) => s.recentProjects);
  const user = useIdeStore((s) => s.user);
  const openLocalFolderDialog = useIdeStore((s) => s.openLocalFolderDialog);
  const openLocalFolder = useIdeStore((s) => s.openLocalFolder);
  const cloneGitRepo = useIdeStore((s) => s.cloneGitRepo);
  const createAgentSession = useIdeStore((s) => s.createAgentSession);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const createProject = useIdeStore((s) => s.createProject);

  const [showCloneInput, setShowCloneInput] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const [cloning, setCloning] = useState(false);

  const isDark = ideTheme === 'dark';

  const handleClone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl.trim()) return;
    setCloning(true);
    try {
      await cloneGitRepo(repoUrl.trim());
      setShowCloneInput(false);
      setRepoUrl('');
    } finally {
      setCloning(false);
    }
  };

  const cardCls = isDark
    ? 'border-[#2A2926] bg-[#161513] text-white hover:border-[#FF542E]/50 hover:bg-[#1E1C19]'
    : 'border-[#E6E4DD] bg-white text-[#111214] hover:border-[#FF542E]/50 hover:bg-[#FFF9F6]';
  const mutedCls = isDark ? 'text-[#9C9990]' : 'text-[#57544F]';

  return (
    <div
      className={`flex flex-1 flex-col items-center justify-center overflow-y-auto p-8 transition-colors ${
        isDark ? 'bg-[#111110] text-[#E7E5DF]' : 'bg-[#FAFAF7] text-[#111214]'
      }`}
    >
      <div className="w-full max-w-xl">
        <div className="mb-8 flex flex-col items-center text-center">
          <AlloyLogo size={48} />
          <h1 className="mt-3 text-xl font-extrabold tracking-tight">
            ALLOY FORGE IDE
          </h1>
          <div className={`mt-1 flex items-center gap-2 text-xs ${mutedCls}`}>
            <span>{user ? `${user.plan.toUpperCase()} Plan` : 'Alloy Cloud'}</span>
            <span>·</span>
            <button
              onClick={() => setUiFlags({ showUsageModal: true })}
              className="font-semibold text-[#FF542E] hover:underline"
            >
              Upgrade ($20 / $100 / $200)
            </button>
          </div>
        </div>

        {/* 4 Action Cards */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <button
            onClick={() =>
              isDesktop
                ? void openLocalFolderDialog()
                : void createProject('Yeni Masaüstü Çalışma Alanı', 'saas-web')
            }
            className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition ${cardCls}`}
          >
            <FolderOpen className="h-4 w-4 text-[#FF542E]" />
            <span className="font-semibold">
              {isDesktop ? 'Klasör Aç (Open Project)' : 'Yeni Örnek Proje Oluştur'}
            </span>
          </button>

          <button
            onClick={() => setShowCloneInput((v) => !v)}
            className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition ${cardCls}`}
          >
            <GitBranch className="h-4 w-4 text-[#10B981]" />
            <span className="font-semibold">Clone Git Repository</span>
          </button>

          <button
            onClick={() => {
              createAgentSession();
              setUiFlags({ showAiPanel: true, aiTab: 'chat' });
            }}
            className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition ${cardCls}`}
          >
            <Layers className="h-4 w-4 text-[#F59E0B]" />
            <span className="font-semibold">New Parallel AI Agent</span>
          </button>

          <button
            onClick={() => setUiFlags({ showAiPanel: true, aiTab: 'studio' })}
            className={`flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition ${cardCls}`}
          >
            <Cpu className="h-4 w-4 text-[#E11D48]" />
            <span className="font-semibold">Synapse Model Studio</span>
          </button>
        </div>

        {/* Quick API Key + Unit Economics CTA */}
        <button
          onClick={() => setUiFlags({ showGatewayModal: true })}
          className={`mt-3 flex w-full items-center justify-between rounded-xl border p-3.5 text-left text-xs transition ${
            isDark
              ? 'border-[#10B981]/35 bg-[#121F1A] text-[#E7E5DF] hover:border-[#10B981]'
              : 'border-[#10B981]/35 bg-[#ECFDF5] text-[#111214] hover:border-[#10B981]'
          }`}
        >
          <span className="flex items-center gap-2.5 font-semibold">
            <KeyRound className="h-4 w-4 text-[#10B981]" />
            API Key Bağla (OpenRouter Tek Anahtar / Gemini Ücretsiz) &amp; Maliyet Lab
          </span>
          <span className="rounded-md bg-[#10B981] px-2 py-0.5 text-[10px] font-bold text-[#111110]">
            .env Kurulum
          </span>
        </button>

        {showCloneInput && (
          <form onSubmit={handleClone} className="mt-3 flex gap-2">
            <input
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/kullanici/repo.git"
              className={`flex-1 rounded-xl border px-3 py-2 text-xs outline-none focus:border-[#FF542E] ${
                isDark
                  ? 'border-[#2E2D2A] bg-[#161513] text-white'
                  : 'border-[#E6E4DD] bg-white text-[#111214]'
              }`}
            />
            <button
              type="submit"
              disabled={cloning || !isDesktop}
              className="rounded-xl bg-[#FF542E] px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
            >
              {cloning ? 'Klonlanıyor...' : 'Klonla'}
            </button>
          </form>
        )}

        {/* Recent Projects */}
        {recentProjects.length > 0 && (
          <div className="mt-7">
            <div className={`mb-2 flex items-center justify-between text-[11px] ${mutedCls}`}>
              <span className="font-semibold">Recent projects</span>
              <span>{recentProjects.length} klasör</span>
            </div>
            <div className="space-y-1">
              {recentProjects.slice(0, 6).map((dir) => {
                const name = dir.split(/[/\\]/).pop() || dir;
                return (
                  <button
                    key={dir}
                    onClick={() => void openLocalFolder(dir)}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                      isDark
                        ? 'text-[#C8C4BC] hover:bg-white/5 hover:text-white'
                        : 'text-[#3F3E3A] hover:bg-black/5 hover:text-black'
                    }`}
                  >
                    <span className="font-medium">{name}</span>
                    <span className={`max-w-[260px] truncate text-[11px] ${mutedCls}`}>
                      {dir}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Shortcuts */}
        <div
          className={`mt-8 grid grid-cols-2 gap-x-6 gap-y-2 border-t pt-5 text-[11px] sm:grid-cols-4 ${
            isDark ? 'border-[#262522] text-[#9C9990]' : 'border-[#E6E4DD] text-[#57544F]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span>Inline AI</span>
            <kbd
              className={`rounded px-1.5 py-0.5 text-[10px] ${
                isDark ? 'bg-[#1F1E1B] text-[#E7E5DF]' : 'bg-[#EAE8E1] text-[#111214]'
              }`}
            >
              Ctrl+K
            </kbd>
          </div>
          <div className="flex items-center justify-between">
            <span>Terminal</span>
            <kbd
              className={`rounded px-1.5 py-0.5 text-[10px] ${
                isDark ? 'bg-[#1F1E1B] text-[#E7E5DF]' : 'bg-[#EAE8E1] text-[#111214]'
              }`}
            >
              Ctrl+`
            </kbd>
          </div>
          <div className="flex items-center justify-between">
            <span>Palette</span>
            <kbd
              className={`rounded px-1.5 py-0.5 text-[10px] ${
                isDark ? 'bg-[#1F1E1B] text-[#E7E5DF]' : 'bg-[#EAE8E1] text-[#111214]'
              }`}
            >
              Ctrl+Shift+P
            </kbd>
          </div>
          <div className="flex items-center justify-between">
            <span>Save</span>
            <kbd
              className={`rounded px-1.5 py-0.5 text-[10px] ${
                isDark ? 'bg-[#1F1E1B] text-[#E7E5DF]' : 'bg-[#EAE8E1] text-[#111214]'
              }`}
            >
              Ctrl+S
            </kbd>
          </div>
        </div>

        <div className={`mt-6 flex items-center justify-center gap-4 text-[11px] ${mutedCls}`}>
          <span className="flex items-center gap-1">
            <Terminal className="h-3.5 w-3.5 text-[#10B981]" /> Gerçek PowerShell
          </span>
          <span className="flex items-center gap-1">
            <Zap className="h-3.5 w-3.5 text-[#FF542E]" /> Astra · Fable · Gemini · DeepSeek · Qwen
          </span>
        </div>
      </div>
    </div>
  );
}
