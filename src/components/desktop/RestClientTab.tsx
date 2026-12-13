import React, { useState } from 'react';
import { Globe, Loader2, Play, Sparkles, X } from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

const PRESETS: Array<{ label: string; method: HttpMethod; url: string; body?: string }> = [
  { label: 'Health Check', method: 'GET', url: 'http://localhost:3001/api/health' },
  { label: 'AI Providers', method: 'GET', url: 'http://localhost:3001/api/studio/providers' },
  { label: 'Billing Plans', method: 'GET', url: 'http://localhost:3001/api/billing/plans' },
  {
    label: 'OpenVSX Search',
    method: 'GET',
    url: 'http://localhost:3001/api/studio/openvsx/search?query=docker',
  },
];

export function RestClientTab() {
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);

  const [method, setMethod] = useState<HttpMethod>('GET');
  const [url, setUrl] = useState('http://localhost:3001/api/health');
  const [reqTab, setReqTab] = useState<'headers' | 'body'>('headers');
  const [headersJson, setHeadersJson] = useState(
    '{\n  "Content-Type": "application/json"\n}'
  );
  const [bodyJson, setBodyJson] = useState('{\n  \n}');
  const [loading, setLoading] = useState(false);
  const [responseState, setResponseState] = useState<{
    status: number;
    statusText: string;
    durationMs: number;
    sizeBytes: number;
    body: string;
    error?: string;
  } | null>(null);

  const isDark = ideTheme === 'dark';
  const shellBg = isDark
    ? 'bg-[#111110] text-[#E7E5DF]'
    : 'bg-[#FAFAF7] text-[#141413]';
  const cardCls = isDark
    ? 'border-[#262522] bg-[#161513]'
    : 'border-[#E6E4DD] bg-white';
  const inputCls = isDark
    ? 'border-[#2E2D2A] bg-[#111110] text-white focus:border-[#FF542E]'
    : 'border-[#D9D7CE] bg-white text-[#141413] focus:border-[#FF542E]';
  const mutedCls = isDark ? 'text-[#9C9990]' : 'text-[#57544F]';

  const sendRequest = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!url.trim() || loading) return;
    setLoading(true);
    const started = performance.now();
    try {
      let headers: Record<string, string> = {};
      try {
        headers = JSON.parse(headersJson) as Record<string, string>;
      } catch {
        headers = {};
      }
      const res = await fetch(url.trim(), {
        method,
        headers,
        body: method !== 'GET' ? bodyJson : undefined,
      });
      const text = await res.text();
      const durationMs = Math.round(performance.now() - started);
      let pretty = text;
      try {
        pretty = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // Keep raw text
      }
      setResponseState({
        status: res.status,
        statusText: res.statusText || 'OK',
        durationMs,
        sizeBytes: new Blob([text]).size,
        body: pretty,
      });
    } catch (err) {
      setResponseState({
        status: 0,
        statusText: 'Network Error',
        durationMs: Math.round(performance.now() - started),
        sizeBytes: 0,
        body: '',
        error: err instanceof Error ? err.message : 'İstek gönderilemedi.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`flex min-h-0 flex-1 flex-col overflow-y-auto p-6 text-xs ${shellBg}`}>
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF542E]/15 text-[#FF542E]">
              <Globe className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold">
                Alloy Yerleşik REST API İstemcisi
              </h2>
              <p className={`text-[11px] ${mutedCls}`}>
                IDE içinden lokal veya canlı HTTP endpointlerini anlık test et
              </p>
            </div>
          </div>
          <button
            onClick={() => setUiFlags({ showRestClient: false })}
            className={`rounded-lg p-1.5 ${
              isDark ? 'text-[#9C9990] hover:bg-white/10' : 'text-[#57544F] hover:bg-black/5'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={`text-[10px] font-bold uppercase ${mutedCls}`}>
            Hızlı Testler:
          </span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => {
                setMethod(p.method);
                setUrl(p.url);
                if (p.body) setBodyJson(p.body);
              }}
              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${cardCls} hover:border-[#FF542E]`}
            >
              <span className="font-mono text-[#10B981]">{p.method}</span> · {p.label}
            </button>
          ))}
        </div>

        {/* Request Bar */}
        <form onSubmit={sendRequest} className="flex gap-2">
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as HttpMethod)}
            className={`rounded-xl border px-3 py-2 font-mono text-xs font-bold outline-none ${inputCls}`}
          >
            {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as HttpMethod[]).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://api.example.com/v1/..."
            className={`flex-1 rounded-xl border px-3 py-2 font-mono text-xs outline-none ${inputCls}`}
          />
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl bg-[#FF542E] px-5 py-2 font-bold text-white shadow hover:bg-[#FF6845] disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            Gönder
          </button>
        </form>

        {/* Headers / Body */}
        <div className={`rounded-2xl border p-3 ${cardCls}`}>
          <div className="mb-2 flex gap-2 border-b border-inherit pb-2 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setReqTab('headers')}
              className={reqTab === 'headers' ? 'text-[#FF542E]' : mutedCls}
            >
              Headers (JSON)
            </button>
            <button
              type="button"
              onClick={() => setReqTab('body')}
              className={reqTab === 'body' ? 'text-[#FF542E]' : mutedCls}
            >
              Body (JSON)
            </button>
          </div>
          {reqTab === 'headers' ? (
            <textarea
              rows={4}
              value={headersJson}
              onChange={(e) => setHeadersJson(e.target.value)}
              className={`w-full rounded-xl border p-2.5 font-mono text-[11px] outline-none ${inputCls}`}
            />
          ) : (
            <textarea
              rows={5}
              value={bodyJson}
              onChange={(e) => setBodyJson(e.target.value)}
              className={`w-full rounded-xl border p-2.5 font-mono text-[11px] outline-none ${inputCls}`}
            />
          )}
        </div>

        {/* Response */}
        <div className={`flex min-h-[200px] flex-1 flex-col rounded-2xl border p-4 ${cardCls}`}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-inherit pb-2">
            <span className="flex items-center gap-1.5 font-bold">
              <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
              Response
            </span>
            {responseState && (
              <div className="flex items-center gap-3 font-mono text-[11px]">
                <span
                  className={`rounded-full px-2 py-0.5 font-bold ${
                    responseState.status >= 200 && responseState.status < 300
                      ? 'bg-[#10B981]/15 text-[#10B981]'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {responseState.status || 'ERR'} {responseState.statusText}
                </span>
                <span className={mutedCls}>{responseState.durationMs} ms</span>
                <span className={mutedCls}>
                  {(responseState.sizeBytes / 1024).toFixed(2)} KB
                </span>
              </div>
            )}
          </div>

          {!responseState ? (
            <div className={`flex flex-1 items-center justify-center ${mutedCls}`}>
              Yanıtı görmek için bir URL seçip &quot;Gönder&quot; butonuna basın.
            </div>
          ) : responseState.error ? (
            <div className="rounded-xl bg-rose-500/10 p-3 font-mono text-rose-400">
              {responseState.error}
            </div>
          ) : (
            <pre className="flex-1 overflow-auto font-mono text-[11px] leading-relaxed">
              {responseState.body}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
