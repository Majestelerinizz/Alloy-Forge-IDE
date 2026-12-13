import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Laptop,
  RefreshCw,
  Smartphone,
  Tablet,
} from 'lucide-react';
import { buildPreviewHtml } from '../../lib/previewBundler';
import { useIdeStore } from '../../store/useIdeStore';

export function LivePreview() {
  const projects = useIdeStore((s) => s.projects);
  const activeProjectId = useIdeStore((s) => s.activeProjectId);
  const addConsoleLog = useIdeStore((s) => s.addConsoleLog);

  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [refreshKey, setRefreshKey] = useState(0);

  const project = projects.find((p) => p.id === activeProjectId);
  const srcDoc = useMemo(
    () => buildPreviewHtml(project?.files || []),
    [project?.files]
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'alloy-console') {
        const lvl = event.data.level;
        const safeLevel =
          lvl === 'warn' || lvl === 'error' || lvl === 'info' ? lvl : 'log';
        addConsoleLog({
          level: safeLevel,
          message: String(event.data.message || ''),
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [addConsoleLog]);

  const widthClass =
    viewport === 'mobile'
      ? 'w-[375px]'
      : viewport === 'tablet'
        ? 'w-[768px]'
        : 'w-full';

  const openNewTab = () => {
    const blob = new Blob([srcDoc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col border-l border-slate-800/90 bg-[#090B10]">
      <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#0C1018] px-3 py-1.5 text-xs">
        <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#090B10] px-2.5 py-1 text-[11px] text-slate-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span>alloy.preview/live</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setViewport('desktop')}
            title="Masaüstü"
            className={`rounded p-1 ${
              viewport === 'desktop' ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Laptop className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setViewport('tablet')}
            title="Tablet"
            className={`rounded p-1 ${
              viewport === 'tablet' ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Tablet className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setViewport('mobile')}
            title="Mobil"
            className={`rounded p-1 ${
              viewport === 'mobile' ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setRefreshKey((k) => k + 1)}
            title="Yenile"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={openNewTab}
            title="Yeni Sekmede Aç"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 items-stretch justify-center overflow-auto bg-[#06080C] p-2">
        <iframe
          key={refreshKey}
          title="Alloy Live Preview"
          srcDoc={srcDoc}
          sandbox="allow-scripts allow-modals"
          className={`${widthClass} h-full rounded-xl border border-slate-800/80 bg-[#090B10] shadow-inner transition-all`}
        />
      </div>
    </div>
  );
}
