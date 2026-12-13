import React, { useEffect, useMemo, useState } from 'react';
import {
  Braces,
  ChevronDown,
  ChevronRight,
  FileCode2,
  FilePlus2,
  Folder,
  FolderOpen,
  GitCompare,
  History,
  ListTodo,
  RefreshCw,
  Replace,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type { LocalFileNode } from '../../../shared/types';
import { editorBridge } from '../../lib/editorBridge';
import { parseDocumentSymbols, type SymbolKind } from '../../lib/symbolParser';
import { detectLanguageFromPath, useIdeStore } from '../../store/useIdeStore';

function getFileColor(name: string): string {
  const lower = name.toLowerCase();
  if (lower === 'dockerfile' || lower.includes('compose')) return 'text-[#14B8A6]';
  if (lower.startsWith('.env')) return 'text-[#F59E0B]';
  if (lower.endsWith('.ipynb')) return 'text-[#FB923C]';
  if (lower.endsWith('.pdf')) return 'text-[#E11D48]';
  if (lower.endsWith('.csv') || lower.endsWith('.tsv')) return 'text-[#84CC16]';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'text-[#FF542E]';
  if (lower.endsWith('.css') || lower.endsWith('.icss')) return 'text-[#F59E0B]';
  if (lower.endsWith('.js') || lower.endsWith('.jsx')) return 'text-[#FBBF24]';
  if (lower.endsWith('.ts') || lower.endsWith('.tsx')) return 'text-[#FF7857]';
  if (lower.endsWith('.json')) return 'text-[#10B981]';
  if (lower.endsWith('.py')) return 'text-[#F59E0B]';
  if (lower.endsWith('.php')) return 'text-[#FF7857]';
  if (lower.endsWith('.dart')) return 'text-[#14B8A6]';
  if (lower.endsWith('.go')) return 'text-[#10B981]';
  if (lower.endsWith('.rb')) return 'text-[#E11D48]';
  if (lower.endsWith('.ps1')) return 'text-[#FB923C]';
  if (lower.endsWith('.yml') || lower.endsWith('.yaml')) return 'text-[#F59E0B]';
  return 'text-[#9C9990]';
}

function symbolBadge(kind: SymbolKind): { label: string; cls: string } {
  switch (kind) {
    case 'function':
      return { label: 'fn', cls: 'bg-[#FF542E]/15 text-[#FF542E]' };
    case 'class':
      return { label: 'C', cls: 'bg-[#F59E0B]/20 text-[#F59E0B]' };
    case 'interface':
      return { label: 'I', cls: 'bg-[#10B981]/20 text-[#10B981]' };
    case 'heading':
      return { label: 'H', cls: 'bg-[#F59E0B]/20 text-[#F59E0B]' };
    default:
      return { label: 'k', cls: 'bg-stone-500/20 text-stone-400' };
  }
}

export function DesktopExplorer() {
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const workspacePath = useIdeStore((s) => s.workspacePath);
  const localTree = useIdeStore((s) => s.localTree);
  const localFilesCache = useIdeStore((s) => s.localFilesCache);
  const projects = useIdeStore((s) => s.projects);
  const activeProjectId = useIdeStore((s) => s.activeProjectId);
  const activeFilePath = useIdeStore((s) => s.activeFilePath);
  const dirtyFiles = useIdeStore((s) => s.dirtyFiles);
  const localHistory = useIdeStore((s) => s.localHistory);
  const checkpoints = useIdeStore((s) => s.checkpoints);
  const desktopSidebarTab = useIdeStore((s) => s.desktopSidebarTab);

  const openFile = useIdeStore((s) => s.openFile);
  const createFile = useIdeStore((s) => s.createFile);
  const deleteFile = useIdeStore((s) => s.deleteFile);
  const refreshLocalTree = useIdeStore((s) => s.refreshLocalTree);
  const openLocalFolderDialog = useIdeStore((s) => s.openLocalFolderDialog);
  const replaceInFiles = useIdeStore((s) => s.replaceInFiles);
  const restoreFileHistory = useIdeStore((s) => s.restoreFileHistory);
  const rollbackCheckpoint = useIdeStore((s) => s.rollbackCheckpoint);
  const setPendingDiff = useIdeStore((s) => s.setPendingDiff);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [creating, setCreating] = useState(false);
  const [newPath, setNewPath] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<{ relativePath: string; line: number; preview: string }>
  >([]);
  const [outlineOpen, setOutlineOpen] = useState(true);
  const [timelineOpen, setTimelineOpen] = useState(true);
  const [todoOpen, setTodoOpen] = useState(false);
  const [todoHits, setTodoHits] = useState<
    Array<{ relativePath: string; line: number; preview: string; tag: 'TODO' | 'FIXME' }>
  >([]);
  const coreExtensions = useIdeStore((s) => s.coreExtensions);

  const scanTodoItems = async () => {
    const collected: Array<{
      relativePath: string;
      line: number;
      preview: string;
      tag: 'TODO' | 'FIXME';
    }> = [];
    if (workspacePath && window.alloy?.fs.searchInFolder) {
      const [todos, fixmes] = await Promise.all([
        window.alloy.fs.searchInFolder(workspacePath, 'TODO'),
        window.alloy.fs.searchInFolder(workspacePath, 'FIXME'),
      ]);
      for (const t of todos.slice(0, 35)) {
        collected.push({
          relativePath: t.relativePath,
          line: t.line,
          preview: t.preview,
          tag: 'TODO',
        });
      }
      for (const f of fixmes.slice(0, 25)) {
        collected.push({
          relativePath: f.relativePath,
          line: f.line,
          preview: f.preview,
          tag: 'FIXME',
        });
      }
    } else if (cloudProject) {
      for (const file of cloudProject.files) {
        const lines = file.content.split(/\r?\n/);
        lines.forEach((l, i) => {
          if (/\bTODO\b/i.test(l) || /\bFIXME\b/i.test(l)) {
            collected.push({
              relativePath: file.path,
              line: i + 1,
              preview: l.trim().slice(0, 140),
              tag: /\bFIXME\b/i.test(l) ? 'FIXME' : 'TODO',
            });
          }
        });
      }
    }
    setTodoHits(collected.slice(0, 50));
  };

  useEffect(() => {
    if (coreExtensions['alloy.todo-tree'] && todoOpen) {
      void scanTodoItems();
    }
  }, [coreExtensions, todoOpen, workspacePath, activeProjectId]);

  const isDark = ideTheme === 'dark';
  const cloudProject = projects.find((p) => p.id === activeProjectId);
  const isLocal = Boolean(workspacePath);
  const folderName = workspacePath
    ? workspacePath.split(/[/\\]/).pop()
    : cloudProject?.name || 'Çalışma Alanı';

  const activeContent = isLocal
    ? activeFilePath
      ? localFilesCache[activeFilePath] ?? ''
      : ''
    : cloudProject?.files.find((f) => f.path === activeFilePath)?.content ?? '';

  const activeLanguage = activeFilePath
    ? detectLanguageFromPath(activeFilePath)
    : 'plaintext';

  const symbols = useMemo(
    () => parseDocumentSymbols(activeContent, activeLanguage),
    [activeContent, activeLanguage]
  );

  const activeFileHistory = activeFilePath
    ? localHistory[activeFilePath] || []
    : [];

  const shellCls = isDark
    ? 'border-[#262522] bg-[#141311] text-[#E7E5DF]'
    : 'border-[#E6E4DD] bg-[#F7F6F1] text-[#141413]';
  const mutedCls = isDark ? 'text-[#9C9990]' : 'text-[#57544F]';
  const inputCls = isDark
    ? 'border-[#2E2D2A] bg-[#111110] text-white focus:border-[#FF542E]'
    : 'border-[#D9D7CE] bg-white text-[#141413] focus:border-[#FF542E]';
  const rowHover = isDark ? 'hover:bg-white/5' : 'hover:bg-black/5';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPath.trim()) return;
    await createFile(newPath.trim(), '');
    setNewPath('');
    setCreating(false);
  };

  const handleSearch = async (q: string) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    if (workspacePath && window.alloy) {
      const hits = await window.alloy.fs.searchInFolder(workspacePath, q);
      setSearchResults(hits);
      return;
    }
    const lower = q.toLowerCase();
    const hits: Array<{ relativePath: string; line: number; preview: string }> = [];
    for (const f of cloudProject?.files || []) {
      f.content.split(/\r?\n/).forEach((line, idx) => {
        if (line.toLowerCase().includes(lower)) {
          hits.push({ relativePath: f.path, line: idx + 1, preview: line.trim() });
        }
      });
    }
    setSearchResults(hits.slice(0, 60));
  };

  const handleReplaceAll = async () => {
    if (!searchQuery.trim()) return;
    await replaceInFiles(searchQuery, replaceQuery);
    await handleSearch(searchQuery);
  };

  const jumpTo = async (filePath: string, line: number) => {
    await openFile(filePath);
    setTimeout(() => editorBridge.revealLine(line), 60);
  };

  const renderLocalNode = (node: LocalFileNode, depth = 0) => {
    if (node.isDirectory) {
      const isOpen = Boolean(expanded[node.relativePath]);
      return (
        <div key={node.relativePath}>
          <button
            onClick={() =>
              setExpanded((s) => ({
                ...s,
                [node.relativePath]: !isOpen,
              }))
            }
            style={{ paddingLeft: `${8 + depth * 12}px` }}
            className={`flex w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left text-xs ${rowHover}`}
          >
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
            )}
            {isOpen ? (
              <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
            ) : (
              <Folder className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
            )}
            <span className="truncate">{node.name}</span>
          </button>
          {isOpen && node.children?.map((c) => renderLocalNode(c, depth + 1))}
        </div>
      );
    }

    const isActive = activeFilePath === node.relativePath;
    const isDirty = Boolean(dirtyFiles[node.relativePath]);
    return (
      <div
        key={node.relativePath}
        style={{ paddingLeft: `${16 + depth * 12}px` }}
        className={`group flex items-center justify-between rounded-md py-1 pr-1.5 text-xs ${
          isActive
            ? 'bg-[#FF542E]/15 font-semibold text-[#FF542E]'
            : rowHover
        }`}
      >
        <button
          onClick={() => void openFile(node.relativePath)}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          <FileCode2 className={`h-3.5 w-3.5 shrink-0 ${getFileColor(node.name)}`} />
          <span className="truncate">{node.name}</span>
          {isDirty && <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />}
        </button>
        <button
          onClick={() => void deleteFile(node.relativePath)}
          title="Sil"
          className="hidden rounded p-0.5 text-[#78756E] hover:text-rose-400 group-hover:block"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    );
  };

  if (desktopSidebarTab === 'search') {
    return (
      <div className={`flex h-full w-64 shrink-0 flex-col border-r p-2.5 text-xs ${shellCls}`}>
        <div className={`mb-2 text-[11px] font-bold uppercase tracking-wider ${mutedCls}`}>
          Ara &amp; Değiştir (Find in Files)
        </div>
        <div className="space-y-1.5">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 opacity-50" />
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => void handleSearch(e.target.value)}
              placeholder="Kod veya sembol ara..."
              className={`w-full rounded-lg border py-1.5 pl-8 pr-2 text-xs outline-none ${inputCls}`}
            />
          </div>
          <div className="flex gap-1">
            <div className="relative flex-1">
              <Replace className="absolute left-2.5 top-2 h-3.5 w-3.5 opacity-50" />
              <input
                value={replaceQuery}
                onChange={(e) => setReplaceQuery(e.target.value)}
                placeholder="Bununla değiştir..."
                className={`w-full rounded-lg border py-1.5 pl-8 pr-2 text-xs outline-none ${inputCls}`}
              />
            </div>
            <button
              type="button"
              onClick={() => void handleReplaceAll()}
              disabled={!searchQuery.trim()}
              title="Tümünde Değiştir"
              className="rounded-lg bg-[#FF542E] px-2.5 text-[11px] font-bold text-white disabled:opacity-40"
            >
              Tümü
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex-1 space-y-1 overflow-y-auto">
          {searchResults.map((m, i) => (
            <button
              key={`${m.relativePath}-${m.line}-${i}`}
              onClick={() => void jumpTo(m.relativePath, m.line)}
              className={`w-full rounded-lg border p-2 text-left transition ${
                isDark
                  ? 'border-[#262522] bg-[#1A1917] hover:border-[#FF542E]/50'
                  : 'border-[#E6E4DD] bg-white hover:border-[#FF542E]/50'
              }`}
            >
              <div className="flex justify-between text-[11px] font-semibold text-[#FF542E]">
                <span className="truncate">{m.relativePath}</span>
                <span className={mutedCls}>:{m.line}</span>
              </div>
              <div className={`mt-0.5 truncate font-mono text-[11px] ${mutedCls}`}>
                {m.preview}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-full w-64 shrink-0 flex-col border-r text-xs ${shellCls}`}>
      <div
        className={`flex items-center justify-between border-b px-3 py-2 ${
          isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'
        }`}
      >
        <span className="truncate text-[11px] font-bold uppercase tracking-wider">
          {folderName}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCreating((v) => !v)}
            title="Yeni Dosya"
            className={`rounded p-1 ${rowHover}`}
          >
            <FilePlus2 className="h-3.5 w-3.5 text-[#FF542E]" />
          </button>
          {isLocal && (
            <button
              onClick={() => void refreshLocalTree()}
              title="Yenile"
              className={`rounded p-1 ${rowHover}`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {creating && (
        <form
          onSubmit={handleCreate}
          className={`border-b p-2 ${isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'}`}
        >
          <input
            autoFocus
            value={newPath}
            onChange={(e) => setNewPath(e.target.value)}
            placeholder="örn: src/utils.ts"
            className={`w-full rounded-lg border px-2.5 py-1 text-xs outline-none ${inputCls}`}
          />
        </form>
      )}

      {/* File Tree */}
      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-1.5">
        {isLocal ? (
          localTree.map((n) => renderLocalNode(n))
        ) : cloudProject ? (
          cloudProject.files.map((f) => (
            <button
              key={f.path}
              onClick={() => void openFile(f.path)}
              className={`flex w-full items-center gap-1.5 rounded-md px-2.5 py-1 text-left ${
                activeFilePath === f.path
                  ? 'bg-[#FF542E]/15 font-semibold text-[#FF542E]'
                  : rowHover
              }`}
            >
              <FileCode2 className={`h-3.5 w-3.5 shrink-0 ${getFileColor(f.path)}`} />
              <span className="truncate">{f.path}</span>
            </button>
          ))
        ) : (
          <div className={`p-3 ${mutedCls}`}>
            {isDesktop && (
              <button
                onClick={() => void openLocalFolderDialog()}
                className="w-full rounded-xl bg-[#FF542E] py-2 font-bold text-white"
              >
                Klasör Aç
              </button>
            )}
          </div>
        )}
      </div>

      {/* Collapsible OUTLINE panel (Screenshot #8) */}
      <div className={`border-t ${isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'}`}>
        <button
          onClick={() => setOutlineOpen((v) => !v)}
          className={`flex w-full items-center justify-between px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider ${rowHover}`}
        >
          <span className="flex items-center gap-1.5">
            {outlineOpen ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            <Braces className="h-3 w-3 text-[#F59E0B]" />
            Outline
          </span>
          <span className={mutedCls}>{symbols.length}</span>
        </button>

        {outlineOpen && (
          <div className="max-h-36 overflow-y-auto px-2 pb-2">
            {!activeFilePath ? (
              <div className={`px-1 py-1 text-[11px] ${mutedCls}`}>
                Aktif dosya yok.
              </div>
            ) : symbols.length === 0 ? (
              <div className={`px-1 py-1 text-[11px] ${mutedCls}`}>
                No symbols found in &apos;{activeFilePath.split('/').pop()}&apos;
              </div>
            ) : (
              <div className="space-y-0.5">
                {symbols.map((sym, idx) => {
                  const badge = symbolBadge(sym.kind);
                  return (
                    <button
                      key={`${sym.name}-${sym.line}-${idx}`}
                      onClick={() => editorBridge.revealLine(sym.line)}
                      className={`flex w-full items-center justify-between rounded px-1.5 py-0.5 text-left text-[11px] ${rowHover}`}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded font-mono text-[9px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <span className="truncate">{sym.name}</span>
                      </span>
                      <span className={`font-mono text-[10px] ${mutedCls}`}>
                        :{sym.line}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Collapsible TIMELINE panel (Screenshot #9) */}
      <div className={`border-t ${isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'}`}>
        <button
          onClick={() => setTimelineOpen((v) => !v)}
          className={`flex w-full items-center justify-between px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider ${rowHover}`}
        >
          <span className="flex items-center gap-1.5">
            {timelineOpen ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            <History className="h-3 w-3 text-[#10B981]" />
            Timeline
          </span>
          <span className={mutedCls}>
            {activeFileHistory.length + checkpoints.length}
          </span>
        </button>

        {timelineOpen && (
          <div className="max-h-36 space-y-1 overflow-y-auto px-2 pb-2">
            {activeFileHistory.length === 0 && checkpoints.length === 0 ? (
              <div className={`px-1 py-1 text-[11px] leading-snug ${mutedCls}`}>
                Local History kaydedilen değişiklikleri ve Shadow Checkpoints izlerini burada gösterir.
              </div>
            ) : (
              <>
                {activeFileHistory.map((h) => (
                  <div
                    key={h.id}
                    className={`flex items-center justify-between rounded px-1.5 py-1 text-[11px] ${rowHover}`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{h.label}</div>
                      <div className={`text-[10px] ${mutedCls}`}>
                        {new Date(h.timestamp).toLocaleTimeString('tr-TR')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {activeFilePath && (
                        <button
                          onClick={() =>
                            setPendingDiff({
                              path: activeFilePath,
                              action: 'update',
                              content: h.content,
                            })
                          }
                          title="Diff Karşılaştır"
                          className={`rounded p-1 ${mutedCls} hover:text-[#F59E0B]`}
                        >
                          <GitCompare className="h-3 w-3" />
                        </button>
                      )}
                      {activeFilePath && (
                        <button
                          onClick={() => restoreFileHistory(activeFilePath, h.content)}
                          title="Bu Sürüme Dön"
                          className={`rounded p-1 ${mutedCls} hover:text-[#10B981]`}
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {checkpoints.slice(0, 4).map((cp) => (
                  <div
                    key={cp.id}
                    className={`flex items-center justify-between rounded px-1.5 py-1 text-[11px] ${rowHover}`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium text-[#F59E0B]">
                        {cp.label}
                      </div>
                      <div className={`text-[10px] ${mutedCls}`}>
                        Shadow Snapshot
                      </div>
                    </div>
                    <button
                      onClick={() => void rollbackCheckpoint(cp.id)}
                      title="Checkpoint Geri Yükle"
                      className="rounded px-1.5 py-0.5 text-[10px] font-bold text-[#10B981] hover:bg-[#10B981]/15"
                    >
                      Geri Al
                    </button>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Collapsible TODO TREE panel (Native gruntfuggly.todo-tree engine) */}
      {coreExtensions['alloy.todo-tree'] && desktopSidebarTab === 'explorer' && (
        <div className={`border-t ${isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'}`}>
          <div className="flex items-center justify-between px-2.5 py-1.5">
            <button
              onClick={() => setTodoOpen((v) => !v)}
              className="flex flex-1 items-center gap-1.5 text-left text-[10px] font-bold uppercase tracking-wider"
            >
              {todoOpen ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
              <ListTodo className="h-3 w-3 text-[#FF542E]" />
              TODO Tree
            </button>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setTodoOpen(true);
                  void scanTodoItems();
                }}
                title="TODO/FIXME Tara"
                className={`rounded p-0.5 ${mutedCls} hover:text-[#FF542E]`}
              >
                <RefreshCw className="h-2.5 w-2.5" />
              </button>
              <span className={mutedCls}>{todoHits.length}</span>
            </div>
          </div>

          {todoOpen && (
            <div className="max-h-36 space-y-1 overflow-y-auto px-2 pb-2">
              {todoHits.length === 0 ? (
                <div className={`px-1 py-1 text-[11px] ${mutedCls}`}>
                  Projede TODO / FIXME bulunmadı.
                </div>
              ) : (
                todoHits.map((hit, idx) => (
                  <button
                    key={`${hit.relativePath}-${hit.line}-${idx}`}
                    onClick={() =>
                      void openFile(hit.relativePath).then(() =>
                        setTimeout(() => editorBridge.revealLine(hit.line), 60)
                      )
                    }
                    className={`w-full rounded px-1.5 py-1 text-left text-[11px] ${rowHover}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`rounded px-1 text-[9px] font-bold ${
                          hit.tag === 'FIXME'
                            ? 'bg-rose-500/20 text-rose-400'
                            : 'bg-[#F59E0B]/20 text-[#F59E0B]'
                        }`}
                      >
                        {hit.tag}
                      </span>
                      <span className={`truncate font-mono text-[10px] ${mutedCls}`}>
                        {hit.relativePath.split('/').pop()}:{hit.line}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-[10px] opacity-80">
                      {hit.preview}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
