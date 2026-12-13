import React, { useEffect, useState } from 'react';
import {
  Cpu,
  FileCode2,
  GitMerge,
  Loader2,
  Play,
  RefreshCw,
  Terminal,
  Wrench,
} from 'lucide-react';
import type { PolyglotWorkspaceSummary } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';

export function ToolchainPanel() {
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const workspacePath = useIdeStore((s) => s.workspacePath);
  const activeFilePath = useIdeStore((s) => s.activeFilePath);
  const activePythonPath = useIdeStore((s) => s.activePythonPath);
  const setActivePythonPath = useIdeStore((s) => s.setActivePythonPath);
  const openFile = useIdeStore((s) => s.openFile);
  const runWorkspaceLspCheck = useIdeStore((s) => s.runWorkspaceLspCheck);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const showToast = useIdeStore((s) => s.showToast);

  const [summary, setSummary] = useState<PolyglotWorkspaceSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [cmdOutput, setCmdOutput] = useState<string | null>(null);
  const [runningCmd, setRunningCmd] = useState<string | null>(null);

  const isDark = ideTheme === 'dark';

  const loadSummary = async () => {
    if (!workspacePath || !window.alloy?.devtools.summary) return;
    setLoading(true);
    try {
      const res = await window.alloy.devtools.summary(workspacePath);
      setSummary(res);
      if (!activePythonPath && res.pythonEnvs[0]) {
        setActivePythonPath(res.pythonEnvs[0].path);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSummary();
  }, [workspacePath]);

  const handleRunCommand = async (cmd: string) => {
    if (!workspacePath || !window.alloy?.terminal.runOneShot) return;
    setRunningCmd(cmd);
    try {
      const res = await window.alloy.terminal.runOneShot(workspacePath, cmd);
      setCmdOutput(`$ ${cmd}\n${res.output || `(Exit ${res.exitCode})`}`);
      showToast(res.exitCode === 0 ? `Komut tamamlandı: ${cmd}` : `Hata (${res.exitCode}): ${cmd}`);
    } finally {
      setRunningCmd(null);
    }
  };

  const handleRunActivePython = async () => {
    if (!workspacePath || !activeFilePath || !window.alloy?.terminal.runOneShot) return;
    const pyBin = activePythonPath ? `"${activePythonPath}"` : 'python';
    await handleRunCommand(`${pyBin} "${activeFilePath}"`);
  };

  const shellCls = isDark
    ? 'border-[#262522] bg-[#141311] text-[#E7E5DF]'
    : 'border-[#E6E4DD] bg-[#F7F6F1] text-[#141413]';
  const cardCls = isDark
    ? 'border-[#262522] bg-[#1A1917]'
    : 'border-[#E6E4DD] bg-white';
  const mutedCls = isDark ? 'text-[#9C9990]' : 'text-[#57544F]';

  return (
    <div className={`flex h-full w-72 shrink-0 flex-col border-r text-xs ${shellCls}`}>
      <div
        className={`flex items-center justify-between border-b px-3 py-2 ${
          isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'
        }`}
      >
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
          <Wrench className="h-3.5 w-3.5 text-[#F59E0B]" />
          Araçlar · Python · CI
        </span>
        <button
          onClick={() => void loadSummary()}
          title="Yenile"
          className="rounded p-1 hover:bg-white/10"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-2.5">
        {!isDesktop || !workspacePath ? (
          <div className={`rounded-xl border p-3 leading-relaxed ${cardCls} ${mutedCls}`}>
            Bir yerel proje klasörü açtığında Python ortamları, GitHub Actions workflowları ve dil çalıştırıcıları burada otomatik listelenir.
          </div>
        ) : (
          <>
            {/* Python Environments */}
            <div className={`rounded-xl border p-2.5 ${cardCls}`}>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-[#F59E0B]">
                  <Cpu className="h-3.5 w-3.5" />
                  Python Ortamları ({summary?.pythonEnvs.length || 0})
                </span>
                <button
                  onClick={() => {
                    setUiFlags({ showTerminal: true, bottomTab: 'problems' });
                    void runWorkspaceLspCheck();
                  }}
                  className="text-[10px] font-bold text-[#10B981] hover:underline"
                >
                  LSP Tara
                </button>
              </div>

              {summary?.pythonEnvs.length ? (
                <div className="space-y-1">
                  {summary.pythonEnvs.map((env) => {
                    const selected = activePythonPath === env.path;
                    return (
                      <button
                        key={env.path}
                        onClick={() => setActivePythonPath(env.path)}
                        className={`w-full rounded-lg border px-2 py-1.5 text-left transition ${
                          selected
                            ? 'border-[#10B981] bg-[#10B981]/10'
                            : isDark
                              ? 'border-[#262522] hover:bg-white/5'
                              : 'border-[#E6E4DD] hover:bg-black/5'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold">{env.version}</span>
                          <span className="rounded bg-[#F59E0B]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#F59E0B]">
                            {env.label}
                          </span>
                        </div>
                        <div className={`truncate font-mono text-[10px] ${mutedCls}`}>
                          {env.path}
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className={`text-[10px] ${mutedCls}`}>
                  Sistemde Python yorumlayıcısı bulunamadı.
                </div>
              )}

              {activeFilePath?.endsWith('.py') && (
                <button
                  onClick={() => void handleRunActivePython()}
                  className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg bg-[#FF542E] py-1.5 text-[10px] font-bold text-white hover:bg-[#FF6845]"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Açık .py Dosyasını Çalıştır
                </button>
              )}
            </div>

            {/* GitHub Actions */}
            <div className={`rounded-xl border p-2.5 ${cardCls}`}>
              <div className="mb-1.5 flex items-center gap-1.5 font-bold text-[#10B981]">
                <GitMerge className="h-3.5 w-3.5" />
                GitHub Actions ({summary?.workflows.length || 0})
              </div>
              {summary?.workflows.length ? (
                <div className="space-y-1.5">
                  {summary.workflows.map((wf) => (
                    <button
                      key={wf.relativePath}
                      onClick={() => void openFile(wf.relativePath)}
                      className={`w-full rounded-lg border px-2 py-1.5 text-left ${
                        isDark
                          ? 'border-[#262522] hover:bg-white/5'
                          : 'border-[#E6E4DD] hover:bg-black/5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-bold">{wf.name}</span>
                        <FileCode2 className="h-3 w-3 shrink-0 text-[#FF542E]" />
                      </div>
                      <div className={`mt-0.5 text-[10px] ${mutedCls}`}>
                        on: {wf.triggers.join(', ') || '-'} · {wf.jobs.length} job
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className={`text-[10px] ${mutedCls}`}>
                  `.github/workflows/*.yml` dosyası bulunamadı.
                </div>
              )}
            </div>

            {/* Polyglot Toolchain Stacks */}
            <div className="space-y-2">
              <div className={`px-1 text-[10px] font-extrabold uppercase tracking-wider ${mutedCls}`}>
                Algılanan Dil &amp; Frameworkler ({summary?.detectedStacks.length || 0})
              </div>
              {summary?.detectedStacks.map((st) => (
                <div key={st.id} className={`rounded-xl border p-2.5 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{st.label}</span>
                    <span className="rounded bg-[#FF542E]/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#FF542E]">
                      {st.manifest}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {st.commands.map((c) => (
                      <button
                        key={c.command}
                        disabled={runningCmd === c.command}
                        onClick={() => void handleRunCommand(c.command)}
                        className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-semibold transition ${
                          isDark
                            ? 'border-[#2E2D2A] hover:border-[#FF542E] hover:text-white'
                            : 'border-[#D9D7CE] hover:border-[#FF542E]'
                        }`}
                      >
                        {runningCmd === c.command ? (
                          <Loader2 className="h-2.5 w-2.5 animate-spin text-[#FF542E]" />
                        ) : (
                          <Terminal className="h-2.5 w-2.5 text-[#10B981]" />
                        )}
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {cmdOutput && (
              <div className={`rounded-xl border p-2.5 ${cardCls}`}>
                <div className="mb-1 text-[10px] font-bold text-[#F59E0B]">
                  Son Çalıştırma Çıktısı
                </div>
                <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded bg-black/30 p-2 font-mono text-[10px] text-[#10B981]">
                  {cmdOutput}
                </pre>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
