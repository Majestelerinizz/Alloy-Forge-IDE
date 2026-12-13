import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Code2,
  FileText,
  Loader2,
  Play,
  Plus,
  Presentation,
  Save,
  Tag,
  TerminalSquare,
  Trash2,
} from 'lucide-react';
import type { PythonEnvInfo } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { MarkdownRenderer } from '../common/MarkdownRenderer';

interface NotebookOutput {
  output_type: string;
  text?: string | string[];
  ename?: string;
  evalue?: string;
  traceback?: string[];
  data?: Record<string, string | string[]>;
}

interface NotebookCell {
  cell_type: 'code' | 'markdown' | 'raw';
  source: string | string[];
  metadata?: {
    tags?: string[];
    slideshow?: { slide_type?: string };
    [key: string]: unknown;
  };
  execution_count?: number | null;
  outputs?: NotebookOutput[];
}

interface NotebookDoc {
  cells: NotebookCell[];
  metadata?: Record<string, unknown>;
  nbformat?: number;
  nbformat_minor?: number;
}

function joinSource(src: string | string[] | undefined): string {
  if (!src) return '';
  return Array.isArray(src) ? src.join('') : String(src);
}

function splitToSource(text: string): string[] {
  if (!text) return [];
  const lines = text.split('\n');
  return lines.map((l, idx) => (idx < lines.length - 1 ? `${l}\n` : l));
}

