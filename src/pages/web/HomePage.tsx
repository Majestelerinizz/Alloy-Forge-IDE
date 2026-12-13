import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Cpu,
  Download,
  GitBranch,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
  Swords,
  Terminal,
  Workflow,
  Zap,
} from 'lucide-react';
import type { ProviderId, ThinkingEffort } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { ProviderPill } from '../../components/common/AlloyLogo';
import { KineticCanvas } from '../../components/web/KineticCanvas';
import { TactileCard } from '../../components/web/TactileCard';
import { WebNavbar } from '../../components/web/WebNavbar';

interface ShowcaseModel {
  id: string;
  provider: ProviderId;
  title: string;
  apiId: string;
  color: string;
  credit: string;
  speed: string;
  role: string;
  snippet: string;
  diffMeta: string;
}

const SHOWCASE_MODELS: ShowcaseModel[] = [
  {
    id: 'astra',
    provider: 'openai',
    title: 'ChatGPT 6.3 Astra',
    apiId: 'gpt-6.3-astra',
    color: '#10B981',
    credit: '2.5 Kredi',
    speed: 'Çoklu Dosya Ajan',
    role: 'Karmaşık backend/frontend inşası ve derin muhakeme lideri.',
    diffMeta: '4 files changed +112 -18',
    snippet: `// ChatGPT 6.3 Astra · Parallel Tool Loop
export async function executeMigration(worktree: string) {
  const checkpoint = await shadowGit.snapshot(worktree);
  return await agent.applyMultiFilePatch({ verifyTests: true, checkpoint });
}`,
  },
  {
    id: 'fable',
    provider: 'anthropic',
    title: 'Claude Fable 5.2',
    apiId: 'claude-fable-5-2',
    color: '#F59E0B',
    credit: '3.5 Kredi',
    speed: 'Long-Horizon',
    role: 'Uzun soluklu otonom mimari ve sıfır hata hedefi.',
    diffMeta: '7 files changed +240 -41',
    snippet: `// Claude Fable 5.2 · Prompt Caching (%85 Input Tasarrufu)
const plan = await synapse.architect({
  goal: 'Zero-downtime OAuth + SAML SSO katmanı',
  effort: 'high',
});`,
  },
  {
    id: 'carbon',
    provider: 'google',
    title: 'Gemini 4 Carbon',
    apiId: 'gemini-4-carbon',
    color: '#FF542E',
    credit: '2.5 Kredi',
    speed: '2M Bağlam',
    role: 'Dev depoları tek seferde tarar, güvenlik ve UI’ı birleştirir.',
    diffMeta: '5 files changed +164 -22',
    snippet: `// Gemini 4 Carbon · 2M Context Indexer
const graph = await treeSitter.mapRepository('./src');
return await carbon.auditAndRefactor(graph, { securityFirst: true });`,
  },
  {
    id: 'grok',
    provider: 'xai',
    title: 'Grok 4.7',
    apiId: 'grok-4.7',
    color: '#E11D48',
    credit: '1.5 Kredi',
    speed: 'Keskin Audit',
    role: 'Acımasız kod denetimi, race-condition ve performans avcısı.',
    diffMeta: '2 files changed +48 -31',
    snippet: `// Grok 4.7 · Security & Perf Hawk
if (!isSafeWorkspacePath(root, targetPath)) {
  throw new SecurityBoundaryError('Workspace dışı erişim engellendi');
}`,
  },
  {
    id: 'sonar',
    provider: 'perplexity',
    title: 'Perplexity Sonar Pro',
    apiId: 'perplexity/sonar-pro',
    color: '#0D9488',
    credit: '1.0 Kredi',
    speed: 'Canlı Web',
    role: 'Güncel API dokümanlarını canlı internetten kaynaklarıyla getirir.',
    diffMeta: '3 kaynak doğrulandı',
    snippet: `// Perplexity Sonar Pro · Live Grounding
const docs = await sonar.research('OpenVSX REST API .vsix extract', {
  verifyCitations: true,
});`,
  },
  {
    id: 'deepseek',
    provider: 'deepseek',
    title: 'DeepSeek V4 Pro',
    apiId: 'deepseek/deepseek-v4-pro',
    color: '#65A30D',
    credit: '0.20 Kredi',
    speed: '10x Ekonomik',
    role: '$20 pakette binlerce isteği neredeyse kredi yakmadan çözer.',
    diffMeta: '3 files changed +94 -9',
    snippet: `// DeepSeek V4 Pro · Ultra-Eco Coding
export const router = createTieredRouter({
  routine: 'deepseek/deepseek-v4-flash', // 0.05 kredi!
  heavy: 'claude-opus-5-5',
});`,
  },
  {
    id: 'qwen',
    provider: 'qwen',
    title: 'Qwen 3.8 Max',
    apiId: 'qwen/qwen3.8-max',
    color: '#CA8A04',
    credit: '0.80 Kredi',
    speed: '1M Bağlam',
    role: 'Algoritma, SQL, çok dilli sistemler ve yüksek hızda tam kod.',
    diffMeta: '2 files changed +72 -14',
    snippet: `// Qwen 3.8 Max · Clean SQL & Algorithm Engine
SELECT model_id, SUM(credits) AS spent
FROM usage_ledger WHERE billing_cycle = 'monthly'
GROUP BY model_id ORDER BY spent DESC;`,
  },
  {
    id: 'kimi',
    provider: 'kimi',
    title: 'Kimi K3.1 Pro',
    apiId: 'moonshotai/kimi-k3.1-pro',
    color: '#DC2626',
    credit: '0.60 Kredi',
    speed: 'Repo & UI',
    role: 'Uzun soluklu UI/UX üretimi ve 1M bağlamlı kod tamamlama.',
    diffMeta: '4 files changed +138 -11',
    snippet: `// Kimi K3.1 Pro · Tactile UI Forge
return <KineticButton spring="cubic-bezier(0.22, 1, 0.36, 1)" />;`,
  },
  {
    id: 'glm',
    provider: 'glm',
    title: 'GLM 5.4',
    apiId: 'z-ai/glm-5.4',
    color: '#059669',
    credit: '0.50 Kredi',
    speed: 'Plan & Fix',
    role: 'Çok adımlı ajan planlama ve kendi kendini düzelten test döngüsü.',
    diffMeta: '2 files changed +54 -8',
    snippet: `// GLM 5.4 · Self-Correcting Loop
while (!tests.passed && attempts < 3) {
  await agent.patchFromDiagnostics(tests.failures);
}`,
  },
];

