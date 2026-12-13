import React, { useState } from 'react';
import { Check, Cpu, Play, Plus, Trash2 } from 'lucide-react';
import type { CustomModelBlueprint, ProviderId } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { ProviderPill } from '../common/AlloyLogo';

const PRESET_COLORS = ['#38BDF8', '#F59E0B', '#A855F7', '#10B981', '#F43F5E'];

export function StudioTab() {
  const providers = useIdeStore((s) => s.providers);
  const blueprints = useIdeStore((s) => s.blueprints);
  const user = useIdeStore((s) => s.user);

  const saveBlueprint = useIdeStore((s) => s.saveBlueprint);
  const deleteBlueprint = useIdeStore((s) => s.deleteBlueprint);
  const setModelSelection = useIdeStore((s) => s.setModelSelection);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);

  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [baseProvider, setBaseProvider] = useState<ProviderId>('anthropic');
  const [baseModel, setBaseModel] = useState('claude-sonnet-4-20250514');
  const [systemPrompt, setSystemPrompt] = useState(
    'Sen Alloy Synapse içinde çalışan özel bir ürün mühendisisin. Temiz kod yaz, UX detaylarını önemse ve değişiklikleri alloy-file formatında ver.'
  );
  const [temperature, setTemperature] = useState(0.3);
  const [color, setColor] = useState('#38BDF8');
  const [isPublic, setIsPublic] = useState(true);
  const [caps, setCaps] = useState({
    readFiles: true,
    editFiles: true,
    webSearch: false,
    codeReview: true,
  });

  const activeProviderMeta = providers.find((p) => p.id === baseProvider);

  const handleProviderChange = (pId: ProviderId) => {
    setBaseProvider(pId);
    const meta = providers.find((p) => p.id === pId);
    if (meta?.models[0]) setBaseModel(meta.models[0].id);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await saveBlueprint({
      name: name.trim(),
      tagline: tagline.trim() || 'Özel Tasarım Synapse AI',
      baseProvider,
      baseModel,
      systemPrompt,
      temperature,
      maxTokens: 4096,
      color,
      icon: 'Cpu',
      capabilities: caps,
      isPublic,
    });
    setName('');
    setTagline('');
  };

  const launchBlueprintInChat = (bp: CustomModelBlueprint) => {
    setModelSelection(bp.baseProvider, bp.baseModel, bp.id);
    setUiFlags({ aiTab: 'chat' });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3 text-xs">
      <div className="mb-3 rounded-xl border border-sky-500/25 bg-sky-500/10 p-2.5">
        <div className="flex items-center gap-2 font-bold text-sky-200">
          <Cpu className="h-4 w-4 text-sky-400" />
          Synapse Model Designer
        </div>
        <p className="mt-1 text-[11px] text-slate-300">
          İstediğin temel AI motorunu seç, sistem talimatını ve yetkilerini tanımla — kendi özgün AI modelini oluştur!
        </p>
      </div>

      {/* Create Form */}
      <form
        onSubmit={handleSave}
        className="mb-4 space-y-2.5 rounded-xl border border-slate-800 bg-[#0E121B] p-3"
      >
        <div className="font-semibold text-white">Yeni Model Tasarla</div>

        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Model Adı (ör: E-Ticaret Tailwind Ustası)"
          className="w-full rounded-lg border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
        />

        <input
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          placeholder="Kısa açıklama / slogan"
          className="w-full rounded-lg border border-slate-700 bg-[#090C12] px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
        />

        <div className="grid grid-cols-2 gap-1.5">
          <select
            value={baseProvider}
            onChange={(e) => handleProviderChange(e.target.value as ProviderId)}
            className="rounded-lg border border-slate-700 bg-[#090C12] px-2 py-1.5 text-[11px] text-white"
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={baseModel}
            onChange={(e) => setBaseModel(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#090C12] px-2 py-1.5 text-[11px] text-white"
          >
            {(activeProviderMeta?.models || []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] text-slate-400">
            Sistem Talimatı (Persona & Kurallar)
          </label>
          <textarea
            rows={3}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-[#090C12] p-2 text-[11px] text-slate-200 outline-none focus:border-sky-400"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400">
            Yaratıcılık (Temp): <strong className="text-sky-300">{temperature}</strong>
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={temperature}
            onChange={(e) => setTemperature(parseFloat(e.target.value))}
            className="w-32 accent-sky-400"
          />
        </div>

        <div className="flex flex-wrap gap-2 text-[11px]">
          {[
            { key: 'readFiles', label: 'Dosya Oku' },
            { key: 'editFiles', label: 'Kod Yaz' },
            { key: 'webSearch', label: 'Web Ara' },
            { key: 'codeReview', label: 'Denetle' },
          ].map((c) => {
            const k = c.key as keyof typeof caps;
            return (
              <button
                type="button"
                key={c.key}
                onClick={() => setCaps((prev) => ({ ...prev, [k]: !prev[k] }))}
                className={`flex items-center gap-1 rounded-md border px-2 py-0.5 ${
                  caps[k]
                    ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
                }`}
              >
                {caps[k] && <Check className="h-3 w-3" />}
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5">
            {PRESET_COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`h-4 w-4 rounded-full ${
                  color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0E121B]' : ''
                }`}
              />
            ))}
          </div>

          <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="accent-sky-400"
            />
            Topluluk Vitrini
          </label>
        </div>

        <button
          type="submit"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-400 py-2 font-bold text-slate-950 hover:bg-sky-300"
        >
          <Plus className="h-4 w-4" />
          Modeli Synapse&apos;a Kaydet
        </button>
      </form>

      {/* Saved Blueprints */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Kayıtlı Modeller ({blueprints.length})
        </div>
        {blueprints.map((bp) => (
          <div
            key={bp.id}
            className="rounded-xl border border-slate-800 bg-[#0E121B] p-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: bp.color }}
                  />
                  <span className="font-bold text-white">{bp.name}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">{bp.tagline}</p>
              </div>
              {bp.userId === user?.id && (
                <button
                  onClick={() => deleteBlueprint(bp.id)}
                  className="text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-2 flex items-center justify-between">
              <ProviderPill provider={bp.baseProvider} compact />
              <button
                onClick={() => launchBlueprintInChat(bp)}
                className="flex items-center gap-1 rounded-lg bg-sky-500/20 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/30"
              >
                <Play className="h-3 w-3 fill-current" />
                Sohbette Kullan
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
