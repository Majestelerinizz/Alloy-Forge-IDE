import React, { useEffect, useRef, useState } from 'react';
import {
  AtSign,
  ExternalLink,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react';
import type { ProviderId } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { ProviderPill } from '../common/AlloyLogo';
import { ProposalCards } from './ProposalCards';

export function ChatTab() {
  const providers = useIdeStore((s) => s.providers);
  const blueprints = useIdeStore((s) => s.blueprints);
  const selectedProvider = useIdeStore((s) => s.selectedProvider);
  const selectedModel = useIdeStore((s) => s.selectedModel);
  const selectedBlueprintId = useIdeStore((s) => s.selectedBlueprintId);
  const messages = useIdeStore((s) => s.messages);
  const aiStreaming = useIdeStore((s) => s.aiStreaming);
  const projects = useIdeStore((s) => s.projects);
  const activeProjectId = useIdeStore((s) => s.activeProjectId);
  const activeFilePath = useIdeStore((s) => s.activeFilePath);

  const setModelSelection = useIdeStore((s) => s.setModelSelection);
  const sendChat = useIdeStore((s) => s.sendChat);
  const clearChat = useIdeStore((s) => s.clearChat);

  const [input, setInput] = useState('');
  const [attachedPaths, setAttachedPaths] = useState<string[]>([]);
  const [showFilePicker, setShowFilePicker] = useState(false);
  const [allowCodeEdits, setAllowCodeEdits] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const project = projects.find((p) => p.id === activeProjectId);
  const files = project?.files || [];

  useEffect(() => {
    if (activeFilePath && attachedPaths.length === 0) {
      setAttachedPaths([activeFilePath]);
    }
  }, [activeFilePath]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages]);

  const handleSelectChange = (val: string) => {
    if (val.startsWith('bp::')) {
      const bpId = val.slice(4);
      const bp = blueprints.find((b) => b.id === bpId);
      if (bp) {
        setModelSelection(bp.baseProvider, bp.baseModel, bp.id);
      }
      return;
    }
    const [provider, ...modelParts] = val.split('::');
    setModelSelection(provider as ProviderId, modelParts.join('::'), null);
  };

  const currentSelectValue = selectedBlueprintId
    ? `bp::${selectedBlueprintId}`
    : `${selectedProvider}::${selectedModel}`;

  const toggleFileAttach = (path: string) => {
    setAttachedPaths((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || aiStreaming) return;
    const text = input.trim();
    setInput('');
    await sendChat(text, attachedPaths, allowCodeEdits);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Model Selector Header */}
      <div className="space-y-2 border-b border-slate-800/80 p-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <select
            value={currentSelectValue}
            onChange={(e) => handleSelectChange(e.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-slate-700/80 bg-[#090C12] px-2.5 py-1.5 text-xs font-medium text-white outline-none focus:border-sky-400"
          >
            <optgroup label="★ Synapse Özel Modellerim">
              {blueprints.map((bp) => (
                <option key={bp.id} value={`bp::${bp.id}`}>
                  {bp.name} ({bp.baseProvider.toUpperCase()})
                </option>
              ))}
            </optgroup>
            {providers.map((p) => (
              <optgroup key={p.id} label={p.name}>
                {p.models.map((m) => (
                  <option key={`${p.id}::${m.id}`} value={`${p.id}::${m.id}`}>
                    {m.name} · {m.badge}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <button
            onClick={clearChat}
            title="Sohbeti Temizle"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px]">
          <label className="flex cursor-pointer items-center gap-1.5 text-slate-300">
            <input
              type="checkbox"
              checked={allowCodeEdits}
              onChange={(e) => setAllowCodeEdits(e.target.checked)}
              className="accent-sky-400"
            />
            <Wand2 className="h-3 w-3 text-sky-400" />
            Agent Kod Düzenleme
          </label>
          <ProviderPill provider={selectedProvider} compact />
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-2xl border p-3 ${
              msg.role === 'user'
                ? 'ml-6 border-sky-500/30 bg-sky-500/10 text-slate-100'
                : 'border-slate-800 bg-[#0E121B] text-slate-200'
            }`}
          >
            {msg.role === 'assistant' && (
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px]">
                <div className="flex items-center gap-1.5">
                  {msg.provider && <ProviderPill provider={msg.provider} compact />}
                  <span className="font-semibold text-slate-300">
                    {msg.blueprintName || msg.model}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400">
                  {msg.mode && (
                    <span
                      className={`rounded px-1.5 py-0.5 uppercase ${
                        msg.mode === 'sandbox'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {msg.mode}
                    </span>
                  )}
                  {msg.latencyMs ? <span>{msg.latencyMs}ms</span> : null}
                </div>
              </div>
            )}

            <div className="whitespace-pre-wrap leading-relaxed">
              {msg.content || (aiStreaming ? 'Düşünüyor...' : '')}
            </div>

            {msg.citations && msg.citations.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-2">
                {msg.citations.map((url, idx) => (
                  <a
                    key={idx}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] text-cyan-300 hover:bg-cyan-500/20"
                  >
                    <ExternalLink className="h-2.5 w-2.5" />
                    Kaynak {idx + 1}
                  </a>
                ))}
              </div>
            )}

            <ProposalCards proposals={msg.proposedChanges} />
          </div>
        ))}
      </div>

      {/* Prompt Box */}
      <form onSubmit={handleSend} className="border-t border-slate-800/90 bg-[#090C12] p-2.5">
        {/* Attached files */}
        <div className="mb-2 flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setShowFilePicker((v) => !v)}
            className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-300 hover:border-sky-400"
          >
            <AtSign className="h-3 w-3 text-sky-400" />
            Dosya Bağla
          </button>
          {attachedPaths.map((p) => (
            <button
              type="button"
              key={p}
              onClick={() => toggleFileAttach(p)}
              className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] text-sky-300 hover:bg-rose-500/20 hover:text-rose-200"
              title="Kaldırmak için tıklayın"
            >
              {p} ×
            </button>
          ))}
        </div>

        {showFilePicker && (
          <div className="mb-2 flex max-h-28 flex-wrap gap-1 overflow-y-auto rounded-lg border border-slate-800 bg-[#0E121B] p-1.5">
            {files.map((f) => {
              const active = attachedPaths.includes(f.path);
              return (
                <button
                  type="button"
                  key={f.path}
                  onClick={() => toggleFileAttach(f.path)}
                  className={`rounded px-2 py-0.5 text-[11px] ${
                    active
                      ? 'bg-sky-400 font-semibold text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {f.path}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend(e);
              }
            }}
            placeholder="AI'a ne kodlayacağını yaz (Enter = Gönder)..."
            className="max-h-32 flex-1 resize-none rounded-xl border border-slate-700/80 bg-[#0E121B] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            disabled={aiStreaming || !input.trim()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 transition hover:opacity-95 disabled:opacity-40"
          >
            {aiStreaming ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="mt-1.5 flex flex-wrap gap-1">
          {[
            'Yeni bir analitik banner ekle',
            'Koyu neon tema iyileştir',
            'Kodu incele ve optimize et',
          ].map((chip) => (
            <button
              type="button"
              key={chip}
              onClick={() => setInput(chip)}
              className="flex items-center gap-1 rounded-md bg-slate-900 px-2 py-0.5 text-[10px] text-slate-400 hover:text-sky-300"
            >
              <Sparkles className="h-2.5 w-2.5" />
              {chip}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}
