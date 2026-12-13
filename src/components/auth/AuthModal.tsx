import React, { useState } from 'react';
import { Loader2, Sparkles, X, Zap } from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';
import { AlloyLogo } from '../common/AlloyLogo';

export function AuthModal() {
  const showAuthModal = useIdeStore((s) => s.showAuthModal);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const login = useIdeStore((s) => s.login);
  const register = useIdeStore((s) => s.register);
  const enterDemo = useIdeStore((s) => s.enterDemo);

  const [tab, setTab] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!showAuthModal) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (tab === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İşlem başarısız.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setLoading(true);
    try {
      await enterDemo();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo başlatılamadı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#0E121B] p-6 shadow-2xl">
        <button
          onClick={() => setUiFlags({ showAuthModal: false })}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <AlloyLogo size={36} />
          <div>
            <h2 className="text-lg font-bold text-white">Alloy Cloud Hesabı</h2>
            <p className="text-xs text-slate-400">
              Tek hesapla GPT, Claude, Gemini, Perplexity & Grok
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDemo}
          disabled={loading}
          className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:opacity-95 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Zap className="h-4 w-4" />
          )}
          Tek Tıkla Demo IDE&apos;yi Aç (10.000 Kredi)
        </button>

        <div className="mb-4 grid grid-cols-2 rounded-xl bg-slate-900/90 p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`rounded-lg py-2 transition ${
              tab === 'register'
                ? 'bg-slate-800 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Hesap Oluştur (500 Kredi)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`rounded-lg py-2 transition ${
              tab === 'login'
                ? 'bg-slate-800 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Giriş Yap
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {tab === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Ad Soyad
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Örn: Yusuf Demir"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              E-posta
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="developer@sirket.com"
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Şifre
            </label>
            <input
              type="password"
              required
              minLength={4}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="En az 4 karakter"
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/20 px-4 py-2.5 text-sm font-semibold text-sky-200 transition hover:bg-sky-500/30 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {tab === 'register' ? 'Ücretsiz Başla' : 'Bulut IDE’ye Gir'}
          </button>
        </form>
      </div>
    </div>
  );
}
