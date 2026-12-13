import React from 'react';
import { AiCommandCenter } from '../components/ai/AiCommandCenter';
import { CodeWorkspace } from '../components/editor/CodeWorkspace';
import { FileExplorer } from '../components/explorer/FileExplorer';
import { CommandPalette } from '../components/layout/CommandPalette';
import { TopBar } from '../components/layout/TopBar';
import { LivePreview } from '../components/preview/LivePreview';
import { GatewayModal } from '../components/studio/GatewayModal';
import { BottomPanel } from '../components/terminal/BottomPanel';
import { useIdeStore } from '../store/useIdeStore';

export function IdeWorkbench() {
  const showExplorer = useIdeStore((s) => s.showExplorer);
  const showPreview = useIdeStore((s) => s.showPreview);
  const showTerminal = useIdeStore((s) => s.showTerminal);
  const showAiPanel = useIdeStore((s) => s.showAiPanel);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#090B10] text-slate-100">
      <TopBar />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {showExplorer && <FileExplorer />}

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="flex min-h-0 flex-1 overflow-hidden">
            <CodeWorkspace />
            {showPreview && <LivePreview />}
          </div>
          {showTerminal && <BottomPanel />}
        </div>

        {showAiPanel && <AiCommandCenter />}
      </div>

      <CommandPalette />
      <GatewayModal />
    </div>
  );
}