const ROLE_TABS = [
  {
    id: 'dev',
    label: 'Geliştiriciler',
    headline: 'Her gün kullandığın editörde 9 beynin gücünü birleştir.',
    points: [
      'Aynı görevi Git Worktree içinde paralel ajanlara böl.',
      'Rutin işlerde DeepSeek/Qwen ile kredini koru; zor mimaride Fable 5.2 / Astra 6.3 aç.',
      'Beğenmediğin AI değişikliğini Shadow Checkpoint ile 1 saniyede geri al.',
    ],
    metric: '3.8x',
    metricLabel: 'Daha hızlı özellik teslimi',
  },
  {
    id: 'lead',
    label: 'Takım Liderleri',
    headline: 'Kuralları `ALLOY.md` ile sabitle, ekip kalitesini standartlaştır.',
    points: [
      'Synapse Studio’da takımına özel ajan blueprint’leri tasarla ve paylaş.',
      'Arena modunda 3 modeli aynı anda yarıştırıp en temiz diff’i seç.',
      '5 saatlik akıllı pencere + View Usage ile ekip tüketimini anlık izle.',
    ],
    metric: '%52',
    metricLabel: 'Daha az kod inceleme yükü',
  },
  {
    id: 'enterprise',
    label: 'Kurumsal & CTO',
    headline: 'Zero Data Retention, izole çalışma alanları ve doğrulanabilir denetim.',
    points: [
      'Sandboxed Workspace Isolation ile üretim altyapısına tam koruma.',
      'Verifiable Audit Artifacts: merge öncesi plan, test logu ve diff izi.',
      'Tek OpenRouter kasası veya kurumsal doğrudan API anahtarıyla tam kontrol.',
    ],
    metric: '100%',
    metricLabel: 'Clean-Room kurumsal mülkiyet',
  },
];

