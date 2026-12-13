import React, { useEffect, useState } from 'react';
import { Download, FileText, Loader2, RefreshCw } from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';

export function PdfViewerTab({ filePath }: { filePath: string }) {
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const workspacePath = useIdeStore((s) => s.workspacePath);

  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [sizeBytes, setSizeBytes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const isDark = ideTheme === 'dark';
  const fileName = filePath.split('/').pop() || filePath;

  useEffect(() => {
    let revokedUrl: string | null = null;
    let cancelled = false;

    const loadPdf = async () => {
      if (!workspacePath || !window.alloy?.fs.readFileBase64) {
        setError('PDF görüntüleyici yalnızca Masaüstü IDE yerel klasörlerinde çalışır.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await window.alloy.fs.readFileBase64(workspacePath, filePath);
        if (cancelled) return;
        const binary = atob(res.base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        revokedUrl = url;
        setSizeBytes(res.size);
        setBlobUrl(url);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'PDF yüklenemedi.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadPdf();

    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [workspacePath, filePath, reloadTick]);

  const formatSize = (bytes: number) => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${bytes} B`;
  };

  return (
    <div
      className={`flex h-full flex-col overflow-hidden text-xs ${
        isDark ? 'bg-[#111110] text-[#E7E5DF]' : 'bg-[#FAFAF7] text-[#141413]'
      }`}
    >
      <div
        className={`flex items-center justify-between border-b px-4 py-2 ${
          isDark ? 'border-[#262522] bg-[#161513]' : 'border-[#E6E4DD] bg-[#F3F2EC]'
        }`}
      >
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#FF542E]" />
          <span className="font-bold">{fileName}</span>
          {sizeBytes > 0 && (
            <span className="rounded bg-[#F59E0B]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#F59E0B]">
              {formatSize(sizeBytes)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setReloadTick((t) => t + 1)}
            className="flex items-center gap-1 rounded-lg border border-inherit px-2.5 py-1 text-[11px] font-semibold hover:bg-white/5"
          >
            <RefreshCw className="h-3 w-3" />
            Yenile
          </button>
          {blobUrl && (
            <a
              href={blobUrl}
              download={fileName}
              className="flex items-center gap-1 rounded-lg bg-[#FF542E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#FF6845]"
            >
              <Download className="h-3 w-3" />
              İndir
            </a>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {loading ? (
          <div className="flex h-full items-center justify-center gap-2 opacity-75">
            <Loader2 className="h-5 w-5 animate-spin text-[#FF542E]" />
            <span>PDF yükleniyor...</span>
          </div>
        ) : error ? (
          <div className="p-6 text-rose-400">{error}</div>
        ) : blobUrl ? (
          <iframe
            src={blobUrl}
            title={fileName}
            className="h-full w-full border-0 bg-[#1A1917]"
          />
        ) : null}
      </div>
    </div>
  );
}
