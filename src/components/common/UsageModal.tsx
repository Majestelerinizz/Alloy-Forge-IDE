import React from 'react';
import { BarChart3, Clock, X, Zap } from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';

export function UsageModal() {
  const showUsageModal = useIdeStore((s) => s.showUsageModal);
  const user = useIdeStore((s) => s.user);
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const navigateWeb = useIdeStore((s) => s.navigateWeb);
  const subscribePlan = useIdeStore((s) => s.subscribePlan);

  if (!showUsageModal || !user) return null;

  const monthlyPct = Math.min(
    100,
    Math.round((user.credits / Math.max(1, user.maxCredits)) * 100)
  );
  const windowPct = Math.min(
    100,
    Math.round(
      (user.windowCreditsRemaining / Math.max(1, user.windowCreditsMax)) * 100
    )
  );
  const entries = Object.entries(user.usageByModel || {});

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border border-[#2A2926] bg-[#161513] p-6 text-[#E7E5DF] shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-[#FF542E]" />
            <div>
              <h2 className="text-base font-extrabold text-white">
                Kota &amp; Model Kullanımı (View Usage)
              </h2>
              <p className="text-xs text-[#9C9990]">
                Aktif Plan:{' '}
                <strong className="text-[#FF542E]">{user.plan.toUpperCase()}</strong> (
                {user.billingCycle === 'yearly' ? 'Yıllık' : 'Aylık'})
              </p>
            </div>
          </div>
          <button
            onClick={() => setUiFlags({ showUsageModal: false })}
            className="rounded-lg p-1.5 text-[#9C9990] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#2A2926] bg-[#111110] p-4">
            <div className="flex items-center justify-between text-xs text-[#9C9990]">
              <span className="flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-[#FF542E]" />
                Aylık Fast Kredi
              </span>
              <span className="font-bold text-white">
                {user.credits} / {user.maxCredits}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#262522]">
              <div
                className="h-full bg-gradient-to-r from-[#FF542E] to-[#F59E0B]"
                style={{ width: `${monthlyPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#2A2926] bg-[#111110] p-4">
            <div className="flex items-center justify-between text-xs text-[#9C9990]">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#10B981]" />
                5 Saatlik Pencere
              </span>
              <span className="font-bold text-white">
                {user.windowCreditsRemaining} / {user.windowCreditsMax}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#262522]">
              <div
                className="h-full bg-[#10B981]"
                style={{ width: `${windowPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[#2A2926] bg-[#111110] p-4">
          <div className="mb-2 text-xs font-semibold text-white">
            Model Bazlı Harcama ({user.totalTokensUsed.toLocaleString('tr-TR')} toplam token)
          </div>
          {entries.length === 0 ? (
            <p className="text-xs text-[#78756E]">Henüz model kullanımı kaydedilmedi.</p>
          ) : (
            <div className="max-h-40 space-y-1.5 overflow-y-auto text-xs">
              {entries.map(([modelId, stat]) => (
                <div
                  key={modelId}
                  className="flex items-center justify-between rounded-lg bg-[#1A1917] px-3 py-1.5"
                >
                  <span className="font-mono text-[#E7E5DF]">{modelId}</span>
                  <span className="text-[#9C9990]">
                    {stat.requests} istek · {stat.credits} kredi ·{' '}
                    {stat.tokens.toLocaleString('tr-TR')} tok
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#262522] pt-4">
          <div className="flex gap-2">
            {[
              { id: 'pro' as const, label: 'Pro $20' },
              { id: 'super' as const, label: 'Super 5x $100' },
              { id: 'ultra' as const, label: 'Ultra 20x $200' },
            ].map((tier) => (
              <button
                key={tier.id}
                onClick={() => subscribePlan(tier.id, user.billingCycle)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  user.plan === tier.id
                    ? 'border-[#FF542E] bg-[#FF542E]/15 text-[#FF542E]'
                    : 'border-[#2E2D2A] bg-[#111110] text-[#C8C4BC] hover:border-[#FF542E]/40'
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>
          {!isDesktop && (
            <button
              onClick={() => {
                setUiFlags({ showUsageModal: false });
                navigateWeb('pricing');
              }}
              className="text-xs font-semibold text-[#F59E0B] hover:underline"
            >
              Tüm Planları Gör →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
