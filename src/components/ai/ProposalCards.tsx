import React from 'react';
import { Check, FileCode2, GitCompare } from 'lucide-react';
import type { FileChangeProposal } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';

export function ProposalCards({
  proposals,
  applyAllLabel = 'Tümünü Projeye Uygula',
}: {
  proposals?: FileChangeProposal[];
  applyAllLabel?: string;
}) {
  const setPendingDiff = useIdeStore((s) => s.setPendingDiff);
  const applyProposals = useIdeStore((s) => s.applyProposals);

  if (!proposals || proposals.length === 0) return null;

  return (
    <div className="mt-2.5 space-y-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-sky-300">
          {proposals.length} Dosya Değişikliği Hazır
        </span>
        <button
          onClick={() => applyProposals(proposals)}
          className="flex items-center gap-1 rounded-lg bg-emerald-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-emerald-300"
        >
          <Check className="h-3 w-3" />
          {applyAllLabel}
        </button>
      </div>
      <div className="space-y-1">
        {proposals.map((prop, idx) => (
          <div
            key={`${prop.path}-${idx}`}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0B0E14] px-2.5 py-1.5 text-[11px]"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <FileCode2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              <span className="truncate font-mono text-slate-200">{prop.path}</span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] uppercase text-slate-400">
                {prop.action}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                onClick={() => setPendingDiff(prop)}
                className="flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-slate-200 hover:bg-slate-700"
              >
                <GitCompare className="h-3 w-3 text-amber-300" />
                Diff Gör
              </button>
              <button
                onClick={() => applyProposals([prop])}
                className="rounded bg-sky-500/20 px-2 py-0.5 font-semibold text-sky-300 hover:bg-sky-500/30"
              >
                Uygula
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