export function HomePage() {
  const webTheme = useIdeStore((s) => s.webTheme);
  const navigateWeb = useIdeStore((s) => s.navigateWeb);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);

  const isDark = webTheme === 'dark';
  const [activeModelIdx, setActiveModelIdx] = useState(0);
  const [effort, setEffort] = useState<ThinkingEffort>('high');
  const [activeRole, setActiveRole] = useState<'dev' | 'lead' | 'enterprise'>('dev');

  const activeModel = SHOWCASE_MODELS[activeModelIdx];
  const currentRole = ROLE_TABS.find((r) => r.id === activeRole) || ROLE_TABS[0];

  const pageBg = isDark ? 'bg-[#121210] text-[#F5F4F0]' : 'bg-[#FAFAF7] text-[#111214]';
  const cardBg = isDark
    ? 'border-[#2A2926] bg-[#1A1917] text-[#F5F4F0]'
    : 'border-[#E6E4DD] bg-white text-[#111214]';
  const subCardBg = isDark
    ? 'border-[#2A2926] bg-[#121210] text-[#F5F4F0]'
    : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#111214]';
  const mutedText = isDark ? 'text-[#A8A49B]' : 'text-[#52524E]';

  return (
    <div className={`min-h-screen transition-colors ${pageBg}`}>
      <WebNavbar />

      {/* HERO WITH ZERO-GRAVITY INTERACTIVE PHYSICS CANVAS */}
      <section
        className={`alloy-dot-grid relative overflow-hidden border-b ${
          isDark ? 'border-[#2A2926]' : 'border-[#E6E4DD]'
        }`}
      >
        <KineticCanvas density="hero" accentOverride={activeModel.color} />

        <div className="relative z-10 mx-auto max-w-7xl px-6 pb-20 pt-14 text-center sm:pt-20">
          <div
            className={`mx-auto mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-sm backdrop-blur ${
              isDark
                ? 'border-[#2A2926] bg-[#1A1917]/90 text-[#F5F4F0]'
                : 'border-[#E6E4DD] bg-white/90 text-[#111214]'
            }`}
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
            </span>
            Alloy Desktop (.exe) + Web Agents Hub · Astra 6.3 · Fable 5.2 · Opus 5.5 · Gemini 4 · Grok 4.7 · DeepSeek V4 · Qwen 3.8
          </div>

          <h1 className="mx-auto max-w-5xl text-4xl font-extrabold tracking-[-0.04em] sm:text-7xl sm:leading-[1.03]">
            Kodlamanın yerçekimini kaldır.{' '}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage:
                  'linear-gradient(120deg, #FF542E 0%, #F59E0B 52%, #10B981 100%)',
              }}
            >
              Tüm dev yapay zekaları tek masada birleştir.
            </span>
          </h1>

          <p className={`mx-auto mt-6 max-w-2xl text-base leading-relaxed sm:text-lg ${mutedText}`}>
            <strong>ChatGPT 6.3 Astra</strong>, <strong>Claude Fable 5.2 / Opus 5.5 / Sonnet 5.5</strong>,{' '}
            <strong>Gemini 4 Carbon / Neon</strong>, <strong>Grok 4.7</strong>,{' '}
            <strong>Perplexity Sonar</strong> ve <strong>DeepSeek V4</strong>,{' '}
            <strong>Qwen 3.8</strong>, <strong>Kimi K3.1</strong>, <strong>GLM 5.4</strong> tek
            masaüstü IDE ve bulut konsolunda.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              onClick={() => setUiFlags({ showDownloadModal: true })}
              className={`tactile-btn flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold shadow-xl ${
                isDark
                  ? 'bg-[#FF542E] text-white shadow-[#FF542E]/25'
                  : 'bg-[#111214] text-white shadow-black/15'
              }`}
            >
              <Download className={`h-4 w-4 ${isDark ? 'text-white' : 'text-[#FF542E]'}`} />
              Masaüstü IDE&apos;yi İndir (.exe)
            </button>

            <button
              onClick={() => navigateWeb('agents')}
              className={`tactile-btn flex items-center gap-2 rounded-full border px-7 py-3.5 text-sm font-bold shadow-sm hover:border-[#FF542E]/50 ${cardBg}`}
            >
              Web Agents&apos;ı Aç (/agents)
              <ArrowRight className="h-4 w-4 text-[#FF542E]" />
            </button>
          </div>

          <div className={`mt-4 inline-flex items-center gap-1.5 text-[11px] font-medium ${mutedText}`}>
            <MousePointerClick className="h-3.5 w-3.5 text-[#FF542E]" />
            İmleci hareket ettir veya tıkla — arka plandaki parçacıklar dokunuşuna tepki verir
          </div>

          {/* INTERACTIVE MODEL TACTILE PLAYGROUND */}
          <div
            className={`mx-auto mt-12 max-w-5xl rounded-3xl border p-4 text-left shadow-2xl backdrop-blur-md sm:p-6 ${
              isDark
                ? 'border-[#2A2926] bg-[#1A1917]/95 shadow-black/40'
                : 'border-[#E6E4DD] bg-white/95 shadow-black/5'
            }`}
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-b pb-4 ${
                isDark ? 'border-[#2A2926]' : 'border-[#E6E4DD]'
              }`}
            >
              <div className="flex flex-wrap gap-1.5">
                {SHOWCASE_MODELS.map((m, idx) => {
                  const active = idx === activeModelIdx;
                  return (
                    <button
                      key={m.id}
                      onMouseEnter={() => setActiveModelIdx(idx)}
                      onClick={() => setActiveModelIdx(idx)}
                      style={
                        active
                          ? { backgroundColor: m.color, color: '#FFFFFF', borderColor: m.color }
                          : undefined
                      }
                      className={`tactile-btn rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'shadow-md'
                          : `${subCardBg} hover:border-[#FF542E]/40`
                      }`}
                    >
                      {m.title}
                    </button>
                  );
                })}
              </div>

              <div className={`flex items-center gap-1 rounded-full border p-1 text-[11px] font-semibold ${subCardBg}`}>
                <span className={`px-2 ${mutedText}`}>Effort:</span>
                {(['low', 'medium', 'high'] as ThinkingEffort[]).map((eff) => (
                  <button
                    key={eff}
                    onClick={() => setEffort(eff)}
                    className={`rounded-full px-2.5 py-0.5 capitalize transition ${
                      effort === eff
                        ? isDark
                          ? 'bg-[#FF542E] text-white'
                          : 'bg-[#111214] text-white'
                        : mutedText
                    }`}
                  >
                    {eff}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Morphed Preview Panel */}
            <div className="mt-5 grid gap-5 md:grid-cols-12">
              <div className="flex flex-col justify-between md:col-span-5">
                <div>
                  <div className="flex items-center gap-2">
                    <ProviderPill
                      provider={activeModel.provider}
                      theme={isDark ? 'dark' : 'light'}
                    />
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isDark
                          ? 'bg-[#262522] text-[#F5F4F0]'
                          : 'bg-[#F3F2EC] text-[#111214]'
                      }`}
                    >
                      {activeModel.speed}
                    </span>
                  </div>
                  <h3 className="mt-3 text-2xl font-extrabold tracking-tight">
                    {activeModel.title}
                  </h3>
                  <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
                    {activeModel.role}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs">
                  <div className={`rounded-2xl border p-3 ${subCardBg}`}>
                    <div className={`text-[10px] font-bold uppercase ${mutedText}`}>
                      API Kimliği
                    </div>
                    <div className="mt-1 truncate font-mono font-semibold">
                      {activeModel.apiId}
                    </div>
                  </div>
                  <div className={`rounded-2xl border p-3 ${subCardBg}`}>
                    <div className={`text-[10px] font-bold uppercase ${mutedText}`}>
                      Kredi Ağırlığı
                    </div>
                    <div
                      className="mt-1 font-extrabold"
                      style={{ color: activeModel.color }}
                    >
                      {activeModel.credit} · {effort.toUpperCase()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#262624] bg-[#141517] text-white md:col-span-7">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: activeModel.color }}
                    />
                    <span className="font-mono text-stone-300">
                      synapse-agent-loop.ts
                    </span>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                    {activeModel.diffMeta}
                  </span>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-stone-200">
                  <code>{activeModel.snippet}</code>
                </pre>
                <div className="flex items-center justify-between border-t border-white/10 bg-[#0E0F11] px-4 py-2 text-[11px] text-stone-400">
                  <span>PS C:\Alloy\Proje&gt; npm run test ✓</span>
                  <button
                    onClick={() => navigateWeb('agents')}
                    className="font-bold text-[#FF542E] hover:underline"
                  >
                    Canlı Dene →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COLORFUL TACTILE BENTO GRID */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#FF542E]">
              Neden Alloy?
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Dokunulabilir Hız. Sıfır Kısıtlama.
            </h2>
          </div>
          <p className={`max-w-md text-sm ${mutedText}`}>
            Tek bir yapay zeka şirketine bağımlı kalmadan tüm frontier + ekonomik modelleri
            gerçek masaüstü gücüne bağlayın.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-12">
          <TactileCard
            glowColor="rgba(255, 84, 46, 0.16)"
            className={`rounded-3xl border p-7 md:col-span-7 ${
              isDark
                ? 'border-[#FF542E]/35 bg-[#211916] text-[#F5F4F0]'
                : 'border-[#F5D5C8] bg-[#FFF4EE] text-[#111214]'
            }`}
          >
            <div className="inline-flex rounded-2xl bg-[#FF542E] p-3 text-white shadow-md shadow-[#FF542E]/25">
              <Terminal className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-2xl font-extrabold">
              Gerçek Bilgisayar Uygulaması (.exe)
            </h3>
            <p className={`mt-2 max-w-xl text-sm leading-relaxed ${mutedText}`}>
              Tarayıcı simülasyonu değil; doğrudan bilgisayarınızdaki diski okur, PowerShell
              (`xterm.js`) çalıştırır, OpenVSX üzerinden Docker/Python gibi `.vsix` eklentilerini
              indirir ve Monaco üzerinde side-by-side diff uygular.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold">
              <span
                className={`rounded-full px-3 py-1 shadow-sm ${
                  isDark ? 'bg-[#121210] text-[#F5F4F0]' : 'bg-white text-[#111214]'
                }`}
              >
                PowerShell xterm.js
              </span>
              <span
                className={`rounded-full px-3 py-1 shadow-sm ${
                  isDark ? 'bg-[#121210] text-[#F5F4F0]' : 'bg-white text-[#111214]'
                }`}
              >
                OpenVSX Marketplace
              </span>
              <span
                className={`rounded-full px-3 py-1 shadow-sm ${
                  isDark ? 'bg-[#121210] text-[#F5F4F0]' : 'bg-white text-[#111214]'
                }`}
              >
                chokidar Disk İzleyici
              </span>
            </div>
          </TactileCard>

          <TactileCard
            delayMs={80}
            glowColor="rgba(16, 185, 129, 0.16)"
            className={`rounded-3xl border p-7 md:col-span-5 ${
              isDark
                ? 'border-[#10B981]/35 bg-[#131F1B] text-[#F5F4F0]'
                : 'border-[#BEEAD8] bg-[#ECFDF5] text-[#111214]'
            }`}
          >
            <div className="inline-flex rounded-2xl bg-[#10B981] p-3 text-white shadow-md shadow-[#10B981]/25">
              <GitBranch className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-2xl font-extrabold">
              Git Worktrees &amp; Shadow Rollback
            </h3>
            <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
              Paralel ajanlar birbirinin dosyasını ezmez; her biri izole Git Worktree dalında
              çalışır. Her AI düzenlemesinden önce alınan Shadow Checkpoint ile 1 saniyede geri dönün.
            </p>
          </TactileCard>

          <TactileCard
            delayMs={120}
            glowColor="rgba(245, 158, 11, 0.22)"
            className="rounded-3xl border border-[#2A2B2E] bg-[#141517] p-7 text-white md:col-span-5"
          >
            <div className="inline-flex rounded-2xl bg-[#F59E0B] p-3 text-[#111214]">
              <Cpu className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-2xl font-extrabold text-white">
              Synapse Model Studio &amp; Pipeline
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-stone-300">
              Kendi özel AI modelini tasarla ya da 4 modeli zincirle: Perplexity araştırsın,
              Claude Opus planlasın, Astra kodlasın, Grok güvenlik denetimi yapsın.
            </p>
            <button
              onClick={() => navigateWeb('agents')}
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#F59E0B] hover:underline"
            >
              Studio’yu Aç <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </TactileCard>

          <TactileCard
            delayMs={160}
            glowColor="rgba(225, 29, 72, 0.14)"
            className={`rounded-3xl border p-7 md:col-span-7 ${
              isDark
                ? 'border-[#F59E0B]/35 bg-[#1F1B12] text-[#F5F4F0]'
                : 'border-[#F3E2B3] bg-[#FEF9E7] text-[#111214]'
            }`}
          >
            <div className="inline-flex rounded-2xl bg-[#E11D48] p-3 text-white shadow-md shadow-[#E11D48]/20">
              <Zap className="h-6 w-6" />
            </div>
            <h3 className="mt-5 text-2xl font-extrabold">
              $20 Pakette Çinli Model Süper Gücü + Prompt Caching
            </h3>
            <p className={`mt-2 max-w-xl text-sm leading-relaxed ${mutedText}`}>
              DeepSeek V4, Qwen 3.8, Kimi K3.1 ve GLM 5.4 yalnızca 0.05–0.80 kredi harcar;
              $20 Pro, $100 Super (5x) ve $200 Ultra (20x) planlarında hem kullanıcı maksimum
              verim alır hem de Prompt Caching ile sağlıklı marj korunur.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {(['deepseek', 'qwen', 'kimi', 'glm'] as ProviderId[]).map((p) => (
                <ProviderPill key={p} provider={p} theme={isDark ? 'dark' : 'light'} />
              ))}
            </div>
          </TactileCard>
        </div>
      </section>

      {/* INTERACTIVE ROLE TABS */}
      <section
        className={`border-y py-20 ${
          isDark ? 'border-[#2A2926] bg-[#161513]' : 'border-[#E6E4DD] bg-white'
        }`}
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-3xl font-extrabold tracking-tight">
              Her Rol İçin Tasarlandı
            </h2>
            <div className={`flex rounded-full border p-1 text-xs font-bold ${subCardBg}`}>
              {ROLE_TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveRole(t.id as typeof activeRole)}
                  className={`rounded-full px-4 py-2 transition ${
                    activeRole === t.id
                      ? isDark
                        ? 'bg-[#FF542E] text-white'
                        : 'bg-[#111214] text-white'
                      : mutedText
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`mt-8 grid items-center gap-8 rounded-3xl border p-8 md:grid-cols-12 ${subCardBg}`}>
            <div className="md:col-span-8">
              <h3 className="text-2xl font-extrabold">
                {currentRole.headline}
              </h3>
              <ul className={`mt-5 space-y-3 text-sm ${mutedText}`}>
                {currentRole.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`rounded-2xl border p-6 text-center shadow-sm md:col-span-4 ${cardBg}`}>
              <div
                className="text-5xl font-black tracking-tight"
                style={{ color: '#FF542E' }}
              >
                {currentRole.metric}
              </div>
              <div className={`mt-2 text-xs font-bold uppercase tracking-wider ${mutedText}`}>
                {currentRole.metricLabel}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMPARISON TABLE */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight">
            Alloy vs. Cursor / Grok Build vs. Antigravity
          </h2>
          <p className={`mt-2 text-sm ${mutedText}`}>
            İki devin en iyi yanlarını alıp Astra 6.3, Fable 5.2, Gemini 4, DeepSeek V4 ve Model Studio ile birleştirdik.
          </p>
        </div>

        <div className={`overflow-x-auto rounded-3xl border shadow-sm ${cardBg}`}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr
                className={`border-b text-xs font-bold uppercase tracking-wider ${
                  isDark
                    ? 'border-[#2A2926] bg-[#121210] text-[#A8A49B]'
                    : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#52524E]'
                }`}
              >
                <th className="px-6 py-4">Yetenek</th>
                <th className="px-6 py-4 text-[#FF542E]">Alloy Platformu</th>
                <th className="px-6 py-4">Cursor / Grok Build</th>
                <th className="px-6 py-4">Google Antigravity</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? 'divide-[#2A2926]' : 'divide-[#E6E4DD]'}`}>
              {[
                [
                  'Astra 6.3 · Fable 5.2 · Opus 5.5 · Gemini 4 · Grok 4.7 · DeepSeek V4 · Qwen 3.8 · Kimi · GLM',
                  'Dahil (Tek Abonelik)',
                  'Ayrı Kullanım Havuzu',
                  'Öncelikli Gemini + Seçili Claude',
                ],
                ['Masaüstü IDE (.exe) + Web /agents Hub', 'İkisi Birlikte', 'İkisi Birlikte', 'İkisi Birlikte'],
                ['Kendi Özel AI Modelini Tasarla (Synapse Studio)', 'Tam Görsel Studio', 'Yok', 'Yok'],
                ['4-AI Pipeline & Yan Yana Arena Yarışı', 'Yerleşik', 'Yok', 'Yok'],
                ['Git Worktrees + Shadow Checkpoints', 'Var', 'Worktrees Var', 'Audit Artifacts'],
                ['Fiyat Katmanları (Aylık / Yıllık)', '$0 / $20 / $100 / $200', '$0 / $20 / $60 / $100 / $200', '$0 / $20 / $100 / $200'],
              ].map(([feat, a, c, g]) => (
                <tr key={feat} className={isDark ? 'hover:bg-[#22211E]' : 'hover:bg-[#FAFAF7]'}>
                  <td className="px-6 py-4 font-semibold">{feat}</td>
                  <td className="px-6 py-4 font-bold text-[#10B981]">{a}</td>
                  <td className={`px-6 py-4 ${mutedText}`}>{c}</td>
                  <td className={`px-6 py-4 ${mutedText}`}>{g}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* BOTTOM KINETIC CTA */}
      <section
        className={`relative overflow-hidden border-t py-20 text-center ${
          isDark ? 'border-[#2A2926] bg-[#161513]' : 'border-[#E6E4DD] bg-white'
        }`}
      >
        <KineticCanvas density="strip" />
        <div className="relative z-10 mx-auto max-w-3xl px-6">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
            İlk ajanınla kodlamaya şimdi başla.
          </h2>
          <p className={`mt-3 text-sm ${mutedText}`}>
            $0 Free planıyla hemen deneyebilir, $20 Pro, $100 Super veya $200 Ultra ile sınırları kaldırabilirsin.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              onClick={() => navigateWeb('pricing')}
              className="tactile-btn rounded-full bg-[#FF542E] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#FF542E]/25"
            >
              Planları İncele ($0 – $200)
            </button>
            <button
              onClick={() => navigateWeb('enterprise')}
              className={`tactile-btn flex items-center gap-2 rounded-full border px-7 py-3.5 text-sm font-bold ${cardBg}`}
            >
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              Enterprise Çözümler
            </button>
          </div>
        </div>
      </section>

      <footer
        className={`border-t py-8 text-center text-xs ${
          isDark
            ? 'border-[#2A2926] bg-[#121210] text-[#8C8A82]'
            : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#78756E]'
        }`}
      >
        Alloy IDE &amp; Cloud Agents · Astra · Fable · Opus · Gemini · Grok · DeepSeek · Qwen · Kimi · GLM
      </footer>
    </div>
  );
}
