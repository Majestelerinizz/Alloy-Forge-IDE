import React, { useState } from 'react';
import { Check, Cpu, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import type { BillingCycle, PlanTier } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { ProviderPill } from '../../components/common/AlloyLogo';
import { KineticCanvas } from '../../components/web/KineticCanvas';
import { TactileCard } from '../../components/web/TactileCard';
import { WebNavbar } from '../../components/web/WebNavbar';

export function PricingPage() {
  const planCatalog = useIdeStore((s) => s.planCatalog);
  const providers = useIdeStore((s) => s.providers);
  const user = useIdeStore((s) => s.user);
  const webTheme = useIdeStore((s) => s.webTheme);
  const subscribePlan = useIdeStore((s) => s.subscribePlan);
  const navigateWeb = useIdeStore((s) => s.navigateWeb);

  const isDark = webTheme === 'dark';
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [tab, setTab] = useState<'plans' | 'models' | 'quota' | 'enterprise'>('plans');

  const handleChoose = async (planId: PlanTier) => {
    await subscribePlan(planId, cycle);
    navigateWeb('agents');
  };

  const pageBg = isDark ? 'bg-[#121210] text-[#F5F4F0]' : 'bg-[#FAFAF7] text-[#111214]';
  const headerBg = isDark ? 'border-[#2A2926] bg-[#161513]' : 'border-[#E6E4DD] bg-white';
  const cardBg = isDark ? 'border-[#2A2926] bg-[#1A1917] text-[#F5F4F0]' : 'border-[#E6E4DD] bg-white text-[#111214]';
  const mutedText = isDark ? 'text-[#A8A49B]' : 'text-[#52524E]';

  return (
    <div className={`min-h-screen transition-colors ${pageBg}`}>
      <WebNavbar />

      {/* Header + Kinetic Strip */}
      <section className={`relative overflow-hidden border-b pb-12 pt-14 ${headerBg}`}>
        <KineticCanvas density="strip" />
        <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
          <h1 className="text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
            $0&apos;dan $200 Ultra&apos;ya{' '}
            <span className="text-[#FF542E]">Şeffaf Abonelikler</span>
          </h1>
          <p className={`mx-auto mt-3 max-w-2xl text-sm ${mutedText}`}>
            Ücretsiz başla, günlük mühendislik için $20 Pro&apos;ya geç; ağır paralel ajanlar
            için $100 Super (5x) veya $200 Ultra (20x) seç. Yıllıkta %20 tasarruf et.
          </p>

          {/* Monthly / Yearly Toggle */}
          <div
            className={`mt-7 inline-flex items-center gap-1 rounded-full border p-1.5 text-xs font-bold shadow-sm ${
              isDark ? 'border-[#2A2926] bg-[#121210]' : 'border-[#E6E4DD] bg-[#FAFAF7]'
            }`}
          >
            <button
              onClick={() => setCycle('monthly')}
              className={`rounded-full px-5 py-2 transition ${
                cycle === 'monthly'
                  ? isDark
                    ? 'bg-[#F5F4F0] text-[#111214]'
                    : 'bg-[#111214] text-white'
                  : mutedText
              }`}
            >
              Aylık Ödeme
            </button>
            <button
              onClick={() => setCycle('yearly')}
              className={`flex items-center gap-2 rounded-full px-5 py-2 transition ${
                cycle === 'yearly' ? 'bg-[#FF542E] text-white' : mutedText
              }`}
            >
              Yıllık Ödeme
              <span className="rounded-full bg-[#10B981] px-2 py-0.5 text-[10px] font-extrabold text-white">
                %20 İndirim
              </span>
            </button>
          </div>

          {/* Pill sub-nav */}
          <div className="mt-7 flex flex-wrap justify-center gap-2 text-xs">
            {[
              { id: 'plans', label: 'Subscription Plans' },
              { id: 'models', label: 'Model Detayları (Astra · Fable · Gemini · DeepSeek · Qwen)' },
              { id: 'quota', label: 'Quota & 5h Credits' },
              { id: 'enterprise', label: 'Enterprise Setup' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() =>
                  setTab(t.id as 'plans' | 'models' | 'quota' | 'enterprise')
                }
                className={`tactile-btn rounded-full border px-4 py-1.5 font-semibold transition ${
                  tab === t.id
                    ? isDark
                      ? 'border-[#F5F4F0] bg-[#F5F4F0] text-[#111214]'
                      : 'border-[#111214] bg-[#111214] text-white'
                    : `${cardBg}`
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-6 py-14">
        {tab === 'plans' && (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-5">
            {planCatalog.map((plan, idx) => {
              const displayPrice =
                cycle === 'yearly' ? plan.yearlyMonthlyPrice : plan.monthlyPrice;
              const isCurrent = user?.plan === plan.id;
              const isUltra = plan.id === 'ultra';
              const isPro = plan.id === 'pro';
              const isSuper = plan.id === 'super';

              return (
                <TactileCard
                  key={plan.id}
                  delayMs={idx * 50}
                  glowColor={
                    isUltra
                      ? 'rgba(245, 158, 11, 0.22)'
                      : isPro
                        ? 'rgba(255, 84, 46, 0.16)'
                        : 'rgba(16, 185, 129, 0.14)'
                  }
                  className={`rounded-3xl border p-6 ${
                    isUltra
                      ? 'border-[#F59E0B]/50 bg-[#111214] text-white shadow-2xl shadow-black/25'
                      : isPro
                        ? isDark
                          ? 'border-[#FF542E] bg-[#1D1816] text-white shadow-xl shadow-[#FF542E]/10'
                          : 'border-[#FF542E] bg-white shadow-xl shadow-[#FF542E]/10'
                        : isSuper
                          ? isDark
                            ? 'border-[#F59E0B]/50 bg-[#1F1B12] text-[#F5F4F0]'
                            : 'border-[#F59E0B]/60 bg-[#FFFBEB]'
                          : `${cardBg} shadow-sm`
                  }`}
                >
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            isUltra
                              ? 'bg-[#F59E0B] text-[#111214]'
                              : isPro
                                ? 'bg-[#FF542E] text-white'
                                : isSuper
                                  ? 'bg-[#F59E0B]/20 text-[#92400E]'
                                  : 'bg-[#F3F2EC] text-[#52524E]'
                          }`}
                        >
                          {plan.badge}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-bold text-[#10B981]">
                            ● Aktif
                          </span>
                        )}
                      </div>

                      <h3 className="mt-4 text-xl font-extrabold">{plan.name}</h3>
                      <p
                        className={`mt-1 min-h-[36px] text-[11px] ${
                          isUltra ? 'text-stone-400' : mutedText
                        }`}
                      >
                        {plan.tagline}
                      </p>

                      <div className="mt-5 flex items-baseline gap-1">
                        <span className="text-4xl font-black tracking-tight">
                          ${displayPrice}
                        </span>
                        <span
                          className={`text-xs ${
                            isUltra ? 'text-stone-400' : mutedText
                          }`}
                        >
                          / ay{plan.id === 'enterprise' ? ' koltuk' : ''}
                        </span>
                      </div>
                      {cycle === 'yearly' && plan.yearlyTotal > 0 && (
                        <div className="mt-1 text-[11px] font-semibold text-[#10B981]">
                          Yıllık ${plan.yearlyTotal} faturalanır
                        </div>
                      )}

                      <div
                        className={`mt-4 rounded-xl px-3 py-2 text-[11px] font-bold ${
                          isUltra
                            ? 'bg-white/10 text-[#F59E0B]'
                            : isDark
                              ? 'bg-[#121210] text-[#F5F4F0]'
                              : 'bg-[#FAFAF7] text-[#111214]'
                        }`}
                      >
                        {plan.creditsPerMonth.toLocaleString('tr-TR')} Kredi ·{' '}
                        {plan.maxParallelAgents} Paralel Ajan
                      </div>

                      <ul
                        className={`mt-5 space-y-2.5 text-[11px] ${
                          isUltra ? 'text-stone-300' : mutedText
                        }`}
                      >
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      onClick={() => void handleChoose(plan.id)}
                      className={`tactile-btn mt-7 w-full rounded-full py-2.5 text-xs font-bold ${
                        isUltra
                          ? 'bg-[#F59E0B] text-[#111214] hover:bg-[#FBBF24]'
                          : isPro
                            ? 'bg-[#FF542E] text-white shadow-md shadow-[#FF542E]/25'
                            : 'bg-[#111214] text-white hover:bg-[#23252A]'
                      }`}
                    >
                      {isCurrent ? 'Mevcut Planın' : `${plan.name} Seç`}
                    </button>
                  </div>
                </TactileCard>
              );
            })}
          </div>
        )}

        {tab === 'models' && (
          <div className={`overflow-x-auto rounded-3xl border shadow-sm ${cardBg}`}>
            <table className="w-full text-left text-xs">
              <thead>
                <tr
                  className={`border-b text-[11px] font-bold uppercase ${
                    isDark
                      ? 'border-[#2A2926] bg-[#121210] text-[#A8A49B]'
                      : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#52524E]'
                  }`}
                >
                  <th className="px-5 py-3.5">Sağlayıcı</th>
                  <th className="px-5 py-3.5">Model</th>
                  <th className="px-5 py-3.5">Resmi API ID</th>
                  <th className="px-5 py-3.5">Bağlam</th>
                  <th className="px-5 py-3.5">Temel Kredi</th>
                  <th className="px-5 py-3.5">Thinking Effort</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-[#2A2926]' : 'divide-[#E6E4DD]'}`}>
                {providers.flatMap((p) =>
                  p.models.map((m) => (
                    <tr
                      key={`${p.id}-${m.id}`}
                      className={isDark ? 'hover:bg-[#22211E]' : 'hover:bg-[#FAFAF7]'}
                    >
                      <td className="px-5 py-3.5">
                        <ProviderPill
                          provider={p.id}
                          compact
                          theme={isDark ? 'dark' : 'light'}
                        />
                      </td>
                      <td className="px-5 py-3.5 font-bold">{m.name}</td>
                      <td className="px-5 py-3.5 font-mono text-[#FF542E]">{m.id}</td>
                      <td className={`px-5 py-3.5 ${mutedText}`}>{m.contextWindow}</td>
                      <td className="px-5 py-3.5 font-extrabold text-[#10B981]">
                        {m.creditMultiplier}x
                      </td>
                      <td className={`px-5 py-3.5 ${mutedText}`}>
                        Low {m.effortMultipliers.low}x · Med {m.effortMultipliers.medium}x · High{' '}
                        {m.effortMultipliers.high}x
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'quota' && (
          <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
            <TactileCard className={`rounded-3xl border p-7 shadow-sm ${cardBg}`}>
              <Zap className="mb-3 h-7 w-7 text-[#FF542E]" />
              <h3 className="text-lg font-extrabold">
                5 Saatlik Kayan Pencere + Aylık Kredi
              </h3>
              <p className={`mt-2 text-xs leading-relaxed ${mutedText}`}>
                Her 5 saatte bir hızlı yenilenen pencere + aylık toplam kredi havuzu birlikte
                çalışır. DeepSeek V4, Qwen 3.8, Kimi ve GLM sadece 0.05–0.8 kredi tükettiği için
                günlük işlerde kotanız kolay kolay erimez.
              </p>
            </TactileCard>
            <TactileCard className={`rounded-3xl border p-7 shadow-sm ${cardBg}`}>
              <Cpu className="mb-3 h-7 w-7 text-[#10B981]" />
              <h3 className="text-lg font-extrabold">
                Prompt Caching Kâr Kalkanı
              </h3>
              <p className={`mt-2 text-xs leading-relaxed ${mutedText}`}>
                Aynı kod tabanı tekrar tekrar okunduğunda Prompt Caching devreye girer ve arka
                plandaki sağlayıcı maliyeti %75–90 düşer. $20 / $100 / $200 paketlerde hem
                müşteri kazanır hem şirket marjı korunur.
              </p>
            </TactileCard>
          </div>
        )}

        {tab === 'enterprise' && (
          <div className={`mx-auto max-w-3xl rounded-3xl border p-9 text-center shadow-sm ${cardBg}`}>
            <ShieldCheck className="mx-auto mb-3 h-9 w-9 text-[#10B981]" />
            <h3 className="text-2xl font-extrabold">
              Kurumsal Takım &amp; Pay-As-You-Go
            </h3>
            <p className={`mt-2 text-xs leading-relaxed ${mutedText}`}>
              Koltuk başı $35/ay havuzlu model veya $0 koltuk + doğrudan tüketim bazlı API
              faturası. ZDR, SAML SSO, Sandboxed Worktrees ve Audit Artifacts dahildir.
            </p>
            <button
              onClick={() => navigateWeb('enterprise')}
              className={`tactile-btn mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold ${
                isDark ? 'bg-[#FF542E] text-white' : 'bg-[#111214] text-white'
              }`}
            >
              <Sparkles className={`h-4 w-4 ${isDark ? 'text-white' : 'text-[#F59E0B]'}`} />
              Enterprise Mimarisini İncele
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
