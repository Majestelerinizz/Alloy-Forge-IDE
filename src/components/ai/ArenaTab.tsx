import React, { useState } from 'react';
import { Loader2, Swords, Trophy } from 'lucide-react';
import type { ProviderId } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { ProviderPill } from '../common/AlloyLogo';
import { ProposalCards } from './ProposalCards';

interface SlotConfig {
  slotId: string;
  provider: ProviderId;
  model: string;
}

export function ArenaTab() {
  const providers = useIdeStore((s) => s.providers);
  const arenaResults = useIdeStore((s) => s.arenaResults);
  const arenaRunning = useIdeStore((s) => s.arenaRunning);
  const projects = useIdeStore((s) => s.projects);
  const activeProjectId = useIdeStore((s) => s.activeProjectId);

  const runArena = useIdeStore((s) => s.runArena);

  const [slots, setSlots] = useState<SlotConfig[]>([
    { slotId: 'slot-1', provider: 'anthropic', model: 'claude-sonnet-4-20250514' },
    { slotId: 'slot-2', provider: 'openai', model: 'gpt-4.1' },
    { slotId: 'slot-3', provider: 'xai', model: 'grok-3' },
  ]);
  const [prompt, setPrompt] = useState(
    'Aktif projeye şık bir bildirim rozeti veya koyu tema kontrast iyileştirmesi öner ve uygula.'
  );

  const project = projects.find((p) => p.id === activeProjectId);
  const allPaths = (project?.files || []).map((f) => f.path);

  const updateSlotProvider = (idx: number, provider: ProviderId) => {
    const prov = providers.find((p) => p.id === provider);
    const model = prov?.models[0]?.id || 'gpt-4.1';
    setSlots((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, provider, model } : s))
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3 text-xs">
      <div className="mb-3 rounded-xl border border-fuchsia-500/25 bg-fuchsia-500/10 p-2.5">
        <div className="flex items-center gap-2 font-bold text-fuchsia-200">
          <Swords className="h-4 w-4 text-fuchsia-400" />
          Alloy Arena — Modelleri Yarıştır
        </div>
        <p className="mt-1 text-[11px] text-slate-300">
          Tek prompt&apos;u 3 modele paralel gönder, hız ve kodu kıyasla, kazananı tek tıkla uygula.
        </p>
      </div>

      <div className="mb-3 space-y-1.5">
        {slots.map((slot, idx) => {
          const provMeta = providers.find((p) => p.id === slot.provider);
          return (
            <div key={slot.slotId} className="grid grid-cols-2 gap-1.5">
              <select
                value={slot.provider}
                onChange={(e) => updateSlotProvider(idx, e.target.value as ProviderId)}
                className="rounded-lg border border-slate-700 bg-[#090C12] px-2 py-1.5 text-[11px] text-white"
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{idx + 1} · {p.name}
                  </option>
                ))}
              </select>
              <select
                value={slot.model}
                onChange={(e) =>
                  setSlots((prev) =>
                    prev.map((s, i) => (i === idx ? { ...s, model: e.target.value } : s))
                  )
                }
                className="rounded-lg border border-slate-700 bg-[#090C12] px-2 py-1.5 text-[11px] text-white"
              >
                {(provMeta?.models || []).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>

      <textarea
        rows={2}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Tüm modellere aynı görevi ver..."
        className="mb-2 w-full rounded-xl border border-slate-700 bg-[#090C12] p-2.5 text-xs text-white outline-none focus:border-fuchsia-400"
      />

      <button
        type="button"
        disabled={arenaRunning || !prompt.trim()}
        onClick={() => runArena(prompt, slots, allPaths)}
        className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-400 to-sky-400 py-2 font-bold text-slate-950 transition hover:opacity-95 disabled:opacity-40"
      >
        {arenaRunning ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Swords className="h-4 w-4" />
        )}
        {arenaRunning ? 'Modeller Yarışıyor...' : '3 Modeli Paralel Çalıştır'}
      </button>

      {arenaResults.length > 0 && (
        <div className="space-y-3">
          {arenaResults.map((res, idx) => (
            <div
              key={res.slotId}
              className="rounded-xl border border-slate-800 bg-[#0E121B] p-2.5"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Trophy className="h-3.5 w-3.5 text-amber-400" />
                  <span className="font-bold text-white">Yarışmacı #{idx + 1}</span>
                  <ProviderPill provider={res.provider} compact />
                </div>
                <span className="text-[10px] text-slate-400">
                  {res.latencyMs}ms · {res.tokens} tok
                </span>
              </div>

              {res.error ? (
                <div className="rounded-lg bg-rose-500/10 p-2 text-rose-300">
                  {res.error}
                </div>
              ) : (
                <>
                  <div className="max-h-44 overflow-y-auto whitespace-pre-wrap rounded-lg bg-[#090C12] p-2 text-[11px] leading-relaxed text-slate-300">
                    {res.content}
                  </div>
                  <ProposalCards
                    proposals={res.proposedChanges}
                    applyAllLabel="Kazananı Uygula"
                  />
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
