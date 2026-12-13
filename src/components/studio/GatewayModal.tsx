import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Copy,
  ExternalLink,
  HardDriveDownload,
  KeyRound,
  Loader2,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import type { ProviderId } from '../../../shared/types';
import { apiRequest, streamPost } from '../../lib/api';
import { useIdeStore } from '../../store/useIdeStore';
import { ProviderPill } from '../common/AlloyLogo';

const PROVIDER_ENV_KEY: Record<ProviderId, string> = {
  openrouter: 'OPENROUTER_API_KEY',
  openai: 'OPENAI_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  google: 'GEMINI_API_KEY',
  xai: 'XAI_API_KEY',
  perplexity: 'PERPLEXITY_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
  qwen: 'QWEN_API_KEY',
  kimi: 'KIMI_API_KEY',
  glm: 'GLM_API_KEY',
};

const ENV_TEMPLATE = `PORT=3001
JWT_SECRET=alloy_production_secret_key

# 1. TEK KASA YOLU (Tek anahtarla tüm ABD + Çin modelleri çalışır - Önerilen):
OPENROUTER_API_KEY=sk-or-v1-...

# 2. VEYA DOĞRUDAN SAĞLAYICI ANAHTARLARI:
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
XAI_API_KEY=
PERPLEXITY_API_KEY=
DEEPSEEK_API_KEY=
QWEN_API_KEY=
KIMI_API_KEY=
GLM_API_KEY=`;

