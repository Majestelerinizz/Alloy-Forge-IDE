import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Columns2,
  FolderOpen,
  Globe,
  KeyRound,
  Maximize2,
  Minus,
  Moon,
  PanelBottom,
  PanelLeft,
  PanelRight,
  Settings,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { editorBridge } from '../../lib/editorBridge';
import { useIdeStore } from '../../store/useIdeStore';
import { AlloyLogo } from '../common/AlloyLogo';

interface MenuItem {
  type?: 'divider';
  label?: string;
  shortcut?: string;
  checked?: boolean;
  disabled?: boolean;
  action?: () => void;
}

export function TitleBar() {
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const workspacePath = useIdeStore((s) => s.workspacePath);
  const activeFilePath = useIdeStore((s) => s.activeFilePath);
  const splitFilePath = useIdeStore((s) => s.splitFilePath);
  const activeExtensionDetail = useIdeStore((s) => s.activeExtensionDetail);
  const user = useIdeStore((s) => s.user);
  const autoSave = useIdeStore((s) => s.autoSave);
  const wordWrap = useIdeStore((s) => s.wordWrap);
  const showMinimap = useIdeStore((s) => s.showMinimap);
  const showExplorer = useIdeStore((s) => s.showExplorer);
  const showTerminal = useIdeStore((s) => s.showTerminal);
  const showAiPanel = useIdeStore((s) => s.showAiPanel);

  const openLocalFolderDialog = useIdeStore((s) => s.openLocalFolderDialog);
  const openExternalFileDialog = useIdeStore((s) => s.openExternalFileDialog);
  const closeLocalWorkspace = useIdeStore((s) => s.closeLocalWorkspace);
  const createUntitledFile = useIdeStore((s) => s.createUntitledFile);
  const saveFile = useIdeStore((s) => s.saveFile);
  const saveActiveFileAs = useIdeStore((s) => s.saveActiveFileAs);
  const saveAllFiles = useIdeStore((s) => s.saveAllFiles);
  const revertActiveFile = useIdeStore((s) => s.revertActiveFile);
  const closeTab = useIdeStore((s) => s.closeTab);
  const openFile = useIdeStore((s) => s.openFile);
  const setSplitFilePath = useIdeStore((s) => s.setSplitFilePath);
  const toggleIdeTheme = useIdeStore((s) => s.toggleIdeTheme);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const navigateWeb = useIdeStore((s) => s.navigateWeb);
  const showToast = useIdeStore((s) => s.showToast);

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        openMenu &&
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', onDocClick);
    return () => window.removeEventListener('mousedown', onDocClick);
  }, [openMenu]);

  const isDark = ideTheme === 'dark';
  const projectName = workspacePath
    ? workspacePath.split(/[/\\]/).pop()
    : 'Alloy IDE';
  const titleText = activeExtensionDetail
    ? `${projectName} — Extension: ${activeExtensionDetail.displayName}`
    : activeFilePath
      ? `${projectName} — ${activeFilePath}`
      : `${projectName} — Alloy Forge IDE`;

  const handleGoNav = async (loc: { path: string; line: number } | null) => {
    if (!loc) return;
    editorBridge.withSuppressedNav(() => {
      void openFile(loc.path).then(() => {
        setTimeout(() => editorBridge.revealLine(loc.line), 50);
      });
    });
  };

  const menus: Array<{ name: string; items: MenuItem[] }> = [
    {
      name: 'File',
      items: [
        {
          label: 'New File...',
          shortcut: 'Ctrl+N',
          action: () => void createUntitledFile(),
        },
        {
          label: 'New Window',
          shortcut: 'Ctrl+Shift+N',
          action: () => {
            if (window.alloy?.window.newWindow) {
              void window.alloy.window.newWindow();
            } else {
              window.open(window.location.href, '_blank');
            }
          },
        },
        { type: 'divider' },
        {
          label: 'Open File...',
          shortcut: 'Ctrl+O',
          action: () => void openExternalFileDialog(),
        },
        {
          label: 'Open Folder...',
          shortcut: 'Ctrl+K O',
          action: () => void openLocalFolderDialog(),
        },
        { type: 'divider' },
        {
          label: 'Save',
          shortcut: 'Ctrl+S',
          disabled: !activeFilePath,
          action: () => activeFilePath && void saveFile(activeFilePath),
        },
        {
          label: 'Save As...',
          shortcut: 'Ctrl+Shift+S',
          disabled: !activeFilePath,
          action: () => void saveActiveFileAs(),
        },
        {
          label: 'Save All',
          shortcut: 'Ctrl+K S',
          action: () => void saveAllFiles(),
        },
        { type: 'divider' },
        {
          label: 'Auto Save',
          checked: autoSave,
          action: () => setUiFlags({ autoSave: !autoSave }),
        },
        {
          label: 'Revert File',
          disabled: !activeFilePath,
          action: () => void revertActiveFile(),
        },
        { type: 'divider' },
        {
          label: 'Close Editor',
          shortcut: 'Ctrl+F4',
          disabled: !activeFilePath,
          action: () => activeFilePath && closeTab(activeFilePath),
        },
        {
          label: 'Close Folder',
          action: () => closeLocalWorkspace(),
        },
        ...(isDesktop
          ? [
              { type: 'divider' as const },
              {
                label: 'Exit',
                shortcut: 'Alt+F4',
                action: () => void window.alloy?.window.close(),
              },
            ]
          : []),
      ],
    },
    {
      name: 'Edit',
      items: [
        {
          label: 'Undo',
          shortcut: 'Ctrl+Z',
          action: () => editorBridge.runAction('undo'),
        },
        {
          label: 'Redo',
          shortcut: 'Ctrl+Y',
          action: () => editorBridge.runAction('redo'),
        },
        { type: 'divider' },
        {
          label: 'Cut',
          shortcut: 'Ctrl+X',
          action: () => void editorBridge.execClipboard('cut'),
        },
        {
          label: 'Copy',
          shortcut: 'Ctrl+C',
          action: () => void editorBridge.execClipboard('copy'),
        },
        {
          label: 'Paste',
          shortcut: 'Ctrl+V',
          action: () => void editorBridge.execClipboard('paste'),
        },
        { type: 'divider' },
        {
          label: 'Find',
          shortcut: 'Ctrl+F',
          action: () => editorBridge.runAction('actions.find'),
        },
        {
          label: 'Replace',
          shortcut: 'Ctrl+H',
          action: () =>
            editorBridge.runAction('editor.action.startFindReplaceAction'),
        },
        {
          label: 'Find in Files',
          shortcut: 'Ctrl+Shift+F',
          action: () =>
            setUiFlags({ showExplorer: true, desktopSidebarTab: 'search' }),
        },
        { type: 'divider' },
        {
          label: 'Toggle Line Comment',
          shortcut: 'Ctrl+/',
          action: () => editorBridge.runAction('editor.action.commentLine'),
        },
        {
          label: 'Toggle Block Comment',
          shortcut: 'Shift+Alt+A',
          action: () => editorBridge.runAction('editor.action.blockComment'),
        },
        {
          label: 'Inline AI Düzenleme',
          shortcut: 'Ctrl+K',
          action: () => editorBridge.openInlineAi(),
        },
      ],
    },
    {
      name: 'Selection',
      items: [
        {
          label: 'Select All',
          shortcut: 'Ctrl+A',
          action: () => editorBridge.runAction('editor.action.selectAll'),
        },
        {
          label: 'Expand Selection',
          shortcut: 'Shift+Alt+Right',
          action: () =>
            editorBridge.runAction('editor.action.smartSelect.expand'),
        },
        {
          label: 'Shrink Selection',
          shortcut: 'Shift+Alt+Left',
          action: () =>
            editorBridge.runAction('editor.action.smartSelect.shrink'),
        },
        { type: 'divider' },
        {
          label: 'Copy Line Up',
          shortcut: 'Shift+Alt+Up',
          action: () =>
            editorBridge.runAction('editor.action.copyLinesUpAction'),
        },
        {
          label: 'Copy Line Down',
          shortcut: 'Shift+Alt+Down',
          action: () =>
            editorBridge.runAction('editor.action.copyLinesDownAction'),
        },
        {
          label: 'Move Line Up',
          shortcut: 'Alt+Up',
          action: () =>
            editorBridge.runAction('editor.action.moveLinesUpAction'),
        },
        {
          label: 'Move Line Down',
          shortcut: 'Alt+Down',
          action: () =>
            editorBridge.runAction('editor.action.moveLinesDownAction'),
        },
        {
          label: 'Duplicate Selection',
          action: () =>
            editorBridge.runAction('editor.action.duplicateSelection'),
        },
        { type: 'divider' },
        {
          label: 'Add Cursor Above',
          shortcut: 'Ctrl+Alt+Up',
          action: () =>
            editorBridge.runAction('editor.action.insertCursorAbove'),
        },
        {
          label: 'Add Cursor Below',
          shortcut: 'Ctrl+Alt+Down',
          action: () =>
            editorBridge.runAction('editor.action.insertCursorBelow'),
        },
        {
          label: 'Add Cursors to Line Ends',
          shortcut: 'Shift+Alt+I',
          action: () =>
            editorBridge.runAction(
              'editor.action.insertCursorAtEndOfEachLineSelected'
            ),
        },
        {
          label: 'Add Next Occurrence',
          shortcut: 'Ctrl+D',
          action: () =>
            editorBridge.runAction('editor.action.addSelectionToNextFindMatch'),
        },
      ],
    },
    {
      name: 'View',
      items: [
        {
          label: 'Command Palette...',
          shortcut: 'Ctrl+Shift+P',
          action: () => setUiFlags({ showCommandPalette: true }),
        },
        {
          label: 'Split Editor Right',
          checked: Boolean(splitFilePath),
          action: () =>
            setSplitFilePath(splitFilePath ? null : activeFilePath || null),
        },
        { type: 'divider' },
        {
          label: 'Explorer',
          shortcut: 'Ctrl+Shift+E',
          checked: showExplorer,
          action: () =>
            setUiFlags({ showExplorer: true, desktopSidebarTab: 'explorer' }),
        },
        {
          label: 'Search',
          shortcut: 'Ctrl+Shift+F',
          action: () =>
            setUiFlags({ showExplorer: true, desktopSidebarTab: 'search' }),
        },
        {
          label: 'Source Control (Git)',
          shortcut: 'Ctrl+Shift+G',
          action: () =>
            setUiFlags({ showExplorer: true, desktopSidebarTab: 'git' }),
        },
        {
          label: 'Extensions (OpenVSX)',
          shortcut: 'Ctrl+Shift+X',
          action: () =>
            setUiFlags({
              showExplorer: true,
              desktopSidebarTab: 'extensions',
            }),
        },
        {
          label: 'AI Agent Panel',
          checked: showAiPanel,
          action: () => setUiFlags({ showAiPanel: !showAiPanel }),
        },
        { type: 'divider' },
        {
          label: 'Terminal',
          shortcut: 'Ctrl+`',
          checked: showTerminal,
          action: () => setUiFlags({ showTerminal: !showTerminal }),
        },
        {
          label: 'Problems',
          shortcut: 'Ctrl+Shift+M',
          action: () => setUiFlags({ showTerminal: true, bottomTab: 'problems' }),
        },
        {
          label: 'Output',
          shortcut: 'Ctrl+Shift+U',
          action: () => setUiFlags({ showTerminal: true, bottomTab: 'console' }),
        },
        { type: 'divider' },
        {
          label: 'Word Wrap',
          shortcut: 'Alt+Z',
          checked: wordWrap,
          action: () => setUiFlags({ wordWrap: !wordWrap }),
        },
        {
          label: 'Minimap',
          checked: showMinimap,
          action: () => setUiFlags({ showMinimap: !showMinimap }),
        },
        {
          label: isDark ? 'Açık IDE Teması' : 'Koyu IDE Teması',
          action: () => toggleIdeTheme(),
        },
      ],
    },
    {
      name: 'Go',
      items: [
        {
          label: 'Back',
          shortcut: 'Alt+Left',
          disabled: !editorBridge.canGoBack(),
          action: () => void handleGoNav(editorBridge.goBack()),
        },
        {
          label: 'Forward',
          shortcut: 'Alt+Right',
          disabled: !editorBridge.canGoForward(),
          action: () => void handleGoNav(editorBridge.goForward()),
        },
        {
          label: 'Last Edit Location',
          shortcut: 'Ctrl+K Ctrl+Q',
          disabled: !editorBridge.getLastEdit(),
          action: () => void handleGoNav(editorBridge.getLastEdit()),
        },
        { type: 'divider' },
        {
          label: 'Go to File...',
          shortcut: 'Ctrl+P',
          action: () => setUiFlags({ showCommandPalette: true }),
        },
        {
          label: 'Go to Symbol in Editor...',
          shortcut: 'Ctrl+Shift+O',
          action: () => editorBridge.runAction('editor.action.quickOutline'),
        },
        {
          label: 'Go to Definition',
          shortcut: 'F12',
          action: () => editorBridge.runAction('editor.action.revealDefinition'),
        },
        {
          label: 'Go to Line/Column...',
          shortcut: 'Ctrl+G',
          action: () => editorBridge.runAction('editor.action.gotoLine'),
        },
        {
          label: 'Go to Bracket',
          shortcut: 'Ctrl+Shift+\\',
          action: () => editorBridge.runAction('editor.action.jumpToBracket'),
        },
        { type: 'divider' },
        {
          label: 'Next Problem',
          shortcut: 'F8',
          action: () => editorBridge.runAction('editor.action.marker.nextInFiles'),
        },
        {
          label: 'Previous Problem',
          shortcut: 'Shift+F8',
          action: () => editorBridge.runAction('editor.action.marker.prevInFiles'),
        },
      ],
    },
    {
      name: 'Run',
      items: [
        {
          label: 'Run Active File',
          action: () => {
            if (!activeFilePath) {
              showToast('Önce çalıştırılacak bir dosya açın.');
              return;
            }
            setUiFlags({ showTerminal: true, bottomTab: 'terminal' });
            const cmd = activeFilePath.endsWith('.py')
              ? `python "${activeFilePath}"`
              : `npx tsx "${activeFilePath}"`;
            editorBridge.sendToTerminal(cmd);
          },
        },
        {
          label: 'Run Build Task',
          shortcut: 'Ctrl+Shift+B',
          action: () => {
            setUiFlags({ showTerminal: true, bottomTab: 'terminal' });
            editorBridge.sendToTerminal('npm run build');
          },
        },
        {
          label: 'Run AI Pipeline (4-AI)',
          action: () => setUiFlags({ showAiPanel: true, aiTab: 'pipeline' }),
        },
        {
          label: 'Open AI Arena Yarışı',
          action: () => setUiFlags({ showAiPanel: true, aiTab: 'arena' }),
        },
      ],
    },
    {
      name: 'Terminal',
      items: [
        {
          label: 'New Terminal',
          shortcut: 'Ctrl+Shift+`',
          action: () => setUiFlags({ showTerminal: true, bottomTab: 'terminal' }),
        },
        {
          label: 'Run Build Task...',
          shortcut: 'Ctrl+Shift+B',
          action: () => {
            setUiFlags({ showTerminal: true, bottomTab: 'terminal' });
            editorBridge.sendToTerminal('npm run build');
          },
        },
        {
          label: 'Run Selected Text',
          action: () => {
            const sel = editorBridge.getSelectedText();
            if (!sel.trim()) {
              showToast('Önce editörde bir komut seçin.');
              return;
            }
            setUiFlags({ showTerminal: true, bottomTab: 'terminal' });
            editorBridge.sendToTerminal(sel.trim());
          },
        },
        {
          label: 'Run Dev Server (npm run dev)',
          action: () => {
            setUiFlags({ showTerminal: true, bottomTab: 'terminal' });
            editorBridge.sendToTerminal('npm run dev');
          },
        },
      ],
    },
    {
      name: 'Help',
      items: [
        {
          label: 'Welcome',
          action: () => closeLocalWorkspace(),
        },
        {
          label: 'Show All Commands',
          shortcut: 'Ctrl+Shift+P',
          action: () => setUiFlags({ showCommandPalette: true }),
        },
        { type: 'divider' },
        {
          label: 'API Key Kasası & Fiyatlandırma Lab',
          action: () => setUiFlags({ showGatewayModal: true }),
        },
        {
          label: 'Kota & Kullanım (View Usage)',
          action: () => setUiFlags({ showUsageModal: true }),
        },
        { type: 'divider' },
        {
          label: 'Toggle Developer Tools',
          action: () => {
            if (window.alloy?.window.toggleDevTools) {
              void window.alloy.window.toggleDevTools();
            } else {
              showToast('Tarayıcıda F12 ile Developer Tools açabilirsiniz.');
            }
          },
        },
        {
          label: 'About Alloy Forge IDE',
          action: () =>
            showToast('Alloy Forge IDE v1.0 — 9-AI Synapse Engine + Electron Desktop'),
        },
      ],
    },
  ];

  const barBg = isDark
    ? 'border-[#262522] bg-[#161513] text-[#C8C4BC]'
    : 'border-[#E6E4DD] bg-[#F3F2EC] text-[#3F3E3A]';
  const menuDropBg = isDark
    ? 'border-[#2E2D2A] bg-[#1A1917] text-[#E7E5DF] shadow-black/50'
    : 'border-[#D9D7CE] bg-white text-[#141413] shadow-black/15';
  const btnHover = isDark ? 'hover:bg-white/10 hover:text-white' : 'hover:bg-black/5 hover:text-black';

  return (
    <header
      style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      className={`flex h-9 shrink-0 select-none items-center justify-between border-b px-2.5 text-xs transition-colors ${barBg}`}
    >
      {/* Left: Logo & 8 Menus */}
      <div
        ref={menuContainerRef}
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        className="flex items-center gap-0.5"
      >
        <button
          onClick={() => (isDesktop ? closeLocalWorkspace() : navigateWeb('home'))}
          title={isDesktop ? 'Welcome Ekranı' : 'Web Portalına Dön'}
          className={`mr-1 rounded p-1 ${btnHover}`}
        >
          <AlloyLogo size={18} />
        </button>

        {menus.map((m) => (
          <div key={m.name} className="relative">
            <button
              onClick={() => setOpenMenu(openMenu === m.name ? null : m.name)}
              onMouseEnter={() => {
                if (openMenu && openMenu !== m.name) setOpenMenu(m.name);
              }}
              className={`rounded px-2 py-1 text-[11px] font-medium transition ${
                openMenu === m.name
                  ? 'bg-[#FF542E]/15 text-[#FF542E]'
                  : btnHover
              }`}
            >
              {m.name}
            </button>
            {openMenu === m.name && (
              <div
                className={`absolute left-0 top-7 z-50 w-64 rounded-xl border p-1.5 shadow-2xl ${menuDropBg}`}
              >
                {m.items.map((item, idx) => {
                  if (item.type === 'divider') {
                    return (
                      <div
                        key={`div-${idx}`}
                        className={`my-1 h-px ${
                          isDark ? 'bg-[#2A2926]' : 'bg-[#E6E4DD]'
                        }`}
                      />
                    );
                  }
                  return (
                    <button
                      key={`${item.label}-${idx}`}
                      disabled={item.disabled}
                      onClick={() => {
                        item.action?.();
                        setOpenMenu(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] transition disabled:opacity-35 ${
                        isDark
                          ? 'hover:bg-[#FF542E]/15 hover:text-white'
                          : 'hover:bg-[#FF542E]/10 hover:text-black'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="flex w-3.5 items-center justify-center text-[#10B981]">
                          {item.checked && <Check className="h-3 w-3" />}
                        </span>
                        <span>{item.label}</span>
                      </span>
                      {item.shortcut && (
                        <span
                          className={`font-mono text-[10px] ${
                            isDark ? 'text-[#78756E]' : 'text-[#8C8A82]'
                          }`}
                        >
                          {item.shortcut}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Center: Workspace / Active file title */}
      <div
        className={`hidden truncate px-4 text-[11px] font-medium lg:block ${
          isDark ? 'text-[#9C9990]' : 'text-[#57544F]'
        }`}
      >
        {titleText}
      </div>

      {/* Right: Controls */}
      <div
        style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        className="flex items-center gap-1"
      >
        {!isDesktop && (
          <button
            onClick={() => navigateWeb('agents')}
            className={`mr-1 flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
              isDark
                ? 'border-[#2E2D2A] bg-[#1C1B19] text-[#F59E0B] hover:border-[#F59E0B]/50'
                : 'border-[#D9D7CE] bg-white text-[#FF542E]'
            }`}
          >
            <Globe className="h-3 w-3" />
            Web Hub
          </button>
        )}

        {isDesktop && (
          <button
            onClick={() => void openLocalFolderDialog()}
            title="Klasör Aç"
            className={`rounded p-1 ${btnHover}`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
          </button>
        )}

        <button
          onClick={() => setUiFlags({ showUsageModal: true })}
          className="flex items-center gap-1 rounded-md border border-[#FF542E]/35 bg-[#FF542E]/15 px-2 py-0.5 text-[11px] font-bold text-[#FF542E] hover:bg-[#FF542E]/25"
        >
          <Zap className="h-3 w-3" />
          <span>{user ? `${user.plan.toUpperCase()} · ${user.credits}` : 'Upgrade'}</span>
        </button>

        <div className="mx-1 flex items-center gap-0.5">
          <button
            onClick={() =>
              setSplitFilePath(splitFilePath ? null : activeFilePath || null)
            }
            title="Editörü Böl (Split Right)"
            className={`rounded p-1 ${
              splitFilePath ? 'text-[#F59E0B]' : btnHover
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setUiFlags({ showExplorer: !showExplorer })}
            title="Sol Kenar Çubuğu"
            className={`rounded p-1 ${showExplorer ? 'text-[#FF542E]' : btnHover}`}
          >
            <PanelLeft className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setUiFlags({ showTerminal: !showTerminal })}
            title="Alt Terminal Paneli"
            className={`rounded p-1 ${showTerminal ? 'text-[#FF542E]' : btnHover}`}
          >
            <PanelBottom className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setUiFlags({ showAiPanel: !showAiPanel })}
            title="Sağ Ajan Paneli"
            className={`rounded p-1 ${showAiPanel ? 'text-[#FF542E]' : btnHover}`}
          >
            <PanelRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          onClick={toggleIdeTheme}
          title={isDark ? 'Açık IDE Teması' : 'Koyu IDE Teması'}
          className={`rounded p-1 text-[#F59E0B] ${btnHover}`}
        >
          {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>

        <button
          onClick={() => setUiFlags({ showGatewayModal: true })}
          title="API Key Kasası & Maliyet Lab"
          className={`rounded p-1 ${btnHover}`}
        >
          <KeyRound className="h-3.5 w-3.5 text-[#10B981]" />
        </button>
        <button
          onClick={() => setUiFlags({ showUsageModal: true })}
          title="Kota & Plan Ayarları"
          className={`rounded p-1 ${btnHover}`}
        >
          <Settings className="h-3.5 w-3.5" />
        </button>

        {isDesktop && (
          <div
            className={`ml-1 flex items-center border-l pl-1 ${
              isDark ? 'border-[#2A2926]' : 'border-[#D9D7CE]'
            }`}
          >
            <button
              onClick={() => void window.alloy?.window.minimize()}
              className={`rounded p-1.5 ${btnHover}`}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => void window.alloy?.window.maximize()}
              className={`rounded p-1.5 ${btnHover}`}
            >
              <Maximize2 className="h-3 w-3" />
            </button>
            <button
              onClick={() => void window.alloy?.window.close()}
              className="rounded p-1.5 hover:bg-rose-600 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
