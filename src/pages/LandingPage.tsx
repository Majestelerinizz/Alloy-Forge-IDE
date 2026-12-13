import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  Code2,
  Cpu,
  Globe,
  Layers,
  Play,
  ShieldCheck,
  Sparkles,
  Swords,
  Workflow,
  Zap,
} from 'lucide-react';
import type { ProviderId } from '../../shared/types';
import { useIdeStore } from '../store/useIdeStore';
import { AlloyLogo, ProviderPill } from '../components/common/AlloyLogo';

const FEATURE_PILLARS = [
  {
    icon: Cpu,
    title: 'Synapse Model Studio',
    desc: 'GPT, Claude, Gemini, Perplexity ve Grok çekirdeklerini alıp özel sistem talimatı, sıcaklık ve yetkilerle kendi AI modelini tasarla.',
    accent: 'text-sky-400 border-sky-500/25 bg-sky-500/10',
  },
  {
    icon: Workflow,
    title: '4-AI Pipeline Orkestrasyonu',
    desc: 'Perplexity internetten araştırsın, Claude mimari kursun, GPT kodu yazsın, Grok güvenlik denetimi yapsın — tek zincirde.',
    accent: 'text-indigo-400 border-indigo-500/25 bg-indigo-500/10',
  },
  {
    icon: Swords,
    title: 'Arena Yan Yana Kapışma',
    desc: 'Aynı görevi 2 veya 3 modele paralel gönder, hız ve kod kalitesini yan yana gör, kazananın diff’ini tek tıkla uygula.',
    accent: 'text-fuchsia-400 border-fuchsia-500/25 bg-fuchsia-500/10',
  },
  {
    icon: Code2,
    title: 'Monaco Diff & Canlı Önizleme',
    desc: 'Kurulumsuz tarayıcı IDE’sinde VS Code motoru, Accept/Reject diff incelemesi, canlı önizleme ve tek tıkla ZIP dışa aktarım.',
    accent: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/10',
  },
];

const COMPARISON_ROWS = [
  { feature: 'Kurulumsuz %100 Tarayıcı Cloud IDE', alloy: true, cursor: false, antigravity: false, bolt: true },
  { feature: '5 Büyük AI (GPT, Claude, Gemini, Perplexity, Grok)', alloy: true, cursor: 'Kısmi', antigravity: 'Kısmi', bolt: false },
  { feature: 'Kendi Özel AI Modelini / Ajanını Tasarla (Studio)', alloy: true, cursor: false, antigravity: false, bolt: false },
  { feature: 'Çoklu Model Pipeline (Araştır → Planla → Kodla → Denetle)', alloy: true, cursor: false, antigravity: false, bolt: false },
  { feature: 'Arena Modu (Modelleri Yan Yana Yarıştır)', alloy: true, cursor: false, antigravity: false, bolt: false },
  { feature: 'Kredi Sistemi + İsteğe Bağlı BYOK Hibrit Model', alloy: true, cursor: false, antigravity: false, bolt: false },
];

const PROVIDERS_SHOWCASE: ProviderId[] = [
  'openai',
  'anthropic',
  'google',
  'perplexity',
  'xai',
  'openrouter',
];

