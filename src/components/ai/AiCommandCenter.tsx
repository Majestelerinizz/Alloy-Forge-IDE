import React from 'react';
import { Cpu, MessageSquare, Swords, Workflow } from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';
import { ArenaTab } from './ArenaTab';
import { ChatTab } from './ChatTab';
import { PipelineTab } from './PipelineTab';
import { StudioTab } from './StudioTab';

export function AiCommandCenter() {
  const aiTab = useIdeStore((s) => s.aiTab);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);

  const tabs = [
    { id: 'chat', label: 'Sohbet', icon: MessageSquare },
    { id: 'pipeline', label: 'Pipeline', icon: Workflow },
    { id: 'arena', label: 'Arena', icon: Swords },
    { id: 'studio', label: 'Studio', icon: Cpu },
  ] as const;

  return (
    <aside className="flex h-full w-96 shrink-0 flex-col border-l border-slate-800/90 bg-[#0B0E14]">
      <div className="grid grid-cols-4 gap-1 border-b border-slate-800/80 bg-[#090C12] p-1.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = aiTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setUiFlags({ aiTab: t.id })}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                active
                  ? 'bg-gradient-to-r from-sky-500/25 to-indigo-500/25 text-sky-200 ring-1 ring-sky-400/40'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {aiTab === 'chat' && <ChatTab />}
      {aiTab === 'pipeline' && <PipelineTab />}
      {aiTab === 'arena' && <ArenaTab />}
      {aiTab === 'studio' && <StudioTab />}
    </aside>
  );
}
