import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Cloud,
  KeyRound,
  Layers,
  Lock,
  Server,
  ShieldCheck,
  Sliders,
  Sparkles,
  Users,
} from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';
import { KineticCanvas } from '../../components/web/KineticCanvas';
import { TactileCard } from '../../components/web/TactileCard';
import { WebNavbar } from '../../components/web/WebNavbar';

interface PolicyToggle {
  id: string;
  label: string;
  desc: string;
  scoreWeight: number;
  savingsPct: number;
}

const POLICIES: PolicyToggle[] = [
  {
    id: 'zdr',
    label: 'Zero Data Retention (ZDR)',
    desc: 'Kodunuz ve prompt geçmişiniz hiçbir sağlayıcının model eğitiminde tutulmaz.',
    scoreWeight: 24,
    savingsPct: 0,
  },
  {
    id: 'worktree',
    label: 'Git Worktree İzolasyonu',
    desc: 'Her arka plan ajanı ayrı worktree dalında koşar; ana dala doğrudan yazamaz.',
    scoreWeight: 22,
    savingsPct: 5,
  },
  {
    id: 'caching',
    label: 'Prompt Caching Kalkanı',
    desc: 'Tekrarlanan repo bağlamı önbelleğe alınır; input token faturası sert düşer.',
    scoreWeight: 16,
    savingsPct: 48,
  },
  {
    id: 'shadow',
    label: 'Otomatik Shadow Rollback',
    desc: 'Her toplu kod yamasından önce disk anlık görüntüsü alınır.',
    scoreWeight: 20,
    savingsPct: 4,
  },
  {
    id: 'routing',
    label: 'Ekonomik Model Yönlendirme',
    desc: 'Rutin test/lint işleri DeepSeek V4 & Qwen 3.8’e; mimari kararlar Fable 5.2 / Astra 6.3’e gider.',
    scoreWeight: 18,
    savingsPct: 28,
  },
];

const TOPOLOGIES = [
  {
    id: 'managed',
    badge: 'Önerilen Başlangıç',
    title: 'Alloy Managed Cloud',
    icon: Cloud,
    accent: '#FF542E',
    summary:
      'Tek kurumsal sözleşme ile Astra 6.3, Fable 5.2, Opus 5.5, Gemini 4, Grok 4.7, DeepSeek V4, Qwen 3.8, Kimi ve GLM anında aktif.',
    latency: '18 ms Gateway Ek Süresi',
    control: 'SOC 2 + ZDR Otomatik Politikalar',
    bullets: [
      'Tek fatura — her yapay zeka firmasına ayrı sözleşme gerektirmez',
      'Koltuk başı havuz ($35/koltuk) veya kullanım kadar öde ($0 koltuk)',
      'Merkezi ekip kullanım kotası ve 5 saatlik adil hız limiti',
    ],
  },
  {
    id: 'hybrid',
    badge: 'Tam Anahtar Kontrolü',
    title: 'Hybrid BYO-API Gateway',
    icon: KeyRound,
    accent: '#10B981',
    summary:
      'Masaüstü IDE ve çalışma alanları kendi ağınızda kalır; OpenRouter veya kurumsal doğrudan API anahtarlarınız `.env` kasasında tutulur.',
    latency: 'Doğrudan Uçtan Uca Akış',
    control: 'Sıfır Üçüncü Parti Anahtar Saklama',
    bullets: [
      'OpenAI, Anthropic, Google Vertex/AI Studio, xAI veya OpenRouter anahtarları',
      'İstemci ve ekip bilgisayarlarında dosya sistemi dışarı çıkarılmaz',
      'Synapse Model Studio şablonlarını ekip içi Git reposu ile paylaşma',
    ],
  },
  {
    id: 'vpc',
    badge: 'Regüle Sektörler',
    title: 'Private VPC & Self-Hosted',
    icon: Server,
    accent: '#F59E0B',
    summary:
      'Finans, savunma ve büyük yazılım ekipleri için şirket VPC’si içinde tam izole Alloy Gateway ve denetim günlüğü sunucusu.',
    latency: '< 10 ms Kurumsal İç Ağ',
    control: 'SAML SSO / SCIM + Değişmez Audit Log',
    bullets: [
      'Tüm diff izleri, terminal çıktıları ve test kanıtları yerel S3/Postgres’e yazılır',
      'Rol bazlı model erişim kuralları (ör. Production’da sadece onaylı modeller)',
      'SAML 2.0 SSO, Okta / Entra ID grup eşitleme ve özel SLA desteği',
    ],
  },
];