export function GatewayModal() {
  const showGatewayModal = useIdeStore((s) => s.showGatewayModal);
  const providers = useIdeStore((s) => s.providers);
  const hasOpenRouterEnv = useIdeStore((s) => s.hasOpenRouterEnv);
  const apiKeys = useIdeStore((s) => s.apiKeys);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const setApiKey = useIdeStore((s) => s.setApiKey);
  const fetchProviders = useIdeStore((s) => s.fetchProviders);
  const showToast = useIdeStore((s) => s.showToast);

  const [tab, setTab] = useState<'keys' | 'pricing' | 'guide'>('keys');
  const [testing, setTesting] = useState<Record<string, boolean>>({});
  const [testResult, setTestResult] = useState<
    Record<string, { ok: boolean; message: string }>
  >({});
  const [savingEnv, setSavingEnv] = useState(false);

  // Live Prompt Tester state
  const [liveProvider, setLiveProvider] = useState<ProviderId>('google');
  const [liveModel, setLiveModel] = useState('gemini-4-neon');
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveReply, setLiveReply] = useState<{
    mode: string;
    latencyMs: number;
    content: string;
  } | null>(null);

  // Interactive API Unit-Economics & Pricing Simulator state
  const [reqPerMonth, setReqPerMonth] = useState(800);
  const [ecoSharePct, setEcoSharePct] = useState(70);
  const [cacheHitPct, setCacheHitPct] = useState(65);

  const economics = useMemo(() => {
    // Average 1 code request = 12K input tokens + 1.5K output tokens
    const inputMTok = 0.012;
    const outputMTok = 0.0015;
    // Frontier blended (Astra 6.3 / Fable 5.2 / Carbon 4): ~$3.2 in / $14 out per 1M
    const frontierCostPerReq =
      inputMTok * 3.2 * (1 - (cacheHitPct / 100) * 0.8) + outputMTok * 14.0;
    // Eco CN / Flash blended (DeepSeek V4 / Qwen 3.8 / Gemini Neon): ~$0.25 in / $0.85 out per 1M
    const ecoCostPerReq =
      inputMTok * 0.25 * (1 - (cacheHitPct / 100) * 0.6) + outputMTok * 0.85;

    const ecoRatio = ecoSharePct / 100;
    const blendedReqCost =
      ecoCostPerReq * ecoRatio + frontierCostPerReq * (1 - ecoRatio);
    const totalApiCost = blendedReqCost * reqPerMonth;

    const proRev = 20;
    const proMargin = proRev - totalApiCost;
    const proMarginPct = Math.round((proMargin / proRev) * 100);

    const recommendedTier =
      totalApiCost <= 11
        ? '$20 Pro Kârlı'
        : totalApiCost <= 55
          ? '$100 Super (5x) Önerilir'
          : '$200 Ultra (20x) / BYOK Önerilir';

    return {
      frontierCostPerReq,
      ecoCostPerReq,
      blendedReqCost,
      totalApiCost,
      proMargin,
      proMarginPct,
      recommendedTier,
    };
  }, [reqPerMonth, ecoSharePct, cacheHitPct]);

  if (!showGatewayModal) return null;

  const handleTest = async (provider: ProviderId) => {
    const key = apiKeys[provider] || '';
    setTesting((s) => ({ ...s, [provider]: true }));
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>(
        '/api/ai/test-key',
        {
          method: 'POST',
          body: JSON.stringify({ provider, apiKey: key }),
        }
      );
      setTestResult((s) => ({ ...s, [provider]: res }));
    } catch (err) {
      setTestResult((s) => ({
        ...s,
        [provider]: {
          ok: false,
          message: err instanceof Error ? err.message : 'Test başarısız',
        },
      }));
    } finally {
      setTesting((s) => ({ ...s, [provider]: false }));
    }
  };

  const handleSaveToLocalEnv = async () => {
    const payload: Record<string, string> = {};
    (Object.keys(apiKeys) as ProviderId[]).forEach((prov) => {
      const val = (apiKeys[prov] || '').trim();
      const envName = PROVIDER_ENV_KEY[prov];
      if (val && envName) {
        payload[envName] = val;
      }
    });

    if (Object.keys(payload).length === 0) {
      showToast('Önce en az bir API anahtarı kutusunu doldurun.');
      return;
    }

    setSavingEnv(true);
    try {
      const res = await apiRequest<{ ok: boolean; savedKeys: string[] }>(
        '/api/studio/save-env',
        {
          method: 'POST',
          body: JSON.stringify({ keys: payload }),
        }
      );
      await fetchProviders();
      showToast(`${res.savedKeys.length} anahtar .env dosyasına kaydedildi ve aktif edildi!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Kayıt başarısız');
    } finally {
      setSavingEnv(false);
    }
  };

  const copyEnv = async () => {
    await navigator.clipboard.writeText(ENV_TEMPLATE);
    showToast('.env şablonu panoya kopyalandı!');
  };

  const handleRunLivePrompt = async () => {
    setLiveBusy(true);
    setLiveReply(null);
    const storeState = useIdeStore.getState();
    try {
      if (!storeState.user) {
        await storeState.enterDemo();
      }
      let outContent = '';
      let outMode = 'sandbox';
      let outLatency = 0;

      await streamPost(
        '/api/ai/chat',
        {
          prompt: 'Merhaba! Sadece tek cümleyle kendini ve aktif model adını yaz.',
          provider: liveProvider,
          model: liveModel,
          thinkingEffort: 'low',
          allowCodeEdits: false,
          userKeys: apiKeys,
        },
        (ev, data) => {
          if (ev === 'meta') {
            outMode = String(data.mode || outMode);
          } else if (ev === 'delta') {
            outContent += String(data.chunk || '');
          } else if (ev === 'done') {
            outContent = String(data.content || outContent);
            outMode = String(data.mode || outMode);
            outLatency = Number(data.latencyMs || 0);
          }
        }
      );
      setLiveReply({
        mode: outMode,
        latencyMs: outLatency,
        content: outContent,
      });
    } catch (err) {
      setLiveReply({
        mode: 'error',
        latencyMs: 0,
        content: err instanceof Error ? err.message : 'Canlı test başarısız oldu.',
      });
    } finally {
      setLiveBusy(false);
    }
  };

  const openRouterKey = apiKeys.openrouter || '';
  const openRouterLive = Boolean(openRouterKey.trim() || hasOpenRouterEnv);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#2A2926] bg-[#161513] text-[#E7E5DF] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2A2926] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF542E]/15 text-[#FF542E]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                Alloy Cloud Gateway · API Kasası &amp; Fiyatlandırma Laboratuvarı
              </h2>
              <p className="text-xs text-[#9C9990]">
                Astra 6.3, Fable 5.2, Gemini 4, Grok 4.7, Perplexity + DeepSeek V4, Qwen 3.8, Kimi, GLM
              </p>
            </div>
          </div>
          <button
            onClick={() => setUiFlags({ showGatewayModal: false })}
            className="rounded-lg p-1.5 text-[#9C9990] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2A2926] bg-[#111110] px-5 py-2.5 text-xs">
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setTab('keys')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                tab === 'keys'
                  ? 'bg-[#FF542E] text-white'
                  : 'text-[#A8A49B] hover:bg-white/5 hover:text-white'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              API Anahtarları &amp; .env Kaydet
            </button>
            <button
              onClick={() => setTab('pricing')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                tab === 'pricing'
                  ? 'bg-[#F59E0B] text-[#111110]'
                  : 'text-[#A8A49B] hover:bg-white/5 hover:text-white'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              API Maliyet &amp; Fiyat Hesaplayıcı
            </button>
            <button
              onClick={() => setTab('guide')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                tab === 'guide'
                  ? 'bg-[#10B981] text-[#111110]'
                  : 'text-[#A8A49B] hover:bg-white/5 hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Adım Adım Key Alma Rehberi
            </button>
          </div>

          <button
            type="button"
            disabled={savingEnv}
            onClick={() => void handleSaveToLocalEnv()}
            className="flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1.5 text-xs font-extrabold text-[#111110] shadow transition hover:bg-[#34D399] disabled:opacity-50"
          >
            {savingEnv ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <HardDriveDownload className="h-3.5 w-3.5" />
            )}
            Anahtarları .env&apos;ye Kaydet
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 text-xs">
          {tab === 'keys' && (
            <div className="space-y-3">
              {/* Featured Express OpenRouter 1-Key Card */}
              <div className="rounded-xl border border-[#FF542E]/40 bg-[#211714] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#FF542E]" />
                    <span className="font-extrabold text-white">
                      1. En Hızlı Yol: Tek OpenRouter Anahtarıyla 9 Sağlayıcıyı Aç
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        openRouterLive
                          ? 'bg-[#10B981]/20 text-[#34D399]'
                          : 'bg-[#F59E0B]/20 text-[#FCD34D]'
                      }`}
                    >
                      {openRouterLive ? 'Aktif' : 'Önerilen Başlangıç'}
                    </span>
                  </div>
                  <a
                    href="https://openrouter.ai/settings/keys"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#FF7857] hover:underline"
                  >
                    OpenRouter Key Al <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p className="mt-1.5 text-[11px] text-[#C8C4BC]">
                  Tek tek 9 şirkete hesap açıp kredi kartı bağlamak yerine OpenRouter&apos;dan alacağın
                  tek bir <code>sk-or-v1-...</code> anahtarını buraya girip{' '}
                  <strong>Anahtarları .env&apos;ye Kaydet</strong> dersen bütün modeller canlıya geçer.
                </p>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="password"
                    value={openRouterKey}
                    onChange={(e) => setApiKey('openrouter', e.target.value)}
                    placeholder="sk-or-v1-... (OPENROUTER_API_KEY)"
                    className="flex-1 rounded-lg border border-[#3A3530] bg-[#111110] px-3 py-1.5 font-mono text-xs text-white outline-none focus:border-[#FF542E]"
                  />
                  <button
                    type="button"
                    disabled={!openRouterKey || testing.openrouter}
                    onClick={() => void handleTest('openrouter')}
                    className="flex items-center gap-1 rounded-lg border border-[#3A3530] bg-[#1C1B19] px-3 py-1.5 font-semibold text-white hover:bg-[#2A2825] disabled:opacity-40"
                  >
                    {testing.openrouter ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                    )}
                    Test Et
                  </button>
                </div>
                {testResult.openrouter && (
                  <div
                    className={`mt-2 text-[11px] font-semibold ${
                      testResult.openrouter.ok ? 'text-[#34D399]' : 'text-rose-400'
                    }`}
                  >
                    {testResult.openrouter.message}
                  </div>
                )}
              </div>

              {/* Instant Live Prompt End-to-End Tester */}
              <div className="rounded-xl border border-[#10B981]/35 bg-[#121F1A] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-[#34D399]">
                    Canlı Prompt Testi (Gerçek Model Yanıtını Şimdi Gör)
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={`${liveProvider}::${liveModel}`}
                      onChange={(e) => {
                        const [p, ...m] = e.target.value.split('::');
                        setLiveProvider(p as ProviderId);
                        setLiveModel(m.join('::'));
                      }}
                      className="rounded-lg border border-[#2E2D2A] bg-[#111110] px-2.5 py-1 text-[11px] text-white outline-none"
                    >
                      {providers.map((p) =>
                        p.models.map((m) => (
                          <option key={`${p.id}::${m.id}`} value={`${p.id}::${m.id}`}>
                            {p.name} · {m.name}
                          </option>
                        ))
                      )}
                    </select>
                    <button
                      type="button"
                      disabled={liveBusy}
                      onClick={() => void handleRunLivePrompt()}
                      className="flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1 text-[11px] font-bold text-[#111110] hover:bg-[#34D399] disabled:opacity-50"
                    >
                      {liveBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                      Gerçek AI Testi Gönder
                    </button>
                  </div>
                </div>
                {liveReply && (
                  <div className="mt-2.5 rounded-lg border border-[#262522] bg-[#111110] p-2.5 text-[11px]">
                    <div className="mb-1 flex items-center justify-between text-[10px]">
                      <span
                        className={`font-bold uppercase ${
                          liveReply.mode === 'sandbox'
                            ? 'text-[#F59E0B]'
                            : liveReply.mode === 'error'
                              ? 'text-rose-400'
                              : 'text-[#34D399]'
                        }`}
                      >
                        Mod: {liveReply.mode}
                      </span>
                      {liveReply.latencyMs > 0 && (
                        <span className="text-[#9C9990]">{liveReply.latencyMs} ms</span>
                      )}
                    </div>
                    <div className="whitespace-pre-wrap text-[#E7E5DF]">
                      {liveReply.content}
                    </div>
                  </div>
                )}
              </div>

              {/* Direct Provider Cards */}
              {providers.map((p) => {
                const userKey = apiKeys[p.id] || '';
                const statusLabel = userKey
                  ? 'Tarayıcı/BYOK Aktif'
                  : p.configured
                    ? 'Sunucu .env Aktif'
                    : p.viaOpenRouter
                      ? 'OpenRouter Üzerinden Aktif'
                      : 'Sandbox Önizleme';
                const isLive = Boolean(userKey || p.configured || p.viaOpenRouter);
                const result = testResult[p.id];
                const leadModel = p.models[0];

                return (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[#2A2926] bg-[#111110] p-3.5"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <ProviderPill provider={p.id} />
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            isLive
                              ? 'bg-[#10B981]/15 text-[#34D399]'
                              : 'bg-[#F59E0B]/15 text-[#FCD34D]'
                          }`}
                        >
                          {statusLabel}
                        </span>
                        {leadModel && (
                          <span className="rounded-md border border-[#2A2926] bg-[#1A1917] px-2 py-0.5 font-mono text-[10px] text-[#A8A49B]">
                            1M Token: ${leadModel.inputCostPer1M} In / ${leadModel.outputCostPer1M} Out
                          </span>
                        )}
                      </div>
                      <a
                        href={p.consoleUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F59E0B] hover:underline"
                      >
                        Konsoldan Al <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <p className="mb-2 text-[11px] text-[#9C9990]">{p.docsHint}</p>

                    <div className="flex gap-2">
                      <input
                        type="password"
                        value={userKey}
                        onChange={(e) => setApiKey(p.id, e.target.value)}
                        placeholder={`${PROVIDER_ENV_KEY[p.id] || ''}...`}
                        className="flex-1 rounded-lg border border-[#2A2926] bg-[#161513] px-3 py-1.5 font-mono text-xs text-white outline-none focus:border-[#FF542E]"
                      />
                      <button
                        type="button"
                        disabled={!userKey || testing[p.id]}
                        onClick={() => void handleTest(p.id)}
                        className="flex items-center gap-1 rounded-lg border border-[#2A2926] bg-[#1C1B19] px-3 py-1.5 font-semibold text-white hover:bg-[#2A2825] disabled:opacity-40"
                      >
                        {testing[p.id] ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                        )}
                        Test Et
                      </button>
                    </div>

                    {result && (
                      <div
                        className={`mt-2 text-[11px] font-semibold ${
                          result.ok ? 'text-[#34D399]' : 'text-rose-400'
                        }`}
                      >
                        {result.message}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'pricing' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#F59E0B]/35 bg-[#1E1A12] p-4">
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#FBBF24]">
                  <TrendingUp className="h-4 w-4" />
                  Alloy Ticari Fiyatlandırma &amp; API Maliyet Simülatörü
                </div>
                <p className="mt-1 text-[11px] text-[#D1CEC6]">
                  Cursor veya Antigravity gibi abonelik satarken zarar etmemek için gerçek token
                  maliyetine göre aylık $20 Pro / $100 Super / $200 Ultra marjını canlı test et.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-4 rounded-xl border border-[#2A2926] bg-[#111110] p-4">
                  <div>
                    <div className="flex justify-between text-[11px] font-bold">
                      <span>Kullanıcı Aylık Ajan İsteği</span>
                      <span className="text-[#FF7857]">{reqPerMonth} istek / ay</span>
                    </div>
                    <input
                      type="range"
                      min={100}
                      max={3000}
                      step={50}
                      value={reqPerMonth}
                      onChange={(e) => setReqPerMonth(Number(e.target.value))}
                      className="mt-2 w-full accent-[#FF542E]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-bold">
                      <span>Ekonomik Model Oranı (DeepSeek V4 / Qwen / Neon)</span>
                      <span className="text-[#34D399]">%{ecoSharePct}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={ecoSharePct}
                      onChange={(e) => setEcoSharePct(Number(e.target.value))}
                      className="mt-2 w-full accent-[#10B981]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-bold">
                      <span>Prompt Caching İsabet Oranı</span>
                      <span className="text-[#FBBF24]">%{cacheHitPct}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={85}
                      step={5}
                      value={cacheHitPct}
                      onChange={(e) => setCacheHitPct(Number(e.target.value))}
                      className="mt-2 w-full accent-[#F59E0B]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#2A2926] bg-[#111110] p-4">
                    <div className="text-[10px] font-bold uppercase text-[#9C9990]">
                      Tahmini API Faturan / Kişi
                    </div>
                    <div className="mt-1 text-2xl font-black text-[#FF7857]">
                      ${economics.totalApiCost.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[10px] text-[#9C9990]">
                      İstek başı ort. ${economics.blendedReqCost.toFixed(4)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#2A2926] bg-[#111110] p-4">
                    <div className="text-[10px] font-bold uppercase text-[#9C9990]">
                      $20 Pro Net Marjı
                    </div>
                    <div
                      className={`mt-1 text-2xl font-black ${
                        economics.proMargin >= 0 ? 'text-[#34D399]' : 'text-rose-400'
                      }`}
                    >
                      ${economics.proMargin.toFixed(2)} ({economics.proMarginPct}%)
                    </div>
                    <div className="mt-1 text-[10px] text-[#9C9990]">
                      {economics.recommendedTier}
                    </div>
                  </div>

                  <div className="col-span-2 rounded-xl border border-[#2A2926] bg-[#111110] p-4">
                    <div className="text-[11px] font-bold text-white">
                      Model Başına Resmi API Maliyeti (1M Input / 1M Output)
                    </div>
                    <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1 text-[11px]">
                      {providers.flatMap((p) =>
                        p.models.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between border-b border-[#22211E] pb-1"
                          >
                            <span className="font-semibold text-[#E7E5DF]">{m.name}</span>
                            <span className="font-mono text-[#A8A49B]">
                              ${m.inputCostPer1M} / ${m.outputCostPer1M} ·{' '}
                              <strong className="text-[#F59E0B]">{m.creditMultiplier}x</strong>
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'guide' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#10B981]/35 bg-[#121F1A] p-4 text-[#E7E5DF]">
                <h3 className="font-bold text-[#34D399]">
                  1. Seçenek (Önerilen): Tek Anahtar ile Tüm AI Şirketleri (OpenRouter)
                </h3>
                <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] text-[#C8C4BC]">
                  <li>
                    <code>openrouter.ai/settings/keys</code> adresinden ücretsiz hesap açıp{' '}
                    <strong>Create Key</strong> butonuna bas.
                  </li>
                  <li>
                    Test için ücretsiz (<code>:free</code>) modelleri hemen deneyebilir veya cüzdana $5–$10 bakiye yükleyip Astra, Claude, Gemini, DeepSeek V4 ve Qwen 3.8&apos;in hepsini açabilirsin.
                  </li>
                  <li>
                    Aldığın anahtarı yukarıdaki ilk kutuya yapıştırıp{' '}
                    <strong>Anahtarları .env&apos;ye Kaydet</strong> butonuna bas — sunucu yeniden başlatmadan anında çalışır!
                  </li>
                </ol>
              </div>

              <div className="rounded-xl border border-[#F59E0B]/35 bg-[#1E1A12] p-4 text-[#E7E5DF]">
                <h3 className="font-bold text-[#FBBF24]">
                  2. Seçenek: Ücretsiz Başlangıç (Google Gemini) + Çinli Ekonomik Modeller
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[11px] text-[#C8C4BC]">
                  <li>
                    <strong>Google AI Studio (Ücretsiz Kota Var):</strong>{' '}
                    <code>aistudio.google.com/apikey</code> üzerinden kart girmeden <code>GEMINI_API_KEY</code> alabilirsin.
                  </li>
                  <li>
                    <strong>DeepSeek Platform:</strong> <code>platform.deepseek.com</code> üzerinden $2–$5 bakiye bile binlerce kodlama isteği çalıştırır.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-[#2A2926] bg-[#111110] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-bold text-white">.env Dosyası Örnek Şablonu</span>
                  <button
                    onClick={() => void copyEnv()}
                    className="flex items-center gap-1 rounded-lg border border-[#2A2926] bg-[#1C1B19] px-2.5 py-1 text-[11px] text-white hover:bg-[#2A2825]"
                  >
                    <Copy className="h-3 w-3" /> Şablonu Kopyala
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-lg bg-[#0B0A09] p-3 font-mono text-[11px] text-[#34D399]">
                  {ENV_TEMPLATE}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
