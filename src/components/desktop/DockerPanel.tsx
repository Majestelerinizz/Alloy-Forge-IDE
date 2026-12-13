import React, { useEffect, useState } from 'react';
import {
  Box,
  Container,
  FileCode2,
  Hammer,
  Loader2,
  Play,
  RefreshCw,
  RotateCw,
  Square,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import type { DockerStatusResult } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';

export function DockerPanel() {
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const workspacePath = useIdeStore((s) => s.workspacePath);
  const showToast = useIdeStore((s) => s.showToast);

  const [status, setStatus] = useState<DockerStatusResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [logsText, setLogsText] = useState<string | null>(null);
  const [logsTitle, setLogsTitle] = useState('');

  const isDark = ideTheme === 'dark';

  const refreshDocker = async () => {
    if (!window.alloy?.docker.status) return;
    setLoading(true);
    try {
      const res = await window.alloy.docker.status(workspacePath || undefined);
      setStatus(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshDocker();
  }, [workspacePath]);

  const handleAction = async (
    action: 'start' | 'stop' | 'restart' | 'remove' | 'logs',
    containerId: string,
    name: string
  ) => {
    if (!window.alloy?.docker.action) return;
    setBusyId(containerId);
    try {
      const res = await window.alloy.docker.action(action, containerId);
      if (action === 'logs') {
        setLogsTitle(name || containerId);
        setLogsText(res.output || '(Log çıktısı boş)');
      } else {
        showToast(
          res.exitCode === 0
            ? `Docker ${action}: ${name}`
            : res.output || 'Docker işlemi başarısız.'
        );
        await refreshDocker();
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleCompose = async (mode: 'up' | 'down' | 'build') => {
    if (!workspacePath || !window.alloy?.docker.compose) return;
    setBusyId(`compose-${mode}`);
    try {
      const res = await window.alloy.docker.compose(workspacePath, mode);
      setLogsTitle(`docker ${mode}`);
      setLogsText(res.output || 'Tamamlandı.');
      await refreshDocker();
    } finally {
      setBusyId(null);
    }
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
          <Container className="h-3.5 w-3.5 text-[#FF542E]" />
          Docker &amp; Containers
        </span>
        <button
          onClick={() => void refreshDocker()}
          title="Yenile"
          className="rounded p-1 hover:bg-white/10"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-2.5">
        {!isDesktop ? (
          <div className={`rounded-xl border p-3 leading-relaxed ${cardCls} ${mutedCls}`}>
            Docker Container yönetimi yerel Electron Desktop ortamında çalışır.
          </div>
        ) : (
          <>
            {/* Status Pill */}
            <div className={`rounded-xl border p-2.5 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <span className="font-bold">Daemon Durumu</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    status?.available
                      ? 'bg-[#10B981]/15 text-[#10B981]'
                      : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                  }`}
                >
                  {status?.available ? 'Aktif' : 'Kapalı / Yok'}
                </span>
              </div>
              {status?.error && (
                <p className="mt-1.5 text-[10px] leading-snug text-[#F59E0B]">
                  {status.error}
                </p>
              )}
            </div>

            {/* Workspace Actions */}
            {workspacePath && (status?.hasDockerfile || status?.hasCompose) && (
              <div className={`rounded-xl border p-2.5 ${cardCls}`}>
                <div className="mb-2 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#F59E0B]">
                  <FileCode2 className="h-3 w-3" />
                  Proje Docker Araçları
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {status.hasDockerfile && (
                    <button
                      disabled={busyId === 'compose-build'}
                      onClick={() => void handleCompose('build')}
                      className="flex items-center gap-1 rounded-lg bg-[#FF542E] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#FF6845]"
                    >
                      <Hammer className="h-3 w-3" />
                      Image Build
                    </button>
                  )}
                  {status.hasCompose && (
                    <>
                      <button
                        disabled={busyId === 'compose-up'}
                        onClick={() => void handleCompose('up')}
                        className="flex items-center gap-1 rounded-lg bg-[#10B981] px-2.5 py-1 text-[10px] font-bold text-[#111110]"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Compose Up
                      </button>
                      <button
                        disabled={busyId === 'compose-down'}
                        onClick={() => void handleCompose('down')}
                        className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 text-[10px] font-bold text-rose-400"
                      >
                        <Square className="h-3 w-3" />
                        Down
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Containers */}
            <div>
              <div className={`mb-1.5 px-1 text-[10px] font-extrabold uppercase tracking-wider ${mutedCls}`}>
                Containers ({status?.containers.length || 0})
              </div>
              {status?.containers.length ? (
                <div className="space-y-1.5">
                  {status.containers.map((c) => {
                    const running = c.state.toLowerCase() === 'running';
                    const isBusy = busyId === c.id;
                    return (
                      <div key={c.id} className={`rounded-xl border p-2.5 ${cardCls}`}>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate font-bold">{c.name || c.id}</span>
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              running ? 'bg-[#10B981]' : 'bg-[#9C9990]'
                            }`}
                          />
                        </div>
                        <div className={`mt-0.5 truncate font-mono text-[10px] ${mutedCls}`}>
                          {c.image}
                        </div>
                        <div className={`mt-0.5 text-[10px] ${mutedCls}`}>
                          {c.status}
                        </div>
                        {c.ports && (
                          <div className="mt-1 truncate font-mono text-[10px] text-[#F59E0B]">
                            {c.ports}
                          </div>
                        )}

                        <div className="mt-2 flex flex-wrap gap-1">
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF542E]" />
                          ) : (
                            <>
                              {running ? (
                                <button
                                  onClick={() =>
                                    void handleAction('stop', c.id, c.name)
                                  }
                                  className="rounded bg-[#F59E0B]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#F59E0B]"
                                >
                                  Stop
                                </button>
                              ) : (
                                <button
                                  onClick={() =>
                                    void handleAction('start', c.id, c.name)
                                  }
                                  className="rounded bg-[#10B981]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#10B981]"
                                >
                                  Start
                                </button>
                              )}
                              <button
                                onClick={() =>
                                  void handleAction('restart', c.id, c.name)
                                }
                                title="Restart"
                                className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] hover:bg-white/10"
                              >
                                <RotateCw className="inline h-2.5 w-2.5" />
                              </button>
                              <button
                                onClick={() =>
                                  void handleAction('logs', c.id, c.name)
                                }
                                className="flex items-center gap-0.5 rounded bg-white/5 px-1.5 py-0.5 text-[10px] hover:bg-white/10"
                              >
                                <Terminal className="h-2.5 w-2.5" />
                                Logs
                              </button>
                              <button
                                onClick={() =>
                                  void handleAction('remove', c.id, c.name)
                                }
                                title="Kaldır"
                                className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-400"
                              >
                                <Trash2 className="inline h-2.5 w-2.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className={`rounded-xl border p-3 text-center text-[11px] ${cardCls} ${mutedCls}`}>
                  Container bulunamadı.
                </div>
              )}
            </div>

            {/* Images */}
            <div>
              <div className={`mb-1.5 px-1 text-[10px] font-extrabold uppercase tracking-wider ${mutedCls}`}>
                Images ({status?.images.length || 0})
              </div>
              {status?.images.length ? (
                <div className="space-y-1">
                  {status.images.map((img, i) => (
                    <div
                      key={`${img.id}-${i}`}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 ${cardCls}`}
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Box className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                        <span className="truncate font-mono text-[10px] font-semibold">
                          {img.repository}:{img.tag}
                        </span>
                      </div>
                      <span className={`shrink-0 text-[10px] ${mutedCls}`}>
                        {img.size}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={`rounded-xl border p-2.5 text-center text-[10px] ${cardCls} ${mutedCls}`}>
                  Image listesi boş.
                </div>
              )}
            </div>

            {/* Logs Drawer */}
            {logsText !== null && (
              <div className={`rounded-xl border p-2.5 ${cardCls}`}>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-bold text-[#FF542E]">Logs: {logsTitle}</span>
                  <button
                    onClick={() => setLogsText(null)}
                    className="opacity-60 hover:opacity-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded bg-black/30 p-2 font-mono text-[10px] text-[#10B981]">
                  {logsText}
                </pre>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
