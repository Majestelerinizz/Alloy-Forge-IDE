import React, { useEffect, useRef, useState } from 'react';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import '@xterm/xterm/css/xterm.css';
import {
  AlertTriangle,
  Columns2,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { editorBridge } from '../../lib/editorBridge';
import { useIdeStore } from '../../store/useIdeStore';

interface TermTab {
  id: string;
  label: string;
}

export function RealTerminal() {
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const workspacePath = useIdeStore((s) => s.workspacePath);
  const bottomTab = useIdeStore((s) => s.bottomTab);
  const consoleLogs = useIdeStore((s) => s.consoleLogs);
  const problems = useIdeStore((s) => s.problems);
  const lspRunning = useIdeStore((s) => s.lspRunning);
  const lspToolName = useIdeStore((s) => s.lspToolName);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const openFile = useIdeStore((s) => s.openFile);
  const runWorkspaceLspCheck = useIdeStore((s) => s.runWorkspaceLspCheck);
  const runAutonomousAgent = useIdeStore((s) => s.runAutonomousAgent);

  const [tabs, setTabs] = useState<TermTab[]>([]);
  const [activeTermId, setActiveTermId] = useState<string | null>(null);
  const [splitTermId, setSplitTermId] = useState<string | null>(null);
  const [browserCmd, setBrowserCmd] = useState('');
  const [browserLog, setBrowserLog] = useState<string[]>([
    'PowerShell Terminal önizleme modu. Gerçek PowerShell oturumu için: npm run dev:desktop',
  ]);

  const containerRef = useRef<HTMLDivElement>(null);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const xtermsRef = useRef<Map<string, { term: Terminal; fit: FitAddon }>>(new Map());
  const isDark = ideTheme === 'dark';

  const spawnTerminal = async (): Promise<string | null> => {
    if (!window.alloy) return null;
    const info = await window.alloy.terminal.create(workspacePath || '');
    const term = new Terminal({
      theme: isDark
        ? {
            background: '#111110',
            foreground: '#E7E5DF',
            cursor: '#FF542E',
          }
        : {
            background: '#FAFAF7',
            foreground: '#141413',
            cursor: '#FF542E',
          },
      fontFamily: 'Consolas, "Cascadia Code", monospace',
      fontSize: 12.5,
      cursorBlink: true,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.onData((data) => {
      void window.alloy?.terminal.write(info.id, data);
    });
    term.onResize(({ cols, rows }) => {
      void window.alloy?.terminal.resize(info.id, cols, rows);
    });
    xtermsRef.current.set(info.id, { term, fit });
    setTabs((prev) => [...prev, { id: info.id, label: info.shell }]);
    setActiveTermId(info.id);
    return info.id;
  };

  // Register terminal command runner so Run / Terminal menus can send commands straight here
  useEffect(() => {
    editorBridge.registerTerminalRunner((cmd: string) => {
      if (isDesktop && window.alloy && activeTermId) {
        void window.alloy.terminal.write(activeTermId, `${cmd}\r`);
        return;
      }
      setBrowserLog((prev) => [
        ...prev,
        `PS C:\\Alloy> ${cmd}`,
        '(Masaüstü PowerShell için: npm run dev:desktop)',
      ]);
    });
    return () => editorBridge.registerTerminalRunner(null);
  }, [isDesktop, activeTermId]);

  useEffect(() => {
    if (!isDesktop) return;
    const offData = window.alloy!.terminal.onData(({ id, data }) => {
      xtermsRef.current.get(id)?.term.write(data);
    });
    const offExit = window.alloy!.terminal.onExit(({ id, code }) => {
      xtermsRef.current.get(id)?.term.writeln(`\r\n[Oturum kapandı: ${code}]`);
    });
    return () => {
      offData();
      offExit();
    };
  }, [isDesktop]);

  useEffect(() => {
    if (isDesktop && tabs.length === 0) {
      void spawnTerminal();
    }
  }, [isDesktop]);

  useEffect(() => {
    if (!activeTermId || !containerRef.current) return;
    const entry = xtermsRef.current.get(activeTermId);
    if (!entry) return;
    containerRef.current.innerHTML = '';
    entry.term.open(containerRef.current);
    entry.fit.fit();
    const onResize = () => entry.fit.fit();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activeTermId, bottomTab, splitTermId]);

  useEffect(() => {
    if (!splitTermId || !splitContainerRef.current) return;
    const entry = xtermsRef.current.get(splitTermId);
    if (!entry) return;
    splitContainerRef.current.innerHTML = '';
    entry.term.open(splitContainerRef.current);
    entry.fit.fit();
  }, [splitTermId, bottomTab]);

  const handleToggleSplit = async () => {
    if (splitTermId) {
      setSplitTermId(null);
      return;
    }
    const existingOther = tabs.find((t) => t.id !== activeTermId);
    if (existingOther) {
      setSplitTermId(existingOther.id);
      return;
    }
    if (isDesktop) {
      const createdId = await spawnTerminal();
      if (createdId) setSplitTermId(createdId);
    }
  };

  const killActive = async () => {
    if (!activeTermId || !window.alloy) return;
    await window.alloy.terminal.kill(activeTermId);
    xtermsRef.current.get(activeTermId)?.term.dispose();
    xtermsRef.current.delete(activeTermId);
    const next = tabs.filter((t) => t.id !== activeTermId);
    setTabs(next);
    if (splitTermId === activeTermId) setSplitTermId(null);
    setActiveTermId(next[next.length - 1]?.id || null);
  };

  const shellBg = isDark
    ? 'border-[#262522] bg-[#111110] text-[#E7E5DF]'
    : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#141413]';
  const headerBar = isDark
    ? 'border-[#262522] bg-[#161513]'
    : 'border-[#E6E4DD] bg-[#F3F2EC]';

  return (
    <div className={`flex h-48 shrink-0 flex-col border-t text-xs transition-colors ${shellBg}`}>
      <div className={`flex items-center justify-between border-b px-3 py-1.5 ${headerBar}`}>
        <div className="flex items-center gap-1">
          {[
            { id: 'terminal', label: 'Terminal' },
            { id: 'problems', label: `Problems (${problems.length})` },
            { id: 'console', label: `Output (${consoleLogs.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() =>
                setUiFlags({ bottomTab: t.id as 'terminal' | 'problems' | 'console' })
              }
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                bottomTab === t.id
                  ? 'bg-[#FF542E]/15 text-[#FF542E]'
                  : isDark
                    ? 'text-[#9C9990] hover:text-white'
                    : 'text-[#57544F] hover:text-black'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {isDesktop && bottomTab === 'terminal' && (
          <div className="flex items-center gap-1.5">
            {tabs.map((t, i) => (
              <button
                key={t.id}
                onClick={() => setActiveTermId(t.id)}
                className={`rounded px-2 py-0.5 text-[11px] ${
                  activeTermId === t.id
                    ? isDark
                      ? 'bg-[#2A2825] text-white'
                      : 'bg-white text-black shadow-sm'
                    : isDark
                      ? 'text-[#9C9990] hover:text-white'
                      : 'text-[#57544F] hover:text-black'
                }`}
              >
                {t.label} #{i + 1}
              </button>
            ))}
            <button
              onClick={() => void handleToggleSplit()}
              title="Split Terminal"
              className={`rounded p-1 ${
                splitTermId ? 'text-[#F59E0B]' : isDark ? 'text-[#9C9990] hover:text-white' : 'text-[#57544F] hover:text-black'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => void spawnTerminal()}
              title="Yeni Terminal"
              className={`rounded p-1 ${isDark ? 'text-[#9C9990] hover:bg-white/10 hover:text-white' : 'text-[#57544F] hover:bg-black/5'}`}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => void killActive()}
              title="Terminali Kapat"
              className="rounded p-1 text-[#9C9990] hover:bg-rose-500/20 hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {bottomTab === 'terminal' ? (
        isDesktop ? (
          <div className="flex min-h-0 flex-1 overflow-hidden">
            <div ref={containerRef} className="min-h-0 flex-1 overflow-hidden p-1.5" />
            {splitTermId && (
              <div
                ref={splitContainerRef}
                className={`min-h-0 flex-1 overflow-hidden border-l p-1.5 ${
                  isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'
                }`}
              />
            )}
          </div>
        ) : (
          <div className="flex flex-1 flex-col p-2.5 font-mono text-[11px]">
            <div className="flex-1 space-y-1 overflow-y-auto opacity-85">
              {browserLog.map((l, idx) => (
                <div key={idx}>{l}</div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!browserCmd.trim()) return;
                setBrowserLog((prev) => [
                  ...prev,
                  `PS C:\\Alloy> ${browserCmd}`,
                  'Bu komut Electron Desktop modunda gerçek PowerShell ile çalışır.',
                ]);
                setBrowserCmd('');
              }}
              className={`mt-1 flex items-center gap-2 border-t pt-1 ${
                isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'
              }`}
            >
              <span className="font-bold text-[#FF542E]">PS C:\Alloy&gt;</span>
              <input
                value={browserCmd}
                onChange={(e) => setBrowserCmd(e.target.value)}
                className="flex-1 bg-transparent outline-none"
                placeholder="Komut yaz..."
              />
            </form>
          </div>
        )
      ) : bottomTab === 'console' ? (
        <div className="flex-1 space-y-1 overflow-y-auto p-3 font-mono text-[11px]">
          {consoleLogs.length === 0 ? (
            <span className="opacity-60">Çıktı kaydı yok.</span>
          ) : (
            consoleLogs.map((c) => (
              <div key={c.id}>
                <span className="opacity-50">[{c.time}]</span>{' '}
                <span className="text-[#10B981]">{c.message}</span>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div
            className={`flex items-center justify-between border-b px-3 py-1.5 text-[11px] ${
              isDark ? 'border-[#262522] bg-[#141311]' : 'border-[#E6E4DD] bg-[#F7F6F1]'
            }`}
          >
            <span className="opacity-75">
              {lspToolName
                ? `LSP Analiz Motoru: ${lspToolName.toUpperCase()} (${problems.length} sorun)`
                : `Canlı Editör & Proje Tanıları (${problems.length})`}
            </span>
            <button
              onClick={() => void runWorkspaceLspCheck()}
              disabled={lspRunning}
              className="flex items-center gap-1 rounded-md bg-[#FF542E] px-2.5 py-0.5 text-[10px] font-bold text-white hover:bg-[#FF6845] disabled:opacity-50"
            >
              {lspRunning ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
              {lspRunning ? 'Taranıyor...' : 'Proje Analizi (LSP / TSC)'}
            </button>
          </div>

          <div className="flex-1 space-y-1 overflow-y-auto p-3 text-[11px]">
            {problems.length === 0 ? (
              <span className="opacity-75">
                Çalışma alanı izleniyor — hata veya uyarı yok. Tüm projeyi taramak için sağdaki &quot;Proje Analizi&quot; butonuna bas.
              </span>
            ) : (
              problems.map((p, idx) => (
                <div
                  key={`${p.resource}-${p.line}-${idx}`}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 ${
                    isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'
                  }`}
                >
                  <button
                    onClick={() => {
                      void openFile(p.resource).then(() => {
                        setTimeout(() => editorBridge.revealLine(p.line, p.column), 50);
                      });
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {p.severity === 'error' ? (
                      <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                    )}
                    <span className="truncate font-medium">{p.message}</span>
                    <span className="shrink-0 font-mono text-[10px] opacity-60">
                      {p.resource}:{p.line}:{p.column}
                    </span>
                  </button>
                  <button
                    onClick={() => {
                      setUiFlags({ showAiPanel: true, aiTab: 'chat' });
                      void runAutonomousAgent(
                        `Şu derleme/kod hatasını dosyayı okuyarak düzelt ve doğrulama komutuyla kontrol et: ${p.resource}:${p.line}:${p.column} -> ${p.message}`
                      );
                    }}
                    className="flex shrink-0 items-center gap-1 rounded bg-[#FF542E]/15 px-2 py-0.5 text-[10px] font-bold text-[#FF542E] hover:bg-[#FF542E]/25"
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    AI ile Düzelt
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
