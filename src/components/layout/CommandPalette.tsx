import React, { useEffect, useMemo, useState } from 'react';
import {
  Blocks,
  FileCode2,
  FolderOpen,
  KeyRound,
  Search,
  Sparkles,
  Swords,
  Terminal,
  Upload,
  Workflow,
} from 'lucide-react';
import type { LocalFileNode } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';

function flattenTreeFiles(nodes: LocalFileNode[], acc: string[] = []): string[] {
  for (const n of nodes) {
    if (n.isDirectory && n.children) {
      flattenTreeFiles(n.children, acc);
    } else if (!n.isDirectory) {
      acc.push(n.relativePath);
    }
    if (acc.length >= 250) break;
  }
  return acc;
}

export function CommandPalette() {
  const showCommandPalette = useIdeStore((s) => s.showCommandPalette);
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const localTree = useIdeStore((s) => s.localTree);
  const projects = useIdeStore((s) => s.projects);
  const activeProjectId = useIdeStore((s) => s.activeProjectId);
  const showTerminal = useIdeStore((s) => s.showTerminal);

  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const openFile = useIdeStore((s) => s.openFile);
  const openLocalFolderDialog = useIdeStore((s) => s.openLocalFolderDialog);
  const installVsixFromDialog = useIdeStore((s) => s.installVsixFromDialog);

  const [query, setQuery] = useState('');
  const isDark = ideTheme === 'dark';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showCommandPalette) {
        setUiFlags({ showCommandPalette: false });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showCommandPalette, setUiFlags]);

  const project = projects.find((p) => p.id === activeProjectId);
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const commands = [
      ...(isDesktop
        ? [
            {
              id: 'cmd-open-folder',
              label: 'Bilgisayardan Klasör Aç...',
              icon: FolderOpen,
              run: () => void openLocalFolderDialog(),
            },
            {
              id: 'cmd-vsix',
              label: 'Eklentiler: .vsix Dosyasından Manuel Kur',
              icon: Upload,
              run: () => void installVsixFromDialog(),
            },
          ]
        : []),
      {
        id: 'cmd-extensions',
        label: 'Eklentiler: OpenVSX Mağazasını Aç (Ctrl+Shift+X)',
        icon: Blocks,
        run: () => setUiFlags({ showExplorer: true, desktopSidebarTab: 'extensions' }),
      },
      {
        id: 'cmd-chat',
        label: 'Ajan Panelini Aç (Ctrl+L)',
        icon: Sparkles,
        run: () => setUiFlags({ showAiPanel: true, aiTab: 'chat' }),
      },
      {
        id: 'cmd-pipeline',
        label: '4-AI Pipeline Orkestrasyonu',
        icon: Workflow,
        run: () => setUiFlags({ showAiPanel: true, aiTab: 'pipeline' }),
      },
      {
        id: 'cmd-arena',
        label: 'Arena Modelleri Yarıştır',
        icon: Swords,
        run: () => setUiFlags({ showAiPanel: true, aiTab: 'arena' }),
      },
      {
        id: 'cmd-studio',
        label: 'Synapse Model Studio (Özel Model Tasarla)',
        icon: Sparkles,
        run: () => setUiFlags({ showAiPanel: true, aiTab: 'studio' }),
      },
      {
        id: 'cmd-term',
        label: 'Terminali Aç/Kapat (Ctrl+`)',
        icon: Terminal,
        run: () => setUiFlags({ showTerminal: !showTerminal }),
      },
      {
        id: 'cmd-gateway',
        label: 'API Gateway Kasası & Maliyet Laboratuvarı',
        icon: KeyRound,
        run: () => setUiFlags({ showGatewayModal: true }),
      },
    ];

    const localFiles = flattenTreeFiles(localTree);
    const paths =
      localFiles.length > 0
        ? localFiles
        : (project?.files || []).map((f) => f.path);

    const fileItems = paths.map((p) => ({
      id: `file-${p}`,
      label: `Dosya Aç: ${p}`,
      icon: FileCode2,
      run: () => void openFile(p),
    }));

    return [...fileItems, ...commands].filter((item) =>
      item.label.toLowerCase().includes(q)
    );
  }, [
    query,
    isDesktop,
    localTree,
    project,
    showTerminal,
    setUiFlags,
    openFile,
    openLocalFolderDialog,
    installVsixFromDialog,
  ]);

  if (!showCommandPalette) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-20 backdrop-blur-sm"
      onClick={() => setUiFlags({ showCommandPalette: false })}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl ${
          isDark
            ? 'border-[#2E2D2A] bg-[#161513] text-[#E7E5DF]'
            : 'border-[#D9D7CE] bg-white text-[#141413]'
        }`}
      >
        <div
          className={`flex items-center gap-2 border-b px-3.5 py-2.5 ${
            isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'
          }`}
        >
          <Search className="h-4 w-4 text-[#FF542E]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Dosya veya komut yaz..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-[#78756E]"
          />
        </div>
        <div className="max-h-72 overflow-y-auto p-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  item.run();
                  setUiFlags({ showCommandPalette: false });
                  setQuery('');
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition ${
                  isDark
                    ? 'hover:bg-[#FF542E]/15 hover:text-white'
                    : 'hover:bg-[#FF542E]/10 hover:text-black'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-[#FF542E]" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
