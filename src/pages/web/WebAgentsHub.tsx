import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Cpu,
  KeyRound,
  Loader2,
  MessageSquarePlus,
  Moon,
  Play,
  Plus,
  Send,
  Sliders,
  Sun,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { ProviderId, ThinkingEffort } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { AlloyLogo, ProviderPill } from '../../components/common/AlloyLogo';
import { MarkdownRenderer } from '../../components/common/MarkdownRenderer';
import { StudioTab } from '../../components/ai/StudioTab';

export function WebAgentsHub() {
  const user = useIdeStore((s) => s.user);
  const providers = useIdeStore((s) => s.providers);
  const blueprints = useIdeStore((s) => s.blueprints);
  const automations = useIdeStore((s) => s.automations);
  const messages = useIdeStore((s) => s.messages);
  const webChats = useIdeStore((s) => s.webChats);
  const activeWebChatId = useIdeStore((s) => s.activeWebChatId);
  const webTheme = useIdeStore((s) => s.webTheme);
  const hasOpenRouterEnv = useIdeStore((s) => s.hasOpenRouterEnv);
  const apiKeys = useIdeStore((s) => s.apiKeys);
  const aiStreaming = useIdeStore((s) => s.aiStreaming);
  const selectedProvider = useIdeStore((s) => s.selectedProvider);
  const selectedModel = useIdeStore((s) => s.selectedModel);
  const selectedBlueprintId = useIdeStore((s) => s.selectedBlueprintId);
  const thinkingEffort = useIdeStore((s) => s.thinkingEffort);

  const navigateWeb = useIdeStore((s) => s.navigateWeb);
  const toggleWebTheme = useIdeStore((s) => s.toggleWebTheme);
  const setModelSelection = useIdeStore((s) => s.setModelSelection);
  const setThinkingEffort = useIdeStore((s) => s.setThinkingEffort);
  const sendChat = useIdeStore((s) => s.sendChat);
  const createWebChat = useIdeStore((s) => s.createWebChat);
  const selectWebChat = useIdeStore((s) => s.selectWebChat);
  const deleteWebChat = useIdeStore((s) => s.deleteWebChat);
  const createAutomation = useIdeStore((s) => s.createAutomation);
  const runAutomationNow = useIdeStore((s) => s.runAutomationNow);
  const deleteAutomation = useIdeStore((s) => s.deleteAutomation);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);

  const [section, setSection] = useState<'chat' | 'automations' | 'studio' | 'customize'>('chat');
  const paperMode = webTheme === 'light';
  const [prompt, setPrompt] = useState('');
  const [showLearnModal, setShowLearnModal] = useState(false);

  const [autoName, setAutoName] = useState('');
  const [autoSchedule, setAutoSchedule] = useState('Her sabah 09:00');
  const [autoPrompt, setAutoPrompt] = useState('');
  const [autoProvider, setAutoProvider] = useState<ProviderId>('deepseek');
  const [runningAutoId, setRunningAutoId] = useState<string | null>(null);

  const [rulesText, setRulesText] = useState(
    `# ALLOY.md — Proje Kuralları\n- TypeScript strict kullan\n- Yeni bileşenler modüler olsun\n- API anahtarlarını sadece server/.env üzerinde tut\n`
  );
  const [mcpConfig, setMcpConfig] = useState(
    JSON.stringify(
      {
        mcpServers: {
          rea: { command: 'npx', args: ['-y', 'rea-agents'] },
          github: { command: 'npx', args: ['-y', '@modelcontextprotocol/server-github'] },
        },
      },
      null,
      2
    )
  );

  const currentSelectValue = selectedBlueprintId
    ? `bp::${selectedBlueprintId}`
    : `${selectedProvider}::${selectedModel}`;

  const handleModelChange = (val: string) => {
    if (val.startsWith('bp::')) {
      const bp = blueprints.find((b) => b.id === val.slice(4));
      if (bp) setModelSelection(bp.baseProvider, bp.baseModel, bp.id);
      return;
    }
    const [p, ...m] = val.split('::');
    setModelSelection(p as ProviderId, m.join('::'), null);
  };

  const handleSubmitChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || aiStreaming) return;
    const text = prompt.trim();
    setPrompt('');
    await sendChat(text, [], true);
  };

  const handleCreateAuto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!autoName.trim() || !autoPrompt.trim()) return;
    const prov = providers.find((p) => p.id === autoProvider);
    await createAutomation({
      name: autoName.trim(),
      schedule: autoSchedule.trim(),
      prompt: autoPrompt.trim(),
      provider: autoProvider,
      model: prov?.models[0]?.id || 'deepseek/deepseek-v4-pro',
    });
    setAutoName('');
    setAutoPrompt('');
  };

  const realConversation = messages.filter((m) => m.id !== 'welcome-msg');
  const hasAnyLiveKey =
    hasOpenRouterEnv || Object.values(apiKeys || {}).some((k) => Boolean(k && k.trim()));

  const shellBg = paperMode
    ? 'bg-[#FAFAF7] text-[#111214]'
    : 'bg-[#121210] text-stone-100';
  const sidebarBg = paperMode
    ? 'border-[#E6E4DD] bg-white'
    : 'border-[#272623] bg-[#161513]';
  const cardSurface = paperMode
    ? 'border-[#E6E4DD] bg-white'
    : 'border-[#2A2926] bg-[#1A1917]';
  const inputSurface = paperMode
    ? 'border-[#E6E4DD] bg-[#FAFAF7] text-[#111214]'
    : 'border-[#2E2D2A] bg-[#121210] text-stone-100';

  return (
    <div className={`flex h-screen w-screen overflow-hidden transition-colors duration-200 ${shellBg}`}>
      {/* Left Sidebar */}
      <aside className={`flex w-64 shrink-0 flex-col border-r p-3 text-xs ${sidebarBg}`}>
        <div className="mb-4 flex items-center justify-between px-1">
          <button
            onClick={() => navigateWeb('home')}
            className="flex items-center gap-2 font-extrabold"
          >
            <AlloyLogo size={26} />
            <span>Alloy Agents</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleWebTheme}
              title="Açık / Koyu Tema"
              className={`rounded-lg p-1.5 transition ${
                paperMode ? 'bg-[#F3F2EC] text-[#111214]' : 'bg-[#232220] text-amber-300'
              }`}
            >
              {paperMode ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={() => navigateWeb('ide')}
              className="rounded-lg bg-[#FF542E] px-2.5 py-1 text-[10px] font-bold text-white"
            >
              IDE
            </button>
          </div>
        </div>

        <div className="space-y-1">
          {[
            { id: 'chat', label: 'New Chat', icon: MessageSquarePlus, iconColor: 'text-[#FF542E]' },
            { id: 'automations', label: 'Automations', icon: Clock, iconColor: 'text-[#10B981]', badge: automations.length },
            { id: 'studio', label: 'Synapse Studio', icon: Cpu, iconColor: 'text-[#F59E0B]', badge: '9 AI' },
            { id: 'customize', label: 'Customize (Rules / MCP)', icon: Sliders, iconColor: 'text-[#E11D48]' },
          ].map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setSection(item.id as typeof section);
                  if (item.id === 'chat') createWebChat();
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 font-semibold transition ${
                  active
                    ? paperMode
                      ? 'bg-[#111214] text-white'
                      : 'bg-[#262522] text-white'
                    : paperMode
                      ? 'text-[#52524E] hover:bg-[#F3F2EC] hover:text-[#111214]'
                      : 'text-stone-300 hover:bg-[#22211E]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${active ? 'text-[#FF542E]' : item.iconColor}`} />
                  {item.label}
                </span>
                {'badge' in item && item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      paperMode ? 'bg-[#F3F2EC] text-[#111214]' : 'bg-white/10 text-stone-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex items-center justify-between px-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Chats ({webChats.length})
          </span>
          <button
            onClick={() => {
              setSection('chat');
              createWebChat();
            }}
            title="Yeni Sohbet"
            className="rounded p-0.5 text-stone-400 hover:bg-white/10 hover:text-[#FF542E]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="mt-1.5 flex-1 space-y-1 overflow-y-auto px-1 text-[11px] text-stone-400">
          {webChats.map((chat) => {
            const isCurr = chat.id === activeWebChatId && section === 'chat';
            return (
              <div
                key={chat.id}
                className={`group flex items-center justify-between rounded-lg px-2.5 py-1.5 transition ${
                  isCurr
                    ? paperMode
                      ? 'bg-[#F3F2EC] font-semibold text-[#111214]'
                      : 'bg-white/10 font-semibold text-white'
                    : paperMode
                      ? 'text-[#52524E] hover:bg-[#F3F2EC]'
                      : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                }`}
              >
                <button
                  onClick={() => {
                    selectWebChat(chat.id);
                    setSection('chat');
                  }}
                  className="min-w-0 flex-1 truncate text-left"
                >
                  {chat.title}
                </button>
                {webChats.length > 1 && (
                  <button
                    onClick={() => deleteWebChat(chat.id)}
                    title="Sohbeti sil"
                    className="ml-1 opacity-0 transition group-hover:opacity-100 hover:text-rose-400"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className={`mt-auto space-y-2 border-t pt-3 ${paperMode ? 'border-[#E6E4DD]' : 'border-[#272623]'}`}>
          <button
            onClick={() => setUiFlags({ showGatewayModal: true })}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 font-bold transition ${cardSurface}`}
          >
            <span className="flex items-center gap-2">
              <KeyRound className="h-3.5 w-3.5 text-[#F59E0B]" />
              API Key Bağla
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                hasAnyLiveKey
                  ? 'bg-[#10B981]/15 text-[#10B981]'
                  : 'bg-[#F59E0B]/15 text-[#F59E0B]'
              }`}
            >
              {hasAnyLiveKey ? 'LIVE' : 'SANDBOX'}
            </span>
          </button>

          <button
            onClick={() => navigateWeb('pricing')}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 font-bold transition ${cardSurface}`}
          >
            <span className="flex items-center gap-2">
              <Zap className="h-3.5 w-3.5 text-[#FF542E]" />
              Upgrade your plan
            </span>
            <span className="text-[10px] text-[#10B981]">
              {user ? user.plan.toUpperCase() : 'FREE'}
            </span>
          </button>

          <button
            onClick={() =>
              user
                ? setUiFlags({ showUsageModal: true })
                : setUiFlags({ showAuthModal: true })
            }
            className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left hover:opacity-85"
          >
            <div className="min-w-0">
              <div className="truncate font-bold">
                {user ? user.name : 'Giriş Yap / Demo'}
              </div>
              <div className="text-[10px] text-stone-400">
                {user ? `${user.credits} Kredi · View Usage` : 'Başlamak için tıkla'}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {section === 'chat' && (
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-6">
            {realConversation.length === 0 ? (
              <div className="w-full max-w-2xl space-y-4">
                <button
                  onClick={() => navigateWeb('pricing')}
                  className={`tactile-btn flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-xs font-medium ${cardSurface}`}
                >
                  <span>
                    Astra 6.3, Fable 5.2, Gemini 4 &amp; DeepSeek V4 — Planını Yükselt ($20 / $100 / $200)
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#FF542E]" />
                </button>

                <form
                  onSubmit={handleSubmitChat}
                  className={`rounded-3xl border p-5 shadow-2xl ${cardSurface}`}
                >
                  <textarea
                    rows={4}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleSubmitChat(e);
                      }
                    }}
                    placeholder="Astra 6.3, Fable 5.2, Gemini 4 veya DeepSeek V4 ile kod yaz, hata ayıkla, planla..."
                    className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-stone-500"
                  />

                  <div
                    className={`mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3 ${
                      paperMode ? 'border-[#E6E4DD]' : 'border-[#2A2926]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={currentSelectValue}
                        onChange={(e) => handleModelChange(e.target.value)}
                        className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium outline-none ${inputSurface}`}
                      >
                        <optgroup label="★ Synapse Özel Modellerim">
                          {blueprints.map((bp) => (
                            <option key={bp.id} value={`bp::${bp.id}`}>
                              {bp.name}
                            </option>
                          ))}
                        </optgroup>
                        {providers.map((p) => (
                          <optgroup key={p.id} label={p.name}>
                            {p.models.map((m) => (
                              <option key={`${p.id}::${m.id}`} value={`${p.id}::${m.id}`}>
                                {m.name} ({m.creditMultiplier}x)
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>

                      <div
                        className={`flex rounded-xl border p-0.5 text-[11px] font-semibold ${inputSurface}`}
                      >
                        {(['low', 'medium', 'high'] as ThinkingEffort[]).map((eff) => (
                          <button
                            type="button"
                            key={eff}
                            onClick={() => setThinkingEffort(eff)}
                            className={`rounded-lg px-2.5 py-1 capitalize transition ${
                              thinkingEffort === eff
                                ? 'bg-[#FF542E] text-white'
                                : 'text-stone-400 hover:text-stone-200'
                            }`}
                          >
                            {eff}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={!prompt.trim() || aiStreaming}
                      className="tactile-btn flex h-9 w-9 items-center justify-center rounded-full bg-[#FF542E] text-white shadow-md shadow-[#FF542E]/25 disabled:opacity-40"
                    >
                      {aiStreaming ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </form>

                <div
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-xs ${cardSurface}`}
                >
                  <div className="flex items-center gap-3">
                    <BookOpen className="h-4 w-4 text-[#F59E0B]" />
                    <div>
                      <div className="font-bold">Alloy Learn</div>
                      <div className="text-[11px] text-stone-400">
                        9 AI modelini, Thinking Effort ve Desktop Git Worktrees akışını keşfet.
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowLearnModal(true)}
                    className={`tactile-btn rounded-xl border px-3 py-1.5 font-semibold ${inputSurface}`}
                  >
                    Start Learning
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex h-full w-full max-w-3xl flex-col">
                <div className="flex-1 space-y-3 overflow-y-auto pb-4">
                  {realConversation.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-2xl border p-4 text-xs ${
                        m.role === 'user'
                          ? 'ml-12 border-[#FF542E]/40 bg-[#FF542E]/10'
                          : cardSurface
                      }`}
                    >
                      {m.role === 'assistant' && m.provider && (
                        <div className="mb-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <ProviderPill
                              provider={m.provider}
                              theme={paperMode ? 'light' : 'dark'}
                            />
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                m.mode === 'sandbox'
                                  ? 'bg-[#F59E0B]/15 text-[#F59E0B]'
                                  : 'bg-[#10B981]/15 text-[#10B981]'
                              }`}
                            >
                              {m.mode === 'sandbox' ? 'Sandbox' : 'Canlı API'}
                            </span>
                          </div>
                          <span className="text-[10px] text-stone-400">
                            {m.model} · Effort: {m.thinkingEffort || 'medium'}
                          </span>
                        </div>
                      )}
                      <MarkdownRenderer
                        content={m.content || (aiStreaming ? 'Düşünüyor...' : '')}
                        theme={paperMode ? 'light' : 'dark'}
                      />
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleSubmitChat}
                  className={`flex flex-wrap items-center gap-2 rounded-2xl border p-2.5 ${cardSurface}`}
                >
                  <select
                    value={currentSelectValue}
                    onChange={(e) => handleModelChange(e.target.value)}
                    className={`rounded-xl border px-2 py-1.5 text-[11px] font-medium outline-none ${inputSurface}`}
                  >
                    <optgroup label="★ Synapse Özel Modellerim">
                      {blueprints.map((bp) => (
                        <option key={bp.id} value={`bp::${bp.id}`}>
                          {bp.name}
                        </option>
                      ))}
                    </optgroup>
                    {providers.map((p) => (
                      <optgroup key={p.id} label={p.name}>
                        {p.models.map((m) => (
                          <option key={`${p.id}::${m.id}`} value={`${p.id}::${m.id}`}>
                            {m.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <input
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Devam et..."
                    className="min-w-[160px] flex-1 bg-transparent px-2 text-xs outline-none"
                  />
                  <button
                    type="submit"
                    disabled={aiStreaming || !prompt.trim()}
                    className="rounded-xl bg-[#FF542E] px-4 py-1.5 text-xs font-bold text-white disabled:opacity-40"
                  >
                    {aiStreaming ? 'Yazıyor...' : 'Gönder'}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {section === 'automations' && (
          <div className="mx-auto w-full max-w-4xl flex-1 overflow-y-auto p-8 text-xs">
            <h2 className="text-xl font-extrabold">Alloy Web Automations</h2>
            <p className="mt-1 text-stone-400">
              DeepSeek, Qwen, Claude veya Gemini ajanlarını belirlenen periyotlarla arka planda çalıştırın.
            </p>

            <form
              onSubmit={handleCreateAuto}
              className={`mt-5 grid gap-3 rounded-2xl border p-4 sm:grid-cols-2 ${cardSurface}`}
            >
              <input
                required
                value={autoName}
                onChange={(e) => setAutoName(e.target.value)}
                placeholder="Otomasyon Adı (ör: Günlük Güvenlik & PR Özeti)"
                className={`rounded-xl border px-3 py-2 outline-none ${inputSurface}`}
              />
              <input
                value={autoSchedule}
                onChange={(e) => setAutoSchedule(e.target.value)}
                placeholder="Zamanlama (ör: Her gün 09:00)"
                className={`rounded-xl border px-3 py-2 outline-none ${inputSurface}`}
              />
              <select
                value={autoProvider}
                onChange={(e) => setAutoProvider(e.target.value as ProviderId)}
                className={`rounded-xl border px-3 py-2 ${inputSurface}`}
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="tactile-btn flex items-center justify-center gap-1.5 rounded-xl bg-[#FF542E] font-bold text-white"
              >
                <Plus className="h-4 w-4" />
                Otomasyon Ekle
              </button>
              <textarea
                required
                rows={2}
                value={autoPrompt}
                onChange={(e) => setAutoPrompt(e.target.value)}
                placeholder="Ajanın çalıştıracağı görev talimatı..."
                className={`rounded-xl border p-3 outline-none sm:col-span-2 ${inputSurface}`}
              />
            </form>

            <div className="mt-6 space-y-3">
              {automations.map((job) => (
                <div key={job.id} className={`rounded-2xl border p-4 ${cardSurface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold">{job.name}</div>
                      <div className="text-[11px] text-stone-400">
                        {job.schedule} · {job.model}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        disabled={runningAutoId === job.id}
                        onClick={async () => {
                          setRunningAutoId(job.id);
                          try {
                            await runAutomationNow(job.id);
                          } finally {
                            setRunningAutoId(null);
                          }
                        }}
                        className="flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1.5 font-bold text-white"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        {runningAutoId === job.id ? 'Çalışıyor...' : 'Şimdi Çalıştır'}
                      </button>
                      <button
                        onClick={() => deleteAutomation(job.id)}
                        className="rounded-lg p-1.5 text-stone-400 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-stone-400">{job.prompt}</p>
                  {job.lastSummary && (
                    <div className={`mt-3 rounded-xl border p-3 font-mono text-[11px] ${inputSurface}`}>
                      <div className="mb-1 text-[10px] text-[#10B981]">
                        Son Çalışma: {job.lastRunAt}
                      </div>
                      {job.lastSummary}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'studio' && (
          <div className="mx-auto flex h-full w-full max-w-2xl flex-col overflow-hidden p-4">
            <StudioTab />
          </div>
        )}

        {section === 'customize' && (
          <div className="mx-auto w-full max-w-4xl flex-1 space-y-5 overflow-y-auto p-8 text-xs">
            <h2 className="text-xl font-extrabold">
              Customize — Kurallar (ALLOY.md) &amp; MCP Sunucuları
            </h2>
            <div>
              <label className="mb-1.5 block font-semibold">
                Global Workspace Kuralları (`ALLOY.md` / `.cursorrules` uyumlu)
              </label>
              <textarea
                rows={7}
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                className={`w-full rounded-xl border p-3 font-mono outline-none ${cardSurface}`}
              />
            </div>
            <div>
              <label className="mb-1.5 block font-semibold">
                MCP Sunucu Yapılandırması (`mcp.json`)
              </label>
              <textarea
                rows={9}
                value={mcpConfig}
                onChange={(e) => setMcpConfig(e.target.value)}
                className={`w-full rounded-xl border p-3 font-mono text-[#10B981] outline-none ${cardSurface}`}
              />
            </div>
          </div>
        )}
      </main>

      {showLearnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className={`max-w-lg rounded-3xl border p-6 text-xs shadow-2xl ${cardSurface}`}>
            <h3 className="text-base font-extrabold">Alloy Hızlı Başlangıç Rehberi</h3>
            <ul className="mt-3 space-y-2 leading-relaxed text-stone-400">
              <li>
                <strong>1. Thinking Effort:</strong> Basit işlerde `Low`, zor mimaride `High` seçerek kredini optimize et.
              </li>
              <li>
                <strong>2. Çinli Modeller Avantajı:</strong> DeepSeek V4, Qwen 3.8 ve Kimi ile aynı kredi havuzunda katbekat fazla istek at.
              </li>
              <li>
                <strong>3. Masaüstü IDE:</strong> `npm run dev:desktop` ile gerçek PowerShell, Git Worktrees ve OpenVSX deneyimine geç.
              </li>
            </ul>
            <button
              onClick={() => setShowLearnModal(false)}
              className="mt-5 w-full rounded-full bg-[#FF542E] py-2 font-bold text-white"
            >
              Anladım
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
