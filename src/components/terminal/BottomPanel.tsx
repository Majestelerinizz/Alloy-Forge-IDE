import React, { useMemo, useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';

export function BottomPanel() {
  const bottomTab = useIdeStore((s) => s.bottomTab);
  const consoleLogs = useIdeStore((s) => s.consoleLogs);
  const projects = useIdeStore((s) => s.projects);
  const activeProjectId = useIdeStore((s) => s.activeProjectId);
  const providers = useIdeStore((s) => s.providers);

  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const clearConsoleLogs = useIdeStore((s) => s.clearConsoleLogs);
  const createFile = useIdeStore((s) => s.createFile);
  const deleteFile = useIdeStore((s) => s.deleteFile);
  const openFile = useIdeStore((s) => s.openFile);
  const exportProjectZip = useIdeStore((s) => s.exportProjectZip);

  const [cmdInput, setCmdInput] = useState('');
  const [termLines, setTermLines] = useState<string[]>([
    'Alloy Cloud Terminal v1.0 · Komutlar için `help` yazın.',
  ]);

  const project = projects.find((p) => p.id === activeProjectId);
  const files = project?.files || [];

  const problems = useMemo(() => {
    const list: Array<{ path: string; msg: string }> = [];
    for (const f of files) {
      if (f.path.endsWith('.json')) {
        try {
          JSON.parse(f.content);
        } catch (err) {
          list.push({
            path: f.path,
            msg: `JSON sözdizimi hatası: ${err instanceof Error ? err.message : 'Geçersiz JSON'}`,
          });
        }
      }
      if (!f.content.trim()) {
        list.push({ path: f.path, msg: 'Dosya içeriği boş.' });
      }
    }
    return list;
  }, [files]);

  const runCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = cmdInput.trim();
    if (!raw) return;
    setCmdInput('');

    const [cmd, ...args] = raw.split(/\s+/);
    const arg = args.join(' ');
    const pushOut = (...lines: string[]) =>
      setTermLines((prev) => [...prev.slice(-120), `$ ${raw}`, ...lines]);

    switch (cmd.toLowerCase()) {
      case 'help':
        pushOut(
          'Kullanılabilir Cloud Komutlar:',
          '  ls / tree       -> Proje dosyalarını listele',
          '  cat <dosya>     -> Dosya içeriğini yazdır',
          '  touch <dosya>   -> Yeni dosya oluştur',
          '  rm <dosya>      -> Dosyayı sil',
          '  search <metin>  -> Kod içinde ara',
          '  stats           -> Proje boyut & satır istatistikleri',
          '  providers       -> AI Gateway sağlayıcı durumları',
          '  export          -> Projeyi ZIP olarak indir',
          '  clear           -> Terminali temizle'
        );
        break;
      case 'ls':
      case 'tree':
        pushOut(
          files.length
            ? files.map((f) => `  ${f.path} (${f.content.length} byte)`).join('\n')
            : '  (Proje boş)'
        );
        break;
      case 'cat': {
        const target = files.find((f) => f.path === arg);
        if (!target) {
          pushOut(`Hata: "${arg}" bulunamadı.`);
        } else {
          openFile(target.path);
          pushOut(target.content.slice(0, 1000));
        }
        break;
      }
      case 'touch':
        if (!arg) {
          pushOut('Kullanım: touch <dosya_yolu>');
        } else {
          await createFile(arg, '');
          pushOut(`Oluşturuldu: ${arg}`);
        }
        break;
      case 'rm':
        if (!arg) {
          pushOut('Kullanım: rm <dosya_yolu>');
        } else {
          await deleteFile(arg);
          pushOut(`Silindi: ${arg}`);
        }
        break;
      case 'search': {
        if (!arg) {
          pushOut('Kullanım: search <kelime>');
          break;
        }
        const hits = files
          .filter((f) => f.content.toLowerCase().includes(arg.toLowerCase()))
          .map((f) => `  • ${f.path}`);
        pushOut(hits.length ? hits.join('\n') : 'Eşleşme bulunamadı.');
        break;
      }
      case 'stats': {
        const lines = files.reduce(
          (acc, f) => acc + f.content.split(/\r?\n/).length,
          0
        );
        pushOut(`Proje: ${project?.name || '-'} · ${files.length} dosya · ${lines} satır`);
        break;
      }
      case 'providers':
        pushOut(
          providers
            .map(
              (p) =>
                `  ${p.name}: ${
                  p.configured ? 'Canlı' : p.viaOpenRouter ? 'OpenRouter' : 'Sandbox'
                }`
            )
            .join('\n')
        );
        break;
      case 'export':
        await exportProjectZip();
        pushOut('ZIP indiriliyor...');
        break;
      case 'clear':
        setTermLines([]);
        break;
      default:
        pushOut(`Bilinmeyen komut: "${cmd}". Yardım için "help" yazın.`);
    }
  };

  return (
    <div className="flex h-44 shrink-0 flex-col border-t border-slate-800/90 bg-[#090C12] text-xs">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-3 py-1.5">
        <div className="flex items-center gap-1">
          {[
            { id: 'console', label: `Konsol (${consoleLogs.length})` },
            { id: 'terminal', label: 'Cloud Terminal' },
            { id: 'problems', label: `Sorunlar (${problems.length})` },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() =>
                setUiFlags({ bottomTab: t.id as 'console' | 'terminal' | 'problems' })
              }
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                bottomTab === t.id
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {bottomTab === 'console' && (
          <button
            onClick={clearConsoleLogs}
            className="flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <Trash2 className="h-3 w-3" />
            Temizle
          </button>
        )}
      </div>

      {bottomTab === 'console' && (
        <div className="flex-1 space-y-1 overflow-y-auto p-2.5 font-mono text-[11px]">
          {consoleLogs.length === 0 ? (
            <div className="text-slate-500">
              Canlı önizleme console.log / hata çıktıları burada görünür.
            </div>
          ) : (
            consoleLogs.map((log) => (
              <div
                key={log.id}
                className={`flex gap-2 border-b border-slate-900 pb-0.5 ${
                  log.level === 'error'
                    ? 'text-rose-300'
                    : log.level === 'warn'
                      ? 'text-amber-300'
                      : 'text-slate-300'
                }`}
              >
                <span className="shrink-0 text-slate-600">[{log.time}]</span>
                <span className="break-all">{log.message}</span>
              </div>
            ))
          )}
        </div>
      )}

      {bottomTab === 'terminal' && (
        <div className="flex flex-1 flex-col overflow-hidden p-2.5 font-mono text-[11px]">
          <div className="flex-1 space-y-1 overflow-y-auto whitespace-pre-wrap text-slate-300">
            {termLines.map((line, i) => (
              <div key={i}>{line}</div>
            ))}
          </div>
          <form onSubmit={runCommand} className="mt-1.5 flex items-center gap-2 border-t border-slate-800/80 pt-1.5">
            <span className="font-bold text-sky-400">alloy@cloud:~$</span>
            <input
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder="Komut yaz (help, ls, stats, providers...)"
              className="flex-1 bg-transparent text-slate-100 outline-none placeholder:text-slate-600"
            />
          </form>
        </div>
      )}

      {bottomTab === 'problems' && (
        <div className="flex-1 space-y-1 overflow-y-auto p-2.5 text-xs">
          {problems.length === 0 ? (
            <div className="text-emerald-400">Harika! Dosyalarda tespit edilen sözdizimi sorunu yok.</div>
          ) : (
            problems.map((p, idx) => (
              <button
                key={idx}
                onClick={() => openFile(p.path)}
                className="flex w-full items-center gap-2 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-left text-amber-200 hover:bg-amber-500/15"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span className="font-mono font-semibold">{p.path}:</span>
                <span>{p.msg}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
