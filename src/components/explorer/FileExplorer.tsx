import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FilePlus2,
  Folder,
  FolderOpen,
  Search,
  Trash2,
} from 'lucide-react';
import type { ProjectFile } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';

interface TreeNode {
  name: string;
  path: string;
  isFolder: boolean;
  children: TreeNode[];
}

function buildTree(files: ProjectFile[]): TreeNode[] {
  const root: TreeNode[] = [];
  for (const file of files) {
    const parts = file.path.split('/');
    let current = root;
    let accPath = '';
    parts.forEach((part, idx) => {
      accPath = accPath ? `${accPath}/${part}` : part;
      const isLast = idx === parts.length - 1;
      let node = current.find((n) => n.name === part && n.isFolder === !isLast);
      if (!node) {
        node = {
          name: part,
          path: accPath,
          isFolder: !isLast,
          children: [],
        };
        current.push(node);
      }
      current = node.children;
    });
  }
  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(root);
  return root;
}

function getFileColor(name: string): string {
  if (name.endsWith('.html')) return 'text-orange-400';
  if (name.endsWith('.css')) return 'text-sky-400';
  if (name.endsWith('.js') || name.endsWith('.jsx')) return 'text-amber-300';
  if (name.endsWith('.ts') || name.endsWith('.tsx')) return 'text-blue-400';
  if (name.endsWith('.json')) return 'text-emerald-300';
  return 'text-slate-400';
}

export function FileExplorer() {
  const projects = useIdeStore((s) => s.projects);
  const activeProjectId = useIdeStore((s) => s.activeProjectId);
  const activeFilePath = useIdeStore((s) => s.activeFilePath);
  const dirtyFiles = useIdeStore((s) => s.dirtyFiles);
  const sidebarTab = useIdeStore((s) => s.sidebarTab);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const openFile = useIdeStore((s) => s.openFile);
  const createFile = useIdeStore((s) => s.createFile);
  const deleteFile = useIdeStore((s) => s.deleteFile);

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [creating, setCreating] = useState(false);
  const [newPath, setNewPath] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const project = projects.find((p) => p.id === activeProjectId);
  const files = project?.files || [];
  const tree = useMemo(() => buildTree(files), [files]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{ path: string; line: number; text: string }> = [];
    for (const f of files) {
      const lines = f.content.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (line.toLowerCase().includes(q)) {
          results.push({ path: f.path, line: idx + 1, text: line.trim() });
        }
      });
    }
    return results.slice(0, 60);
  }, [files, searchQuery]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPath.trim()) return;
    await createFile(newPath.trim(), '');
    setNewPath('');
    setCreating(false);
  };

  const renderNode = (node: TreeNode, depth = 0) => {
    const isOpen = expanded[node.path] !== false;
    if (node.isFolder) {
      return (
        <div key={node.path}>
          <button
            onClick={() =>
              setExpanded((s) => ({ ...s, [node.path]: !isOpen }))
            }
            style={{ paddingLeft: `${8 + depth * 12}px` }}
            className="flex w-full items-center gap-1.5 rounded-md py-1 pr-2 text-left text-xs text-slate-300 hover:bg-slate-800/60"
          >
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
            )}
            {isOpen ? (
              <FolderOpen className="h-3.5 w-3.5 text-sky-400/80" />
            ) : (
              <Folder className="h-3.5 w-3.5 text-sky-400/80" />
            )}
            <span className="truncate">{node.name}</span>
          </button>
          {isOpen && node.children.map((c) => renderNode(c, depth + 1))}
        </div>
      );
    }

    const isActive = activeFilePath === node.path;
    const isDirty = Boolean(dirtyFiles[node.path]);
    return (
      <div
        key={node.path}
        style={{ paddingLeft: `${12 + depth * 12}px` }}
        className={`group flex items-center justify-between rounded-md py-1 pr-1.5 text-xs ${
          isActive
            ? 'bg-sky-500/15 text-sky-200'
            : 'text-slate-300 hover:bg-slate-800/60'
        }`}
      >
        <button
          onClick={() => openFile(node.path)}
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
        >
          <FileCode2 className={`h-3.5 w-3.5 shrink-0 ${getFileColor(node.name)}`} />
          <span className="truncate">{node.name}</span>
          {isDirty && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
        </button>
        <button
          onClick={() => deleteFile(node.path)}
          title="Dosyayı Sil"
          className="hidden rounded p-0.5 text-slate-500 hover:bg-slate-700 hover:text-rose-300 group-hover:block"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    );
  };

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-slate-800/90 bg-[#0B0E14]">
      <div className="flex items-center justify-between border-b border-slate-800/80 px-2.5 py-2">
        <div className="flex gap-1 text-[11px] font-medium">
          <button
            onClick={() => setUiFlags({ sidebarTab: 'explorer' })}
            className={`rounded-md px-2 py-1 ${
              sidebarTab === 'explorer'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Dosyalar
          </button>
          <button
            onClick={() => setUiFlags({ sidebarTab: 'search' })}
            className={`rounded-md px-2 py-1 ${
              sidebarTab === 'search'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Ara
          </button>
        </div>

        <button
          onClick={() => setCreating((v) => !v)}
          title="Yeni Dosya Oluştur"
          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {creating && (
        <form onSubmit={handleCreate} className="border-b border-slate-800 p-2">
          <input
            autoFocus
            value={newPath}
            onChange={(e) => setNewPath(e.target.value)}
            placeholder="örn: components/Card.jsx"
            className="w-full rounded-lg border border-sky-500/40 bg-slate-900 px-2.5 py-1 text-xs text-white outline-none"
          />
        </form>
      )}

      {sidebarTab === 'explorer' ? (
        <div className="flex-1 space-y-0.5 overflow-y-auto p-1.5">
          {tree.length === 0 ? (
            <div className="p-3 text-xs text-slate-500">Dosya bulunmuyor.</div>
          ) : (
            tree.map((n) => renderNode(n))
          )}
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden p-2">
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kod içinde ara..."
              className="w-full rounded-lg border border-slate-800 bg-slate-900 py-1.5 pl-8 pr-2 text-xs text-white outline-none focus:border-sky-400"
            />
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto">
            {searchMatches.map((m, idx) => (
              <button
                key={`${m.path}-${m.line}-${idx}`}
                onClick={() => openFile(m.path)}
                className="w-full rounded-lg border border-slate-800/70 bg-slate-900/50 p-2 text-left hover:border-sky-500/40"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-sky-300">
                  <span className="truncate">{m.path}</span>
                  <span className="text-slate-500">:{m.line}</span>
                </div>
                <div className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                  {m.text}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