export function NotebookEditor({
  filePath,
  rawJson,
  onSwitchToRaw,
}: {
  filePath: string;
  rawJson: string;
  onSwitchToRaw: () => void;
}) {
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const workspacePath = useIdeStore((s) => s.workspacePath);
  const activePythonPath = useIdeStore((s) => s.activePythonPath);
  const setActivePythonPath = useIdeStore((s) => s.setActivePythonPath);
  const updateFileContentLocal = useIdeStore((s) => s.updateFileContentLocal);
  const saveFile = useIdeStore((s) => s.saveFile);
  const showToast = useIdeStore((s) => s.showToast);

  const [pythonEnvs, setPythonEnvs] = useState<PythonEnvInfo[]>([]);
  const [runningCellIdx, setRunningCellIdx] = useState<number | null>(null);
  const [runningAll, setRunningAll] = useState(false);
  const [newTagInput, setNewTagInput] = useState<Record<number, string>>({});
  const [execCounter, setExecCounter] = useState(1);

  const isDark = ideTheme === 'dark';

  const notebook = useMemo<NotebookDoc>(() => {
    try {
      const parsed = JSON.parse(rawJson) as NotebookDoc;
      if (parsed && Array.isArray(parsed.cells)) return parsed;
    } catch {
      // Fallback empty notebook
    }
    return {
      cells: [
        {
          cell_type: 'code',
          source: ['print("Alloy Jupyter Kernel Hazır!")\n'],
          metadata: {},
          execution_count: null,
          outputs: [],
        },
      ],
      nbformat: 4,
      nbformat_minor: 5,
    };
  }, [rawJson]);

  useEffect(() => {
    if (!workspacePath || !window.alloy?.devtools.summary) return;
    void window.alloy.devtools
      .summary(workspacePath)
      .then((res) => {
        setPythonEnvs(res.pythonEnvs || []);
        if (!activePythonPath && res.pythonEnvs[0]) {
          setActivePythonPath(res.pythonEnvs[0].path);
        }
      })
      .catch(() => {});
  }, [workspacePath, activePythonPath, setActivePythonPath]);

  const commitDoc = (nextDoc: NotebookDoc) => {
    updateFileContentLocal(filePath, JSON.stringify(nextDoc, null, 2) + '\n');
  };

  const updateCellSource = (idx: number, value: string) => {
    const nextCells = notebook.cells.map((c, i) =>
      i === idx ? { ...c, source: splitToSource(value) } : c
    );
    commitDoc({ ...notebook, cells: nextCells });
  };

  const addCell = (cellType: 'code' | 'markdown') => {
    const nextCell: NotebookCell = {
      cell_type: cellType,
      source: cellType === 'markdown' ? ['## Yeni Başlık\n'] : ['# Python kodu\n'],
      metadata: {},
      ...(cellType === 'code' ? { execution_count: null, outputs: [] } : {}),
    };
    commitDoc({ ...notebook, cells: [...notebook.cells, nextCell] });
  };

  const deleteCell = (idx: number) => {
    const nextCells = notebook.cells.filter((_, i) => i !== idx);
    commitDoc({ ...notebook, cells: nextCells });
  };

  const moveCell = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= notebook.cells.length) return;
    const next = [...notebook.cells];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    commitDoc({ ...notebook, cells: next });
  };

  const addCellTag = (idx: number, tag: string) => {
    const clean = tag.trim();
    if (!clean) return;
    const nextCells = notebook.cells.map((c, i) => {
      if (i !== idx) return c;
      const existing = c.metadata?.tags || [];
      if (existing.includes(clean)) return c;
      return {
        ...c,
        metadata: { ...(c.metadata || {}), tags: [...existing, clean] },
      };
    });
    commitDoc({ ...notebook, cells: nextCells });
    setNewTagInput((prev) => ({ ...prev, [idx]: '' }));
  };

  const removeCellTag = (idx: number, tag: string) => {
    const nextCells = notebook.cells.map((c, i) => {
      if (i !== idx) return c;
      const existing = (c.metadata?.tags || []).filter((t) => t !== tag);
      return {
        ...c,
        metadata: { ...(c.metadata || {}), tags: existing },
      };
    });
    commitDoc({ ...notebook, cells: nextCells });
  };

  const setSlideType = (idx: number, slideType: string) => {
    const nextCells = notebook.cells.map((c, i) => {
      if (i !== idx) return c;
      return {
        ...c,
        metadata: {
          ...(c.metadata || {}),
          slideshow: slideType ? { slide_type: slideType } : undefined,
        },
      };
    });
    commitDoc({ ...notebook, cells: nextCells });
  };

  const executeSingleCell = async (
    idx: number,
    docSnapshot: NotebookDoc
  ): Promise<NotebookDoc> => {
    const cell = docSnapshot.cells[idx];
    if (!cell || cell.cell_type !== 'code') return docSnapshot;

    const code = joinSource(cell.source);
    let outputs: NotebookOutput[] = [];

    if (!window.alloy?.devtools.runPython || !workspacePath) {
      outputs = [
        {
          output_type: 'stream',
          text: [
            '[Web Önizleme] Canlı Python hücresi çalıştırmak için Alloy IDE Desktop (.exe) uygulamasını kullanın.\n',
          ],
        },
      ];
    } else {
      const res = await window.alloy.devtools.runPython(
        workspacePath,
        code,
        activePythonPath || undefined
      );
      if (res.stdout) {
        outputs.push({ output_type: 'stream', text: [res.stdout] });
      }
      if (res.stderr) {
        outputs.push({
          output_type: 'error',
          ename: `Exit ${res.exitCode}`,
          evalue: res.stderr.split('\n')[0] || 'Python Hatası',
          traceback: [res.stderr],
        });
      }
      if (!res.stdout && !res.stderr) {
        outputs.push({
          output_type: 'stream',
          text: [`✓ Tamamlandı (${res.durationMs} ms)\n`],
        });
      }
    }

    const nextCount = execCounter;
    setExecCounter((c) => c + 1);
    const nextDoc: NotebookDoc = {
      ...docSnapshot,
      cells: docSnapshot.cells.map((c, i) =>
        i === idx ? { ...c, execution_count: nextCount, outputs } : c
      ),
    };
    commitDoc(nextDoc);
    return nextDoc;
  };

  const handleRunCell = async (idx: number) => {
    setRunningCellIdx(idx);
    try {
      await executeSingleCell(idx, notebook);
    } finally {
      setRunningCellIdx(null);
    }
  };

  const handleRunAll = async () => {
    setRunningAll(true);
    try {
      let current = notebook;
      for (let i = 0; i < current.cells.length; i++) {
        if (current.cells[i].cell_type === 'code') {
          setRunningCellIdx(i);
          current = await executeSingleCell(i, current);
        }
      }
      showToast('Tüm Python hücreleri çalıştırıldı.');
    } finally {
      setRunningCellIdx(null);
      setRunningAll(false);
    }
  };

  const borderCls = isDark ? 'border-[#262522]' : 'border-[#E6E4DD]';
  const cardCls = isDark
    ? 'border-[#262522] bg-[#161513] text-[#E7E5DF]'
    : 'border-[#E6E4DD] bg-white text-[#141413]';
  const mutedCls = isDark ? 'text-[#9C9990]' : 'text-[#57544F]';

  return (
    <div
      className={`flex h-full flex-col overflow-hidden text-xs ${
        isDark ? 'bg-[#111110] text-[#E7E5DF]' : 'bg-[#FAFAF7] text-[#141413]'
      }`}
    >
      {/* Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 ${borderCls} ${
          isDark ? 'bg-[#161513]' : 'bg-[#F3F2EC]'
        }`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => addCell('code')}
            className="flex items-center gap-1 rounded-lg border border-[#FF542E]/40 bg-[#FF542E]/10 px-2.5 py-1 font-bold text-[#FF542E] hover:bg-[#FF542E]/20"
          >
            <Plus className="h-3.5 w-3.5" />
            Code
          </button>
          <button
            onClick={() => addCell('markdown')}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold ${borderCls}`}
          >
            <FileText className="h-3.5 w-3.5 text-[#F59E0B]" />
            Markdown
          </button>
          <button
            disabled={runningAll}
            onClick={() => void handleRunAll()}
            className="flex items-center gap-1 rounded-lg bg-[#10B981] px-2.5 py-1 font-bold text-[#111110] hover:bg-[#34D399] disabled:opacity-50"
          >
            {runningAll ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current" />
            )}
            Tümünü Çalıştır
          </button>
          <button
            onClick={() => void saveFile(filePath)}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold ${borderCls}`}
          >
            <Save className="h-3.5 w-3.5 text-[#10B981]" />
            Kaydet
          </button>
        </div>

        <div className="flex items-center gap-2">
          {pythonEnvs.length > 0 && (
            <select
              value={activePythonPath}
              onChange={(e) => setActivePythonPath(e.target.value)}
              className={`max-w-[210px] truncate rounded-lg border px-2 py-1 text-[11px] font-semibold outline-none ${cardCls}`}
            >
              {pythonEnvs.map((env) => (
                <option key={env.path} value={env.path}>
                  {env.version} ({env.label})
                </option>
              ))}
            </select>
          )}
          <button
            onClick={onSwitchToRaw}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${borderCls}`}
          >
            <Code2 className="h-3.5 w-3.5 text-[#F59E0B]" />
            Ham JSON
          </button>
        </div>
      </div>

      {/* Cells */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {notebook.cells.map((cell, idx) => {
          const srcText = joinSource(cell.source);
          const tags = cell.metadata?.tags || [];
          const slideType = cell.metadata?.slideshow?.slide_type || '';
          const isRunning = runningCellIdx === idx;

          return (
            <div key={idx} className={`rounded-2xl border p-3 ${cardCls}`}>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                      cell.cell_type === 'code'
                        ? 'bg-[#FF542E]/15 text-[#FF542E]'
                        : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                    }`}
                  >
                    {cell.cell_type === 'code'
                      ? `[${cell.execution_count ?? ' '}] Python`
                      : 'Markdown'}
                  </span>

                  {/* Cell Tags */}
                  {tags.map((t) => (
                    <span
                      key={t}
                      className="flex items-center gap-1 rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-semibold text-[#10B981]"
                    >
                      <Tag className="h-2.5 w-2.5" />
                      {t}
                      <button
                        onClick={() => removeCellTag(idx, t)}
                        className="ml-0.5 opacity-70 hover:opacity-100"
                      >
                        ×
                      </button>
                    </span>
                  ))}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addCellTag(idx, newTagInput[idx] || '');
                    }}
                    className="inline-flex"
                  >
                    <input
                      value={newTagInput[idx] || ''}
                      onChange={(e) =>
                        setNewTagInput((prev) => ({
                          ...prev,
                          [idx]: e.target.value,
                        }))
                      }
                      placeholder="+ etiket"
                      className={`w-16 rounded border px-1.5 py-0.5 text-[10px] outline-none focus:w-24 ${borderCls} bg-transparent`}
                    />
                  </form>

                  {/* Slideshow Metadata */}
                  <div className={`flex items-center gap-1 text-[10px] ${mutedCls}`}>
                    <Presentation className="h-3 w-3" />
                    <select
                      value={slideType}
                      onChange={(e) => setSlideType(idx, e.target.value)}
                      className={`rounded border px-1 py-0.5 text-[10px] outline-none ${cardCls}`}
                    >
                      <option value="">Slide: -</option>
                      <option value="slide">Slide</option>
                      <option value="subslide">Subslide</option>
                      <option value="fragment">Fragment</option>
                      <option value="skip">Skip</option>
                      <option value="notes">Notes</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {cell.cell_type === 'code' && (
                    <button
                      disabled={isRunning}
                      onClick={() => void handleRunCell(idx)}
                      className="flex items-center gap-1 rounded-lg bg-[#FF542E] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#FF6845] disabled:opacity-50"
                    >
                      {isRunning ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Play className="h-3 w-3 fill-current" />
                      )}
                      Çalıştır
                    </button>
                  )}
                  <button
                    onClick={() => moveCell(idx, -1)}
                    title="Yukarı Taşı"
                    className="rounded p-1 opacity-70 hover:bg-white/10 hover:opacity-100"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => moveCell(idx, 1)}
                    title="Aşağı Taşı"
                    className="rounded p-1 opacity-70 hover:bg-white/10 hover:opacity-100"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => deleteCell(idx)}
                    title="Hücreyi Sil"
                    className="rounded p-1 text-rose-400 opacity-75 hover:bg-rose-500/15 hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <textarea
                value={srcText}
                onChange={(e) => updateCellSource(idx, e.target.value)}
                rows={Math.max(2, Math.min(14, srcText.split('\n').length))}
                spellCheck={false}
                className={`w-full resize-y rounded-xl border p-2.5 font-mono text-xs leading-relaxed outline-none ${
                  isDark
                    ? 'border-[#2E2D2A] bg-[#111110] text-[#E7E5DF] focus:border-[#FF542E]'
                    : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#141413] focus:border-[#FF542E]'
                }`}
              />

              {cell.cell_type === 'markdown' && srcText.trim() && (
                <div className={`mt-2 rounded-xl border p-3 ${borderCls}`}>
                  <MarkdownRenderer
                    content={srcText}
                    theme={isDark ? 'dark' : 'light'}
                  />
                </div>
              )}

              {cell.cell_type === 'code' &&
                cell.outputs &&
                cell.outputs.length > 0 && (
                  <div
                    className={`mt-2 space-y-1.5 rounded-xl border p-2.5 font-mono text-[11px] ${
                      isDark
                        ? 'border-[#262522] bg-[#111110]'
                        : 'border-[#E6E4DD] bg-[#F7F6F1]'
                    }`}
                  >
                    <div className={`flex items-center gap-1 text-[10px] font-bold uppercase ${mutedCls}`}>
                      <TerminalSquare className="h-3 w-3 text-[#10B981]" />
                      Çıktı
                    </div>
                    {cell.outputs.map((out, oIdx) => {
                      if (out.output_type === 'error') {
                        return (
                          <pre
                            key={oIdx}
                            className="overflow-x-auto whitespace-pre-wrap text-rose-400"
                          >
                            {out.traceback?.join('\n') || `${out.ename}: ${out.evalue}`}
                          </pre>
                        );
                      }
                      const txt = joinSource(out.text);
                      const htmlOut = out.data?.['text/html'];
                      const pngOut = out.data?.['image/png'];
                      return (
                        <div key={oIdx} className="space-y-1">
                          {txt && (
                            <pre className="overflow-x-auto whitespace-pre-wrap text-[#10B981]">
                              {txt}
                            </pre>
                          )}
                          {pngOut && (
                            <img
                              src={`data:image/png;base64,${joinSource(pngOut)}`}
                              alt="Notebook plot output"
                              className="max-h-80 rounded-lg border border-inherit"
                            />
                          )}
                          {htmlOut && !txt && (
                            <div className="text-[11px] opacity-85">
                              {joinSource(htmlOut).replace(/<[^>]+>/g, ' ').trim()}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
