import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Loader2,
  Play,
  Plus,
  Trash2,
  Workflow,
} from 'lucide-react';
import type { PipelineStep, ProviderId } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { ProviderPill } from '../common/AlloyLogo';
import { ProposalCards } from './ProposalCards';

export function PipelineTab() {
  const pipelines = useIdeStore((s) => s.pipelines);
  const providers = useIdeStore((s) => s.providers);
  const pipelineStepsState = useIdeStore((s) => s.pipelineStepsState);
  const pipelineRunning = useIdeStore((s) => s.pipelineRunning);
  const projects = useIdeStore((s) => s.projects);
  const activeProjectId = useIdeStore((s) => s.activeProjectId);

  const runPipeline = useIdeStore((s) => s.runPipeline);

  const [selectedPresetId, setSelectedPresetId] = useState<string>('');
  const [steps, setSteps] = useState<PipelineStep[]>([]);
  const [goal, setGoal] = useState(
    'Uygulamaya modern bir canlı kullanıcı aktivite akışı ve hızlı filtreleme ekle.'
  );

  useEffect(() => {
    if (pipelines.length > 0 && steps.length === 0) {
      setSelectedPresetId(pipelines[0].id);
      setSteps(pipelines[0].steps);
    }
  }, [pipelines, steps.length]);

  const project = projects.find((p) => p.id === activeProjectId);
  const allFilePaths = (project?.files || []).map((f) => f.path);

  const handlePresetChange = (id: string) => {
    setSelectedPresetId(id);
    const found = pipelines.find((p) => p.id === id);
    if (found) setSteps(found.steps);
  };

  const updateStepProvider = (idx: number, provider: ProviderId) => {
    const provMeta = providers.find((p) => p.id === provider);
    const firstModel = provMeta?.models[0]?.id || 'gpt-4.1';
    setSteps((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, provider, model: firstModel } : s))
    );
  };

  const addStep = () => {
    setSteps((prev) => [
      ...prev,
      {
        id: `step-${Date.now()}`,
        title: `${prev.length + 1}. Yeni Adım`,
        role: 'Specialist',
        provider: 'openai',
        model: 'gpt-4.1',
        instruction: 'Önceki adımları geliştir ve eksiksiz kod üret.',
      },
    ]);
  };

  const removeStep = (idx: number) => {
    if (steps.length <= 1) return;
    setSteps((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3 text-xs">
      <div className="mb-3 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-2.5">
        <div className="flex items-center gap-2 font-bold text-indigo-200">
          <Workflow className="h-4 w-4 text-indigo-400" />
          Synapse Multi-Model Pipeline
        </div>
        <p className="mt-1 text-[11px] text-slate-300">
          Farklı yapay zekaları birbirine bağla: biri araştırır, diğeri planlar, üçüncüsü kodlar, dördüncüsü denetler.
        </p>
      </div>

      {/* Preset selector */}
      <label className="mb-1 text-[11px] font-medium text-slate-400">Hazır Zincir</label>
      <select
        value={selectedPresetId}
        onChange={(e) => handlePresetChange(e.target.value)}
        className="mb-3 rounded-xl border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-white outline-none"
      >
        {pipelines.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>

      {/* Steps Editor */}
      <div className="mb-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Zincir Adımları ({steps.length})
          </span>
          <button
            type="button"
            onClick={addStep}
            className="flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-sky-300 hover:bg-slate-700"
          >
            <Plus className="h-3 w-3" />
            Adım Ekle
          </button>
        </div>

        {steps.map((step, idx) => {
          const provMeta = providers.find((p) => p.id === step.provider);
          return (
            <div
              key={step.id}
              className="space-y-1.5 rounded-xl border border-slate-800 bg-[#0E121B] p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  value={step.title}
                  onChange={(e) =>
                    setSteps((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, title: e.target.value } : s))
                    )
                  }
                  className="min-w-0 flex-1 bg-transparent font-semibold text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeStep(idx)}
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={step.provider}
                  onChange={(e) => updateStepProvider(idx, e.target.value as ProviderId)}
                  className="rounded-lg border border-slate-700/80 bg-[#090C12] px-2 py-1 text-[11px] text-slate-200"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  value={step.model}
                  onChange={(e) =>
                    setSteps((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, model: e.target.value } : s))
                    )
                  }
                  className="rounded-lg border border-slate-700/80 bg-[#090C12] px-2 py-1 text-[11px] text-slate-200"
                >
                  {(provMeta?.models || []).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <input
                value={step.instruction}
                onChange={(e) =>
                  setSteps((prev) =>
                    prev.map((s, i) =>
                      i === idx ? { ...s, instruction: e.target.value } : s
                    )
                  )
                }
                className="w-full rounded-lg border border-slate-800 bg-[#090C12] px-2 py-1 text-[11px] text-slate-300 outline-none focus:border-sky-400"
              />
            </div>
          );
        })}
      </div>

      {/* Goal & Run */}
      <textarea
        rows={2}
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
        placeholder="Pipeline hedefini yaz..."
        className="mb-2 w-full rounded-xl border border-slate-700 bg-[#090C12] p-2.5 text-xs text-white outline-none focus:border-sky-400"
      />
      <button
        type="button"
        disabled={pipelineRunning || !goal.trim()}
        onClick={() => runPipeline(goal, steps, allFilePaths)}
        className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 py-2 font-bold text-slate-950 transition hover:opacity-95 disabled:opacity-40"
      >
        {pipelineRunning ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Play className="h-4 w-4 fill-current" />
        )}
        {pipelineRunning ? 'Zincir Çalışıyor...' : 'Pipeline’ı Başlat'}
      </button>

      {/* Live Output */}
      {pipelineStepsState.length > 0 && (
        <div className="space-y-2.5">
          {pipelineStepsState.map((st) => (
            <div
              key={st.stepId}
              className="rounded-xl border border-slate-800 bg-[#0E121B] p-2.5"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold text-white">
                  {st.status === 'done' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : st.status === 'running' ? (
                    <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-600" />
                  )}
                  <span>{st.title}</span>
                </div>
                <ProviderPill provider={st.provider} compact />
              </div>

              {st.content && (
                <div className="max-h-44 overflow-y-auto whitespace-pre-wrap rounded-lg bg-[#090C12] p-2 text-[11px] leading-relaxed text-slate-300">
                  {st.content}
                </div>
              )}

              <ProposalCards
                proposals={st.proposedChanges}
                applyAllLabel="Çıktıyı Projeye Uygula"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
