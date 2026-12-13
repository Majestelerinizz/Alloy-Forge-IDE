import React, { useEffect } from 'react';
import { ActivityBar } from '../components/desktop/ActivityBar';
import { AgentSidebar } from '../components/desktop/AgentSidebar';
import { DesktopExplorer } from '../components/desktop/DesktopExplorer';
import { DockerPanel } from '../components/desktop/DockerPanel';
import { ExtensionsPanel } from '../components/desktop/ExtensionsPanel';
import { GitPanel } from '../components/desktop/GitPanel';
import { RealTerminal } from '../components/desktop/RealTerminal';
import { TitleBar } from '../components/desktop/TitleBar';
import { ToolchainPanel } from '../components/desktop/ToolchainPanel';
import { CodeWorkspace } from '../components/editor/CodeWorkspace';
import { CommandPalette } from '../components/layout/CommandPalette';
import { editorBridge } from '../lib/editorBridge';
import { useIdeStore } from '../store/useIdeStore';

export function DesktopIde() {
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const showExplorer = useIdeStore((s) => s.showExplorer);
  const desktopSidebarTab = useIdeStore((s) => s.desktopSidebarTab);
  const showTerminal = useIdeStore((s) => s.showTerminal);
  const showAiPanel = useIdeStore((s) => s.showAiPanel);
  const wordWrap = useIdeStore((s) => s.wordWrap);

  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const createUntitledFile = useIdeStore((s) => s.createUntitledFile);

  const isDark = ideTheme === 'dark';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setUiFlags({ showCommandPalette: true });
      } else if (mod && !e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setUiFlags({ showCommandPalette: true });
      } else if (mod && !e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        void createUntitledFile();
      } else if (mod && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        editorBridge.openInlineAi();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setUiFlags({ showExplorer: true, desktopSidebarTab: 'explorer' });
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setUiFlags({ showExplorer: true, desktopSidebarTab: 'search' });
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setUiFlags({ showExplorer: true, desktopSidebarTab: 'git' });
      } else if (mod && e.shiftKey && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        setUiFlags({ showExplorer: true, desktopSidebarTab: 'extensions' });
      } else if (e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        setUiFlags({ wordWrap: !wordWrap });
      } else if (mod && e.key === '`') {
        e.preventDefault();
        setUiFlags({ showTerminal: !showTerminal });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createUntitledFile, setUiFlags, showTerminal, wordWrap]);

  return (
    <div
      className={`flex h-screen w-screen flex-col overflow-hidden transition-colors ${
        isDark
          ? 'bg-[#111110] text-[#E7E5DF]'
          : 'bg-[#FAFAF7] text-[#141413]'
      }`}
    >
      <TitleBar />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <ActivityBar />

        {showExplorer &&
          (desktopSidebarTab === 'git' ? (
            <GitPanel />
          ) : desktopSidebarTab === 'extensions' ? (
            <ExtensionsPanel />
          ) : desktopSidebarTab === 'docker' ? (
            <DockerPanel />
          ) : desktopSidebarTab === 'toolchain' ? (
            <ToolchainPanel />
          ) : (
            <DesktopExplorer />
          ))}

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <CodeWorkspace />
          {showTerminal && <RealTerminal />}
        </div>

        {showAiPanel && <AgentSidebar />}
      </div>

      <CommandPalette />
    </div>
  );
}