export function EnterprisePage() {
  const webTheme = useIdeStore((s) => s.webTheme);
  const navigateWeb = useIdeStore((s) => s.navigateWeb);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);

  const isDark = webTheme === 'dark';

  const [enabledPolicies, setEnabledPolicies] = useState<Record<string, boolean>>({
    zdr: true,
    worktree: true,
    caching: true,
    shadow: true,
    routing: true,
  });
  const [topologyId, setTopologyId] = useState<'managed' | 'hybrid' | 'vpc'>('managed');
  const [seatCount, setSeatCount] = useState<number>(25);
  const [billingStyle, setBillingStyle] = useState<'pooled' | 'payg'>('pooled');

  const togglePolicy = (id: string) => {
    setEnabledPolicies((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const securityScore = POLICIES.reduce(
    (sum, p) => (enabledPolicies[p.id] ? sum + p.scoreWeight : sum),
    0
  );
  const savingsPct = Math.min(
    85,
    POLICIES.reduce((sum, p) => (enabledPolicies[p.id] ? sum + p.savingsPct : sum), 0)
  );

  const activeTopology = TOPOLOGIES.find((t) => t.id === topologyId) || TOPOLOGIES[0];
  const TopologyIcon = activeTopology.icon;

  // Monthly comparison: legacy multi-vendor subscriptions (~$125/seat for ChatGPT+Claude+Gemini+IDE)
  const legacyMonthly = seatCount * 125;
  const alloyPerSeat = billingStyle === 'pooled' ? 35 : 22;
  const alloyMonthly = Math.round(seatCount * alloyPerSeat * (1 - savingsPct / 280));
  const netMonthlySavings = Math.max(0, legacyMonthly - alloyMonthly);

  const pageBg = isDark ? 'bg-[#121210] text-[#F5F4F0]' : 'bg-[#FAFAF7] text-[#111214]';
  const heroBg = isDark ? 'border-[#2A2926] bg-[#161513]' : 'border-[#E6E4DD] bg-white';
  const surfaceBg = isDark
    ? 'border-[#2A2926] bg-[#1A1917] text-[#F5F4F0]'
    : 'border-[#E6E4DD] bg-white text-[#111214]';
  const subSurface = isDark
    ? 'border-[#2A2926] bg-[#121210] text-[#F5F4F0]'
    : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#111214]';
  const mutedText = isDark ? 'text-[#A8A49B]' : 'text-[#52524E]';

  return (
    <div className={`min-h-screen transition-colors ${pageBg}`}>
      <WebNavbar />

      {/* ORIGINAL SPLIT HERO + LIVE POLICY & SAVINGS CONSOLE */}
      <section className={`alloy-dot-grid relative overflow-hidden border-b py-16 ${heroBg}`}>
        <KineticCanvas density="hero" accentOverride={activeTopology.accent} />

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-6 lg:grid-cols-12">
          {/* Left narrative */}
          <div className="lg:col-span-6">
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-bold ${
                isDark
                  ? 'border-[#10B981]/35 bg-[#10B981]/15 text-[#34D399]'
                  : 'border-[#10B981]/30 bg-[#ECFDF5] text-[#059669]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Alloy Enterprise Mimari Stüdyosu
            </div>

            <h1 className="mt-5 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl sm:leading-[1.06]">
              Tek Kurumsal Kasa.{' '}
              <span className="text-[#FF542E]">Ölçülebilir Denetim</span> ve Sıfır Sızıntı.
            </h1>

            <p className={`mt-4 max-w-xl text-sm leading-relaxed sm:text-base ${mutedText}`}>
              Ekibiniz için <strong>ChatGPT 6.3 Astra</strong>, <strong>Claude Fable 5.2 / Opus 5.5</strong>,{' '}
              <strong>Gemini 4 Carbon</strong>, <strong>Grok 4.7</strong>, <strong>DeepSeek V4</strong>{' '}
              ve <strong>Qwen 3.8</strong> modellerini tek çatı altında toplayın; politikaları
              canlı simüle ederek maliyetinizi hesaplayın.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={() => navigateWeb('agents')}
                className="tactile-btn flex items-center gap-2 rounded-full bg-[#FF542E] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#FF542E]/25"
              >
                <Sparkles className="h-4 w-4" />
                Web Agents&apos;ta Test Et
              </button>
              <button
                onClick={() => setUiFlags({ showGatewayModal: true })}
                className={`tactile-btn flex items-center gap-2 rounded-full border px-6 py-3 text-sm font-bold ${surfaceBg}`}
              >
                <KeyRound className="h-4 w-4 text-[#F59E0B]" />
                Kurumsal API Bağla
              </button>
            </div>

            <div className={`mt-7 grid grid-cols-3 gap-3 border-t pt-6 ${isDark ? 'border-[#2A2926]' : 'border-[#E6E4DD]'}`}>
              <div>
                <div className="text-2xl font-black text-[#10B981]">0 Token</div>
                <div className={`text-[11px] ${mutedText}`}>Model Eğitim Paylaşımı</div>
              </div>
              <div>
                <div className="text-2xl font-black text-[#FF542E]">$35 / ay</div>
                <div className={`text-[11px] ${mutedText}`}>Koltuk veya $0 + PAYG</div>
              </div>
              <div>
                <div className="text-2xl font-black text-[#F59E0B]">100%</div>
                <div className={`text-[11px] ${mutedText}`}>Clean-Room Kod Mülkiyeti</div>
              </div>
            </div>
          </div>

          {/* Right interactive policy simulator */}
          <div className="lg:col-span-6">
            <div className={`rounded-3xl border p-6 shadow-2xl ${surfaceBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 border-inherit">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-[#FF542E]/15 p-2 text-[#FF542E]">
                    <Sliders className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-extrabold">
                      Canlı Güvenlik &amp; Tasarruf Konsolu
                    </div>
                    <div className={`text-[11px] ${mutedText}`}>
                      Kuralları aç/kapat — skor ve token tasarrufu anında değişir
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  <span className="rounded-full bg-[#10B981]/15 px-3 py-1 text-[#10B981]">
                    Skor: {securityScore}/100
                  </span>
                  <span className="rounded-full bg-[#F59E0B]/15 px-3 py-1 text-[#F59E0B]">
                    -{savingsPct}% Maliyet
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {POLICIES.map((pol) => {
                  const active = enabledPolicies[pol.id];
                  return (
                    <button
                      key={pol.id}
                      type="button"
                      onClick={() => togglePolicy(pol.id)}
                      className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                        active
                          ? isDark
                            ? 'border-[#10B981]/45 bg-[#10B981]/10'
                            : 'border-[#10B981]/45 bg-[#ECFDF5]/60'
                          : subSurface
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-bold">
                          <span>{pol.label}</span>
                          {pol.savingsPct > 0 && (
                            <span className="rounded-full bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] font-bold text-[#F59E0B]">
                              -{pol.savingsPct}% Fatura
                            </span>
                          )}
                        </div>
                        <p className={`mt-0.5 text-[11px] leading-snug ${mutedText}`}>
                          {pol.desc}
                        </p>
                      </div>
                      <span
                        className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                          active ? 'bg-[#10B981] justify-end' : 'bg-stone-500/40 justify-start'
                        }`}
                      >
                        <span className="h-4 w-4 rounded-full bg-white shadow" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE 3-TAB DEPLOYMENT TOPOLOGY */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#FF542E]">
              Dağıtım Mimarisi
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Şirket Altyapınıza Uygun Topolojiyi Seçin
            </h2>
          </div>

          <div className={`inline-flex flex-wrap gap-1.5 rounded-full border p-1 text-xs font-bold ${surfaceBg}`}>
            {TOPOLOGIES.map((top) => {
              const selected = top.id === topologyId;
              return (
                <button
                  key={top.id}
                  onClick={() => setTopologyId(top.id as typeof topologyId)}
                  className={`rounded-full px-4 py-2 transition ${
                    selected
                      ? isDark
                        ? 'bg-[#FF542E] text-white'
                        : 'bg-[#111214] text-white'
                      : mutedText
                  }`}
                >
                  {top.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className={`mt-8 grid items-center gap-8 rounded-3xl border p-8 lg:grid-cols-12 ${surfaceBg}`}>
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3">
              <div
                className="rounded-2xl p-3 text-white shadow-lg"
                style={{ backgroundColor: activeTopology.accent }}
              >
                <TopologyIcon className="h-6 w-6" />
              </div>
              <div>
                <span
                  className="text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: activeTopology.accent }}
                >
                  {activeTopology.badge}
                </span>
                <h3 className="text-2xl font-extrabold">{activeTopology.title}</h3>
              </div>
            </div>

            <p className={`mt-4 text-sm leading-relaxed ${mutedText}`}>
              {activeTopology.summary}
            </p>

            <ul className="mt-5 space-y-2.5 text-sm">
              {activeTopology.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#10B981]/15 text-[#10B981]">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-5">
            <div className={`rounded-2xl border p-4 ${subSurface}`}>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C8A82]">
                Ağ &amp; Akış Gecikmesi
              </div>
              <div className="mt-1 text-lg font-extrabold">{activeTopology.latency}</div>
            </div>
            <div className={`rounded-2xl border p-4 ${subSurface}`}>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C8A82]">
                Denetim &amp; Kimlik Katmanı
              </div>
              <div className="mt-1 text-lg font-extrabold">{activeTopology.control}</div>
            </div>
            <div className={`rounded-2xl border p-4 ${subSurface}`}>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C8A82]">
                Masaüstü + Web Senkronizasyonu
              </div>
              <div className="mt-1 text-sm font-semibold text-[#10B981]">
                Electron (.exe) Worktree + /agents Hub + Shadow Checkpoints aktif
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE ROI & SEAT CALCULATOR */}
      <section className={`border-y py-16 ${heroBg}`}>
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#10B981]">
              Ekonomik Model Hesaplayıcı
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
              Ayrı Ayrı AI Abonelikleri Yerine Tek Havuz
            </h2>
            <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>
              Her geliştiriciye ayrı ChatGPT + Claude + Gemini + IDE lisansı almak yerine,
              Alloy akıllı yönlendirme ve Prompt Caching ile aynı performansı çok daha düşük
              maliyetle sunun.
            </p>

            <div className="mt-6 space-y-5">
              <div>
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-[#FF542E]" />
                    Geliştirici Sayısı
                  </span>
                  <span className="rounded-full bg-[#FF542E] px-3 py-0.5 text-white">
                    {seatCount} Koltuk
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={250}
                  step={5}
                  value={seatCount}
                  onChange={(e) => setSeatCount(Number(e.target.value))}
                  className="mt-3 w-full accent-[#FF542E]"
                />
              </div>

              <div className="flex flex-wrap gap-2 text-xs font-bold">
                <button
                  onClick={() => setBillingStyle('pooled')}
                  className={`rounded-full border px-4 py-2 transition ${
                    billingStyle === 'pooled'
                      ? 'border-[#FF542E] bg-[#FF542E] text-white'
                      : `${subSurface}`
                  }`}
                >
                  $35 / koltuk · Paylaşımlı Havuz
                </button>
                <button
                  onClick={() => setBillingStyle('payg')}
                  className={`rounded-full border px-4 py-2 transition ${
                    billingStyle === 'payg'
                      ? 'border-[#10B981] bg-[#10B981] text-white'
                      : `${subSurface}`
                  }`}
                >
                  $0 Koltuk + Pay-As-You-Go API
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            <TactileCard className={`rounded-3xl border p-6 ${subSurface}`}>
              <div className={`text-xs font-bold ${mutedText}`}>
                Geleneksel Çoklu Lisans (~$125/kişi)
              </div>
              <div className="mt-2 text-3xl font-black line-through opacity-55">
                ${legacyMonthly.toLocaleString('en-US')}/ay
              </div>
              <p className={`mt-2 text-xs ${mutedText}`}>
                OpenAI + Anthropic + Google + IDE araçları ayrı ayrı faturalanır.
              </p>
            </TactileCard>

            <TactileCard
              glowColor="rgba(16, 185, 129, 0.2)"
              className={`rounded-3xl border p-6 ${
                isDark
                  ? 'border-[#10B981]/50 bg-[#10B981]/10'
                  : 'border-[#10B981]/40 bg-[#ECFDF5]'
              }`}
            >
              <div className="text-xs font-bold text-[#10B981]">
                Alloy Akıllı Gateway Tahmini
              </div>
              <div className="mt-2 text-3xl font-black text-[#10B981]">
                ${alloyMonthly.toLocaleString('en-US')}/ay
              </div>
              <p className="mt-2 text-xs font-semibold">
                Aylık net tasarruf: ~${netMonthlySavings.toLocaleString('en-US')}
              </p>
            </TactileCard>

            <div className={`sm:col-span-2 flex flex-wrap items-center justify-between gap-4 rounded-3xl border p-6 ${subSurface}`}>
              <div>
                <div className="text-base font-extrabold">
                  $35 / koltuk · veya $0 koltuk + Pay-As-You-Go
                </div>
                <div className={`mt-0.5 text-xs ${mutedText}`}>
                  SOC 2, SAML SSO, Audit Logs ve Clean-Room Kod Mülkiyeti dahil.
                </div>
              </div>
              <div className="flex gap-2.5">
                <button
                  onClick={() => navigateWeb('pricing')}
                  className={`tactile-btn rounded-full px-5 py-2.5 text-xs font-bold ${
                    isDark ? 'bg-[#F5F4F0] text-[#111214]' : 'bg-[#111214] text-white'
                  }`}
                >
                  Planları Gör
                </button>
                <button
                  onClick={() => navigateWeb('agents')}
                  className={`tactile-btn flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-xs font-bold ${surfaceBg}`}
                >
                  Agents&apos;ı Aç <ArrowRight className="h-3.5 w-3.5 text-[#FF542E]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMPLIANCE & GUARANTEE STRIP */}
      <section className="mx-auto max-w-7xl px-6 py-14">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              icon: Lock,
              color: '#10B981',
              title: 'Zero Data Retention (ZDR)',
              desc: 'İstemci kodları geçici bellek dışına kaydedilmez ve eğitim setlerine dahil edilmez.',
            },
            {
              icon: Layers,
              color: '#FF542E',
              title: 'Doğrulanabilir Audit İzleri',
              desc: 'Her AI düzenlemesinin uygulama planı, test çıktısı ve Git diff geçmişi kalıcı olarak raporlanır.',
            },
            {
              icon: Building2,
              color: '#F59E0B',
              title: '%100 Clean-Room Mülkiyet',
              desc: 'Sıfır lisans kilitlenmesi: MIT / EPL-2.0 uyumlu özgün masaüstü ve bulut mimarisi.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <TactileCard key={item.title} className={`rounded-3xl border p-6 ${surfaceBg}`}>
                <Icon className="h-6 w-6" style={{ color: item.color }} />
                <h3 className="mt-4 text-base font-extrabold">{item.title}</h3>
                <p className={`mt-1.5 text-xs leading-relaxed ${mutedText}`}>{item.desc}</p>
              </TactileCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
