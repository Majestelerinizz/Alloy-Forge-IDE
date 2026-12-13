import React, { useEffect, useRef, useState } from 'react';
import {
  AtSign,
  BarChart3,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileCode2,
  FolderSearch,
  GitCompare,
  Loader2,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  ShieldAlert,
  Slash,
  Sparkles,
  Square,
  Swords,
  Terminal,
  Workflow,
  X,
} from 'lucide-react';
import type { ProviderId, ThinkingEffort } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { ArenaTab } from '../ai/ArenaTab';
import { PipelineTab } from '../ai/PipelineTab';
import { ProposalCards } from '../ai/ProposalCards';
import { StudioTab } from '../ai/StudioTab';
import { ProviderPill } from '../common/AlloyLogo';
import { MarkdownRenderer } from '../common/MarkdownRenderer';

const SKILLS = [
  { cmd: '/plan', desc: 'Önce dosya değişim planı çıkar' },
  { cmd: '/review', desc: 'Güvenlik ve bug denetimi yap' },
  { cmd: '/fix', desc: 'Hataları tespit edip onar' },
  { cmd: '/refactor', desc: 'Kodu modülerleştir ve temizle' },
];

export function AgentSidebar() {
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const aiTab = useIdeStore((s) => s.aiTab);
  const providers = useIdeStore((s) => s.providers);
  const blueprints = useIdeStore((s) => s.blueprints);
  const user = useIdeStore((s) => s.user);
  const selectedProvider = useIdeStore((s) => s.selectedProvider);
  const selectedModel = useIdeStore((s) => s.selectedModel);
  const selectedBlueprintId = useIdeStore((s) => s.selectedBlueprintId);
  const thinkingEffort = useIdeStore((s) => s.thinkingEffort);
  const agentSessions = useIdeStore((s) => s.agentSessions);
  const activeSessionId = useIdeStore((s) => s.activeSessionId);
  const messages = useIdeStore((s) => s.messages);
  const aiStreaming = useIdeStore((s) => s.aiStreaming);
  const autonomousMode = useIdeStore((s) => s.autonomousMode);
  const agentLoopRunning = useIdeStore((s) => s.agentLoopRunning);
  const agentLoopSteps = useIdeStore((s) => s.agentLoopSteps);
  const checkpoints = useIdeStore((s) => s.checkpoints);
  const pendingProposals = useIdeStore((s) => s.pendingProposals);
  const workspacePath = useIdeStore((s) => s.workspacePath);
  const openTabs = useIdeStore((s) => s.openTabs);
  const activeFilePath = useIdeStore((s) => s.activeFilePath);

  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const setModelSelection = useIdeStore((s) => s.setModelSelection);
  const setThinkingEffort = useIdeStore((s) => s.setThinkingEffort);
  const createAgentSession = useIdeStore((s) => s.createAgentSession);
  const selectAgentSession = useIdeStore((s) => s.selectAgentSession);
  const closeAgentSession = useIdeStore((s) => s.closeAgentSession);
  const sendChat = useIdeStore((s) => s.sendChat);
  const runAutonomousAgent = useIdeStore((s) => s.runAutonomousAgent);
  const stopAutonomousAgent = useIdeStore((s) => s.stopAutonomousAgent);
  const rollbackCheckpoint = useIdeStore((s) => s.rollbackCheckpoint);
  const setPendingDiff = useIdeStore((s) => s.setPendingDiff);
  const applyProposals = useIdeStore((s) => s.applyProposals);
  const showToast = useIdeStore((s) => s.showToast);

  const [input, setInput] = useState('');
  const [attachedPaths, setAttachedPaths] = useState<string[]>([]);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [showEffortSub, setShowEffortSub] = useState(true);
  const [showSkills, setShowSkills] = useState(false);
  const [cmdOutput, setCmdOutput] = useState<Record<string, string>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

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

  const activeBlueprint = blueprints.find((b) => b.id === selectedBlueprintId);
  const activeProviderMeta = providers.find((p) => p.id === selectedProvider);
  const activeModelMeta = activeProviderMeta?.models.find((m) => m.id === selectedModel);
  const activeModelLabel =
    activeBlueprint?.name || activeModelMeta?.name || selectedModel;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || aiStreaming || agentLoopRunning) return;
    const text = input.trim();
    setInput('');
    if (autonomousMode) {
      await runAutonomousAgent(text);
    } else {
      await sendChat(text, attachedPaths, true);
    }
  };

  const runAgentCommand = async (cmd: string) => {
    if (!window.alloy || !workspacePath) {
      showToast('Komut çalıştırmak için Masaüstü IDE’de yerel klasör açın.');
      return;
    }
    const res = await window.alloy.terminal.runOneShot(workspacePath, cmd);
    setCmdOutput((prev) => ({
      ...prev,
      [cmd]: `Exit ${res.exitCode}:\n${res.output || '(Çıktı yok)'}`,
    }));
  };

  const totalAddedLines = pendingProposals.reduce(
    (acc, p) => acc + p.content.split(/\r?\n/).length,
    0
  );

  const isDark = ideTheme === 'dark';

  return (
    <aside
      className={`flex h-full w-[400px] shrink-0 flex-col border-l text-xs transition-colors ${
        isDark
          ? 'border-[#262522] bg-[#141311] text-[#E7E5DF]'
          : 'border-[#E6E4DD] bg-[#F7F6F1] text-[#141413]'
      }`}
    >
      {/* Top Agent Session Tabs */}
      <div
        className={`flex items-center justify-between border-b px-2 py-1.5 ${
          isDark ? 'border-[#262522] bg-[#161513]' : 'border-[#E6E4DD] bg-[#F3F2EC]'
        }`}
      >
        <div className="flex flex-1 items-center gap-1 overflow-x-auto">
          {agentSessions.map((sess) => (
            <div
              key={sess.id}
              className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                sess.id === activeSessionId
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:bg-slate-800/50'
              }`}
            >
              <button onClick={() => selectAgentSession(sess.id)}>
                {sess.title}
              </button>
              {agentSessions.length > 1 && (
                <button
                  onClick={() => closeAgentSession(sess.id)}
                  className="text-slate-500 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          onClick={() => createAgentSession()}
          title="Yeni Paralel Ajan Sekmesi"
          className="ml-1 rounded-lg p-1 text-stone-400 hover:bg-white/10 hover:text-[#F59E0B]"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Mode Switcher */}
      <div
        className={`grid grid-cols-4 gap-1 border-b p-1.5 ${
          isDark ? 'border-[#262522] bg-[#121210]' : 'border-[#E6E4DD] bg-[#F3F2EC]'
        }`}
      >
        {[
          { id: 'chat', label: 'Agent', icon: MessageSquare },
          { id: 'pipeline', label: 'Pipeline', icon: Workflow },
          { id: 'arena', label: 'Arena', icon: Swords },
          { id: 'studio', label: 'Studio', icon: Cpu },
        ].map((t) => {
          const Icon = t.icon;
          const active = aiTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setUiFlags({ aiTab: t.id as typeof aiTab })}
              className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                active
                  ? 'bg-[#FF542E]/15 text-[#FF542E] ring-1 ring-[#FF542E]/40'
                  : isDark
                    ? 'text-[#9C9990] hover:bg-white/5 hover:text-white'
                    : 'text-[#57544F] hover:bg-black/5 hover:text-black'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {aiTab === 'chat' ? (
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-2xl border p-3 ${
                  msg.role === 'user'
                    ? 'ml-6 border-[#FF542E]/40 bg-[#FF542E]/10'
                    : isDark
                      ? 'border-[#2A2926] bg-[#1A1917] text-[#E7E5DF]'
                      : 'border-[#E6E4DD] bg-white text-[#141413]'
                }`}
              >
                {msg.role === 'assistant' && msg.provider && (
                  <div className="mb-1.5 flex items-center justify-between text-[10px]">
                    <div className="flex items-center gap-1.5">
                      <ProviderPill provider={msg.provider} compact />
                      <span className="font-semibold text-slate-300">
                        {msg.blueprintName || msg.model}
                      </span>
                    </div>
                    <span className="uppercase text-slate-500">
                      {msg.thinkingEffort || 'medium'}
                    </span>
                  </div>
                )}

                <MarkdownRenderer
                  content={msg.content || (aiStreaming ? 'Düşünüyor...' : '')}
                  theme={isDark ? 'dark' : 'light'}
                  compact
                />

                <ProposalCards proposals={msg.proposedChanges} />

                {msg.suggestedCommands && msg.suggestedCommands.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {msg.suggestedCommands.map((cmd, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-slate-700 bg-[#090B10] p-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <code className="flex items-center gap-1.5 font-mono text-[11px] text-emerald-300">
                            <Terminal className="h-3 w-3" />
                            {cmd}
                          </code>
                          <button
                            onClick={() => void runAgentCommand(cmd)}
                            className="rounded bg-emerald-400 px-2 py-0.5 text-[10px] font-bold text-slate-950"
                          >
                            Çalıştır
                          </button>
                        </div>
                        {cmdOutput[cmd] && (
                          <pre className="mt-1.5 max-h-24 overflow-auto font-mono text-[10px] text-slate-400">
                            {cmdOutput[cmd]}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Autonomous Tool Loop Steps Timeline */}
          {agentLoopSteps.length > 0 && (
            <div
              className={`mx-2.5 mb-2 max-h-48 space-y-1.5 overflow-y-auto rounded-xl border p-2.5 text-[11px] ${
                isDark
                  ? 'border-[#2E2D2A] bg-[#161513]'
                  : 'border-[#E6E4DD] bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-extrabold text-[#FF542E]">
                  <Bot className="h-3.5 w-3.5" />
                  Otonom Ajan Adımları ({agentLoopSteps.length})
                </span>
                {checkpoints.length > 0 && (
                  <button
                    onClick={() => void rollbackCheckpoint(checkpoints[0].id)}
                    className="flex items-center gap-1 rounded bg-[#F59E0B]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#F59E0B] hover:bg-[#F59E0B]/25"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    Geri Al
                  </button>
                )}
              </div>

              {agentLoopSteps.map((st) => {
                const Icon =
                  st.tool === 'run_command'
                    ? Terminal
                    : st.tool === 'search_code' || st.tool === 'list_files'
                      ? FolderSearch
                      : st.tool === 'edit_file' || st.tool === 'read_file'
                        ? FileCode2
                        : st.status === 'blocked'
                          ? ShieldAlert
                          : Sparkles;
                return (
                  <details
                    key={st.step}
                    className={`rounded-lg border px-2 py-1.5 ${
                      isDark ? 'border-[#262522] bg-[#111110]' : 'border-[#E6E4DD] bg-[#FAFAF7]'
                    }`}
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <Icon className="h-3 w-3 shrink-0 text-[#F59E0B]" />
                        <span className="font-mono text-[10px] font-bold">
                          #{st.step} {st.tool}
                        </span>
                        <span className="truncate opacity-75">
                          {st.args.path || st.args.command || st.args.query || ''}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                          st.status === 'running'
                            ? 'bg-[#F59E0B]/20 text-[#F59E0B]'
                            : st.status === 'ok'
                              ? 'bg-[#10B981]/20 text-[#10B981]'
                              : 'bg-rose-500/20 text-rose-400'
                        }`}
                      >
                        {st.status === 'running'
                          ? 'Çalışıyor...'
                          : st.exitCode !== undefined
                            ? `Exit ${st.exitCode}`
                            : st.status}
                      </span>
                    </summary>
                    <div className="mt-1.5 space-y-1 border-t border-inherit pt-1.5 text-[10px] opacity-85">
                      <div>{st.thought}</div>
                      {st.output && (
                        <pre className="max-h-24 overflow-auto rounded bg-black/25 p-1.5 font-mono text-[9.5px]">
                          {st.output}
                        </pre>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          )}

          {/* Pending Files Changed + Review Bar */}
          {pendingProposals.length > 0 && (
            <div className="mx-2.5 mb-2 flex items-center justify-between rounded-xl border border-slate-700 bg-[#151923] px-3 py-2 text-[11px]">
              <div>
                <span className="font-semibold text-white">
                  {pendingProposals.length} files changed
                </span>{' '}
                <span className="text-emerald-400">+{totalAddedLines}</span>{' '}
                <span className="text-rose-400">-0</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPendingDiff(pendingProposals[0])}
                  className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 font-semibold text-white hover:bg-slate-700"
                >
                  <GitCompare className="h-3 w-3 text-amber-300" />
                  Review
                </button>
                <button
                  onClick={() => void applyProposals(pendingProposals)}
                  className="flex items-center gap-1 rounded-lg bg-emerald-400 px-2.5 py-1 font-bold text-slate-950"
                >
                  <Check className="h-3 w-3" />
                  Uygula
                </button>
              </div>
            </div>
          )}

          {/* Composer */}
          <div className="relative border-t border-slate-800/80 bg-[#0B0E14] p-2.5">
            {/* Antigravity Style Model + Thinking Effort + View Usage Popover */}
            {showModelMenu && (
              <div
                className={`absolute bottom-28 left-2.5 right-2.5 z-50 rounded-2xl border p-2 shadow-2xl ${
                  isDark
                    ? 'border-[#2E2D2A] bg-[#1A1917] text-[#E7E5DF]'
                    : 'border-[#E6E4DD] bg-white text-[#141413]'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between px-2 py-1 text-[11px] font-bold opacity-70">
                  <span>Model &amp; Thinking Effort (9 Sağlayıcı)</span>
                  <button onClick={() => setShowModelMenu(false)}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                  <div className="px-2 pt-1 text-[10px] font-bold uppercase text-[#FF542E]">
                    Synapse Özel Modeller
                  </div>
                  {blueprints.map((bp) => (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => {
                        setModelSelection(bp.baseProvider, bp.baseModel, bp.id);
                        setShowModelMenu(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] ${
                        selectedBlueprintId === bp.id
                          ? 'bg-[#FF542E]/15 font-semibold text-[#FF542E]'
                          : isDark
                            ? 'hover:bg-white/5'
                            : 'hover:bg-black/5'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-medium">
                        <Sparkles className="h-3 w-3 text-[#FF542E]" />
                        {bp.name}
                      </span>
                      <span className="text-[10px] opacity-60">{bp.baseProvider}</span>
                    </button>
                  ))}

                  {providers.map((p) => (
                    <div key={p.id}>
                      <div className="mt-1.5 px-2 text-[10px] font-bold uppercase opacity-55">
                        {p.name} {p.region === 'cn' ? '· Eco CN' : ''}
                      </div>
                      {p.models.map((m) => (
                        <button
                          key={`${p.id}-${m.id}`}
                          type="button"
                          onClick={() => {
                            setModelSelection(p.id, m.id, null);
                            setShowModelMenu(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] ${
                            !selectedBlueprintId &&
                            selectedProvider === p.id &&
                            selectedModel === m.id
                              ? 'bg-[#FF542E]/15 font-semibold text-[#FF542E]'
                              : isDark
                                ? 'hover:bg-white/5'
                                : 'hover:bg-black/5'
                          }`}
                        >
                          <span className="font-medium">{m.name}</span>
                          <span className="text-[10px] opacity-60">
                            {m.badge} · {m.creditMultiplier}x
                          </span>
                        </button>
                      ))}
                    </div>
                  ))}
                </div>

                {/* Thinking Effort Submenu */}
                <div
                  className={`mt-2 border-t pt-2 ${
                    isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setShowEffortSub((v) => !v)}
                    className="flex w-full items-center justify-between px-2 py-1 text-[11px] font-semibold"
                  >
                    <span>Thinking effort</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  {showEffortSub && (
                    <div className="mt-1 grid grid-cols-3 gap-1 px-1">
                      {(['low', 'medium', 'high'] as ThinkingEffort[]).map((eff) => (
                        <button
                          key={eff}
                          type="button"
                          onClick={() => setThinkingEffort(eff)}
                          className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] capitalize ${
                            thinkingEffort === eff
                              ? 'bg-[#FF542E] font-bold text-white'
                              : isDark
                                ? 'bg-[#111110] text-[#C8C4BC] hover:bg-white/10'
                                : 'bg-[#F3F2EC] text-[#141413] hover:bg-black/10'
                          }`}
                        >
                          {thinkingEffort === eff && <Check className="h-3 w-3" />}
                          {eff}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* View Usage + Plan Footer */}
                <div
                  className={`mt-2 border-t pt-2 ${
                    isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowModelMenu(false);
                      setUiFlags({ showUsageModal: true });
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] ${
                      isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <BarChart3 className="h-3.5 w-3.5 text-[#F59E0B]" />
                      View Usage ({user?.credits ?? 0} Kredi)
                    </span>
                    <span className="font-bold text-[#10B981]">
                      {user ? user.plan.toUpperCase() : 'PRO'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Attached context & skills + Autonomous Mode chips */}
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setUiFlags({ autonomousMode: !autonomousMode })}
                  title="Otonom Döngü: dosya okuma, düzenleme ve build/test doğrulaması"
                  className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                    autonomousMode
                      ? 'bg-[#FF542E]/20 text-[#FF542E] ring-1 ring-[#FF542E]/40'
                      : isDark
                        ? 'bg-[#1F1E1B] text-[#9C9990]'
                        : 'bg-[#EAE8E1] text-[#57544F]'
                  }`}
                >
                  <Bot className="h-2.5 w-2.5" />
                  Otonom: {autonomousMode ? 'Açık' : 'Sohbet'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSkills((v) => !v)}
                  className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] transition ${
                    isDark
                      ? 'bg-[#1F1E1B] text-[#C8C4BC] hover:text-white'
                      : 'bg-[#EAE8E1] text-[#3F3E3A] hover:text-black'
                  }`}
                >
                  <Slash className="h-2.5 w-2.5 text-[#FF542E]" /> Skills
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeFilePath && !attachedPaths.includes(activeFilePath)) {
                      setAttachedPaths((p) => [...p, activeFilePath]);
                    }
                  }}
                  className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] transition ${
                    isDark
                      ? 'bg-[#1F1E1B] text-[#C8C4BC] hover:text-white'
                      : 'bg-[#EAE8E1] text-[#3F3E3A] hover:text-black'
                  }`}
                >
                  <AtSign className="h-2.5 w-2.5 text-[#F59E0B]" /> Aktif Dosya
                </button>
                {attachedPaths.map((p) => (
                  <button
                    type="button"
                    key={p}
                    onClick={() =>
                      setAttachedPaths((prev) => prev.filter((item) => item !== p))
                    }
                    className="rounded bg-[#FF542E]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#FF542E]"
                  >
                    {p.split('/').pop()} ×
                  </button>
                ))}
              </div>

              {agentLoopRunning && (
                <button
                  type="button"
                  onClick={stopAutonomousAgent}
                  className="flex items-center gap-1 rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-400 hover:bg-rose-500/30"
                >
                  <Square className="h-2.5 w-2.5 fill-current" />
                  Durdur
                </button>
              )}
            </div>

            {showSkills && (
              <div
                className={`mb-2 grid grid-cols-2 gap-1 rounded-xl border p-1.5 ${
                  isDark
                    ? 'border-[#2E2D2A] bg-[#1A1917]'
                    : 'border-[#E6E4DD] bg-white'
                }`}
              >
                {SKILLS.map((sk) => (
                  <button
                    type="button"
                    key={sk.cmd}
                    onClick={() => {
                      setInput((prev) => `${sk.cmd} ${prev}`);
                      setShowSkills(false);
                    }}
                    className={`rounded-lg px-2 py-1 text-left ${
                      isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'
                    }`}
                  >
                    <div className="font-mono font-bold text-[#FF542E]">{sk.cmd}</div>
                    <div className="text-[10px] opacity-65">{sk.desc}</div>
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSend}
              className={`rounded-2xl border p-2.5 ${
                isDark
                  ? 'border-[#2E2D2A] bg-[#1A1917]'
                  : 'border-[#E6E4DD] bg-white'
              }`}
            >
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
                placeholder="Plan, Build, / for skills, @ for context"
                className="w-full resize-none bg-transparent text-xs outline-none placeholder:text-[#78756E]"
              />

              <div className="mt-2 flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowModelMenu((v) => !v)}
                  className={`flex min-w-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                    isDark
                      ? 'border-[#2E2D2A] bg-[#111110] text-[#E7E5DF] hover:border-[#FF542E]/50'
                      : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#141413] hover:border-[#FF542E]/50'
                  }`}
                >
                  <Sparkles className="h-3 w-3 shrink-0 text-[#FF542E]" />
                  <span className="truncate">{activeModelLabel}</span>
                  <span className="rounded bg-[#FF542E]/15 px-1 text-[9px] font-bold uppercase text-[#FF542E]">
                    {thinkingEffort}
                  </span>
                  <ChevronDown className="h-3 w-3 shrink-0 opacity-60" />
                </button>

                <button
                  type="submit"
                  disabled={!input.trim() || aiStreaming || agentLoopRunning}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF542E] text-white hover:bg-[#FF6845] disabled:opacity-40"
                >
                  {aiStreaming || agentLoopRunning ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : aiTab === 'pipeline' ? (
        <PipelineTab />
      ) : aiTab === 'arena' ? (
        <ArenaTab />
      ) : (
        <StudioTab />
      )}
    </aside>
  );
}