export function LandingPage() {
  const user = useIdeStore((s) => s.user);
  const setView = useIdeStore((s) => s.setView);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const enterDemo = useIdeStore((s) => s.enterDemo);
  const upgradePlan = useIdeStore((s) => s.upgradePlan);

  const [launching, setLaunching] = useState(false);

  const handleLaunch = async () => {
    if (user) {
      setView('ide');
      return;
    }
    setLaunching(true);
    try {
      await enterDemo();
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090B10]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-3">
            <AlloyLogo size={34} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-white">
                  Alloy
                </span>
                <span className="rounded-full border border-sky-400/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  Synapse Engine
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Cloud Multi-AI IDE</p>
            </div>
          </div>

          <nav className="hidden items-center gap-7 text-sm text-slate-300 md:flex">
            <a href="#features" className="hover:text-white">Özellikler</a>
            <a href="#comparison" className="hover:text-white">Rakiplerle Farkımız</a>
            <a href="#pricing" className="hover:text-white">SaaS Planları</a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <button
                onClick={() => setView('ide')}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-indigo-500 px-4 py-2 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/20 hover:opacity-95"
              >
                IDE&apos;ye Dön
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => setUiFlags({ showAuthModal: true })}
                  className="rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500 hover:text-white"
                >
                  Giriş / Kayıt
                </button>
                <button
                  onClick={handleLaunch}
                  disabled={launching}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 px-4 py-2 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/20 hover:opacity-95"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {launching ? 'Açılıyor...' : 'Hemen Dene'}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="alloy-grid-bg relative overflow-hidden border-b border-slate-800/70">
        <div className="alloy-glow pointer-events-none absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-6 pb-20 pt-16 text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-medium text-indigo-200">
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            Cursor & Antigravity&apos;ye %100 Çevrimiçi Rakip · Kurulum Yok, Tarayıcıda Çalışır
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl font-black tracking-tight text-white sm:text-6xl sm:leading-[1.08]">
            Tüm Yapay Zekaları Birleştir.{' '}
            <span className="bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 bg-clip-text text-transparent">
              Kendi AI Modelini Tasarla.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            <strong>Alloy IDE</strong>; OpenAI GPT, Anthropic Claude, Google Gemini,
            Perplexity ve xAI Grok modellerini tek bir bulut editörde eritir.
            İster hazır ajanları kullan, ister kendi model alaşımını üretip
            dakikalar içinde canlı yazılım çıkar.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            {PROVIDERS_SHOWCASE.map((p) => (
              <ProviderPill key={p} provider={p} />
            ))}
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={handleLaunch}
              disabled={launching}
              className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 px-7 py-3.5 text-base font-extrabold text-slate-950 shadow-xl shadow-sky-500/25 transition hover:scale-[1.02]"
            >
              <Zap className="h-5 w-5" />
              {launching ? 'Bulut Çalışma Alanı Kuruluyor...' : 'Alloy IDE’yi Başlat (Ücretsiz)'}
            </button>
            <button
              onClick={() => setUiFlags({ showAuthModal: true })}
              className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/80 px-6 py-3.5 text-base font-semibold text-white transition hover:border-sky-400/50 hover:bg-slate-800"
            >
              Hesap Oluştur & 500 Kredi Al
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Interactive Product Preview Frame */}
          <div className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0D1119] shadow-2xl shadow-black/80">
            <div className="flex items-center justify-between border-b border-slate-800 bg-[#0A0D14] px-4 py-2.5 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                <span className="ml-2 font-mono text-slate-300">
                  alloy.cloud/ide/novapulse-saas
                </span>
              </div>
              <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                Synapse 4-AI Pipeline Aktif
              </span>
            </div>
            <div className="grid grid-cols-1 divide-y divide-slate-800 md:grid-cols-12 md:divide-x md:divide-y-0">
              <div className="p-4 text-left md:col-span-3">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Dosya Gezgini
                </div>
                <div className="space-y-1.5 font-mono text-xs">
                  <div className="rounded bg-sky-500/10 px-2 py-1 text-sky-300">index.html</div>
                  <div className="px-2 py-1 text-slate-300">styles.css</div>
                  <div className="px-2 py-1 text-slate-300">app.js</div>
                </div>
              </div>
              <div className="bg-[#0B0E14] p-4 text-left font-mono text-xs leading-6 text-slate-300 md:col-span-5">
                <div className="mb-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Monaco Editor · Diff Hazır</span>
                  <span className="text-emerald-400">+28 / -4 satır</span>
                </div>
                <pre className="overflow-x-auto text-[11px]">
                  <code>{`// Synapse 4-AI Pipeline Çıktısı
const pipeline = [
  "Perplexity Sonar → Canlı API Ara",
  "Claude Sonnet 4 → Mimari Planla",
  "GPT-4.1 → Üretim Kodunu Yaz",
  "Grok 3 → Güvenlik & Hız Denetle"
];`}</code>
                </pre>
              </div>
              <div className="p-4 text-left md:col-span-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                    Synapse Studio
                  </span>
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
                    Canlı
                  </span>
                </div>
                <div className="space-y-2 text-xs text-slate-300">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                    <div className="font-semibold text-white">Alloy Full-Stack Architect</div>
                    <div className="text-[11px] text-slate-400">Claude Sonnet 4 · Temp 0.25</div>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                    <div className="font-semibold text-white">Arena: GPT vs Claude vs Grok</div>
                    <div className="text-[11px] text-slate-400">3 model yan yana yanıtlıyor</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-extrabold text-white">
            Sadece Kod Editörü Değil, Bir Yapay Zeka Dökümhanesi
          </h2>
          <p className="mt-2 text-slate-400">
            Rakipler seni tek modele kilitler. Alloy tüm zekaları tek orkestrada birleştirir.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {FEATURE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-800 bg-[#0E121B] p-6 transition hover:border-slate-700"
              >
                <div
                  className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border ${item.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Competitor Comparison */}
      <section id="comparison" className="border-y border-slate-800/80 bg-[#0C1018] py-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="mb-10 text-center">
            <h2 className="text-3xl font-extrabold text-white">
              Neden Geliştiriciler Alloy’a Geçiyor?
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Piyasadaki liderlerle net özellik karşılaştırması
            </p>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#090B10]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-4">Özellik</th>
                  <th className="px-5 py-4 text-sky-300">Alloy IDE</th>
                  <th className="px-5 py-4">Cursor</th>
                  <th className="px-5 py-4">Antigravity</th>
                  <th className="px-5 py-4">Bolt.new</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature} className="hover:bg-slate-900/40">
                    <td className="px-5 py-3.5 font-medium text-slate-200">{row.feature}</td>
                    {[row.alloy, row.cursor, row.antigravity, row.bolt].map((val, idx) => (
                      <td key={idx} className="px-5 py-3.5">
                        {val === true ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                            <Check className="h-3.5 w-3.5" /> Var
                          </span>
                        ) : val === false ? (
                          <span className="text-xs text-slate-600">—</span>
                        ) : (
                          <span className="text-xs text-amber-300">{val}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SaaS Pricing */}
      <section id="pricing" className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-extrabold text-white">Pazarlamaya Hazır SaaS Planları</h2>
          <p className="mt-2 text-sm text-slate-400">
            Kullanıcılar krediyle platformdan kullanabilir veya kendi API anahtarını (BYOK) bağlayabilir.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              tier: 'free' as const,
              name: 'Starter Cloud',
              price: '$0',
              credits: '500 Kredi / Başlangıç',
              features: [
                'Tarayıcı IDE + Canlı Önizleme',
                'Sandbox + Tüm Modellere Erişim',
                'Özel Model Tasarımcısı (Synapse)',
                'ZIP Proje Dışa Aktarım',
              ],
              highlight: false,
            },
            {
              tier: 'pro' as const,
              name: 'Alloy Pro',
              price: '$24',
              credits: '10.000 Kredi / Ay',
              features: [
                'GPT-4.1, Claude Sonnet 4, Gemini 2.5, Perplexity, Grok',
                '4-AI Pipeline Orkestrasyonu',
                'Sınırsız Arena Karşılaştırma',
                'Öncelikli Cloud Gateway',
              ],
              highlight: true,
            },
            {
              tier: 'ultra' as const,
              name: 'Alloy Ultra',
              price: '$69',
              credits: '50.000 Kredi + BYOK',
              features: [
                'Özel Modelleri Toplulukta Yayınlama',
                'Takım İçi Paylaşımlı Blueprint Kütüphanesi',
                'Sıfır Komisyonlu BYOK Modu',
                'Özel SaaS White-Label Desteği',
              ],
              highlight: false,
            },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`flex flex-col justify-between rounded-2xl border p-6 ${
                plan.highlight
                  ? 'border-sky-400/50 bg-gradient-to-b from-sky-500/10 to-[#0E121B] shadow-xl shadow-sky-500/10'
                  : 'border-slate-800 bg-[#0E121B]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                  {plan.highlight && (
                    <span className="rounded-full bg-sky-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                      En Popüler
                    </span>
                  )}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-black text-white">{plan.price}</span>
                  <span className="text-xs text-slate-400">/ ay</span>
                </div>
                <p className="mt-1 text-xs font-semibold text-sky-300">{plan.credits}</p>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-300">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                onClick={async () => {
                  if (!user) {
                    await handleLaunch();
                  } else {
                    await upgradePlan(plan.tier);
                    setView('ide');
                  }
                }}
                className={`mt-7 w-full rounded-xl py-2.5 text-sm font-bold transition ${
                  plan.highlight
                    ? 'bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 hover:opacity-95'
                    : 'border border-slate-700 bg-slate-900 text-white hover:border-slate-500'
                }`}
              >
                {user ? 'Bu Plana Geç & IDE’yi Aç' : 'Hemen Başla'}
              </button>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        Alloy IDE · Powered by Synapse Multi-AI Engine · GPT, Claude, Gemini, Perplexity & Grok
      </footer>
    </div>
  );
}
