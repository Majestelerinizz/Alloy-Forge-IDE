import React, { useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  Cpu,
  Download,
  Layers,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  Workflow,
  X,
} from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';
import { AlloyLogo } from '../common/AlloyLogo';

export function WebNavbar() {
  const webRoute = useIdeStore((s) => s.webRoute);
  const webTheme = useIdeStore((s) => s.webTheme);
  const user = useIdeStore((s) => s.user);
  const showDownloadModal = useIdeStore((s) => s.showDownloadModal);
  const navigateWeb = useIdeStore((s) => s.navigateWeb);
  const toggleWebTheme = useIdeStore((s) => s.toggleWebTheme);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);

  const [openMenu, setOpenMenu] = useState<'products' | 'usecases' | null>(null);
  const isDark = webTheme === 'dark';

  const headerCls = isDark
    ? 'border-[#2A2926] bg-[#141311]/90 text-[#F5F4F0]'
    : 'border-[#E6E4DD] bg-white/85 text-[#111214]';
  const menuPanelCls = isDark
    ? 'border-[#2A2926] bg-[#1A1917] text-[#F5F4F0] shadow-black/40'
    : 'border-[#E6E4DD] bg-white text-[#111214] shadow-black/8';
  const hoverItemCls = isDark ? 'hover:bg-[#242320]' : 'hover:bg-[#FAFAF7]';
  const navPillIdle = isDark
    ? 'text-[#B5B2AA] hover:bg-[#242320] hover:text-white'
    : 'text-[#52524E] hover:bg-[#F3F2EC] hover:text-[#111214]';
  const navPillActive = isDark ? 'bg-[#F5F4F0] text-[#111214]' : 'bg-[#111214] text-white';

  return (
    <>
      <header className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors ${headerCls}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-7">
            <button
              onClick={() => navigateWeb('home')}
              className="flex items-center gap-2.5 text-left"
            >
              <AlloyLogo size={32} />
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight">
                  Alloy
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                    isDark
                      ? 'border-[#FF542E]/40 bg-[#FF542E]/15 text-[#FF7A59]'
                      : 'border-[#FF542E]/25 bg-[#FFF4EE] text-[#FF542E]'
                  }`}
                >
                  Synapse
                </span>
              </div>
            </button>

            <nav className="hidden items-center gap-1 text-sm font-medium md:flex">
              {/* Products Dropdown */}
              <div className="relative">
                <button
                  onClick={() =>
                    setOpenMenu(openMenu === 'products' ? null : 'products')
                  }
                  className={`flex items-center gap-1 rounded-full px-3.5 py-1.5 transition ${navPillIdle}`}
                >
                  Ürünler <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {openMenu === 'products' && (
                  <div
                    onMouseLeave={() => setOpenMenu(null)}
                    className={`absolute left-0 top-11 z-50 w-76 rounded-2xl border p-2 shadow-xl ${menuPanelCls}`}
                  >
                    {[
                      {
                        icon: Cpu,
                        color: 'text-[#FF542E] bg-[#FF542E]/15',
                        title: 'Alloy IDE Desktop',
                        sub: 'Gerçek Electron masaüstü uygulaması (.exe)',
                        action: () => setUiFlags({ showDownloadModal: true }),
                      },
                      {
                        icon: Sparkles,
                        color: 'text-[#F59E0B] bg-[#F59E0B]/15',
                        title: 'Alloy Web Agents (/agents)',
                        sub: 'Bulut ajan konsolu & Automations',
                        action: () => navigateWeb('agents'),
                      },
                      {
                        icon: Layers,
                        color: 'text-[#10B981] bg-[#10B981]/15',
                        title: 'OpenVSX Eklentileri',
                        sub: 'Binlerce açık kaynaklı .vsix eklenti',
                        action: () => setUiFlags({ showDownloadModal: true }),
                      },
                      {
                        icon: Terminal,
                        color: isDark
                          ? 'text-[#F5F4F0] bg-white/10'
                          : 'text-[#111214] bg-[#F3F2EC]',
                        title: 'Alloy CLI & ACP',
                        sub: 'Terminal ajan koşucusu & protokol',
                        action: () => navigateWeb('enterprise'),
                      },
                      {
                        icon: Workflow,
                        color: 'text-[#E11D48] bg-[#E11D48]/15',
                        title: 'Synapse Model Studio',
                        sub: 'Astra 6.3, Fable 5.2, Gemini 4 ve DeepSeek V4 ile model tasarla',
                        action: () => navigateWeb('agents'),
                      },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.title}
                          onClick={() => {
                            item.action();
                            setOpenMenu(null);
                          }}
                          className={`flex w-full items-start gap-3 rounded-xl p-2.5 text-left transition ${hoverItemCls}`}
                        >
                          <div className={`mt-0.5 rounded-lg p-1.5 ${item.color}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold">{item.title}</div>
                            <div className={`text-[11px] ${isDark ? 'text-[#9C9990]' : 'text-[#52524E]'}`}>
                              {item.sub}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Use Cases Dropdown */}
              <div className="relative">
                <button
                  onClick={() =>
                    setOpenMenu(openMenu === 'usecases' ? null : 'usecases')
                  }
                  className={`flex items-center gap-1 rounded-full px-3.5 py-1.5 transition ${navPillIdle}`}
                >
                  Kullanım Alanları <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {openMenu === 'usecases' && (
                  <div
                    onMouseLeave={() => setOpenMenu(null)}
                    className={`absolute left-0 top-11 z-50 grid w-[440px] grid-cols-2 gap-4 rounded-2xl border p-4 text-xs shadow-xl ${menuPanelCls}`}
                  >
                    <div>
                      <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#8C8A82]">
                        Geliştiriciler İçin
                      </div>
                      <ul className={`space-y-2 ${isDark ? 'text-[#C2BFB8]' : 'text-[#52524E]'}`}>
                        <li
                          className="cursor-pointer font-medium hover:text-[#FF542E]"
                          onClick={() => {
                            navigateWeb('agents');
                            setOpenMenu(null);
                          }}
                        >
                          Frontend &amp; Full-Stack
                        </li>
                        <li
                          className="cursor-pointer font-medium hover:text-[#FF542E]"
                          onClick={() => {
                            navigateWeb('agents');
                            setOpenMenu(null);
                          }}
                        >
                          Legacy Kod Tabanı Göçü
                        </li>
                        <li
                          className="cursor-pointer font-medium hover:text-[#FF542E]"
                          onClick={() => {
                            navigateWeb('enterprise');
                            setOpenMenu(null);
                          }}
                        >
                          Otonom QA &amp; Test Doğrulama
                        </li>
                        <li
                          className="cursor-pointer font-medium hover:text-[#FF542E]"
                          onClick={() => {
                            navigateWeb('enterprise');
                            setOpenMenu(null);
                          }}
                        >
                          Incident Triage &amp; Root Cause
                        </li>
                      </ul>
                    </div>
                    <div>
                      <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#8C8A82]">
                        Takımlar &amp; Roller
                      </div>
                      <ul className={`space-y-2 ${isDark ? 'text-[#C2BFB8]' : 'text-[#52524E]'}`}>
                        <li
                          className="cursor-pointer font-medium hover:text-[#10B981]"
                          onClick={() => {
                            navigateWeb('enterprise');
                            setOpenMenu(null);
                          }}
                        >
                          Kurumsal Mimari &amp; CTO
                        </li>
                        <li
                          className="cursor-pointer font-medium hover:text-[#10B981]"
                          onClick={() => {
                            navigateWeb('agents');
                            setOpenMenu(null);
                          }}
                        >
                          Ürün Yönetimi &amp; Tasarım
                        </li>
                        <li
                          className="cursor-pointer font-medium hover:text-[#10B981]"
                          onClick={() => {
                            navigateWeb('agents');
                            setOpenMenu(null);
                          }}
                        >
                          Data &amp; SQL Mühendisliği
                        </li>
                        <li
                          className="cursor-pointer font-medium hover:text-[#10B981]"
                          onClick={() => {
                            navigateWeb('enterprise');
                            setOpenMenu(null);
                          }}
                        >
                          Güvenlik &amp; Uyumluluk
                        </li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => navigateWeb('pricing')}
                className={`rounded-full px-3.5 py-1.5 transition ${
                  webRoute === 'pricing' ? navPillActive : navPillIdle
                }`}
              >
                Fiyatlandırma
              </button>

              <button
                onClick={() => navigateWeb('enterprise')}
                className={`rounded-full px-3.5 py-1.5 transition ${
                  webRoute === 'enterprise' ? navPillActive : navPillIdle
                }`}
              >
                Enterprise
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleWebTheme}
              title={isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
              className={`tactile-btn flex h-9 w-9 items-center justify-center rounded-full border transition ${
                isDark
                  ? 'border-[#2E2D2A] bg-[#1F1E1B] text-[#F59E0B] hover:border-[#F59E0B]/50'
                  : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#111214] hover:border-[#111214]/30'
              }`}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {!user && (
              <button
                onClick={() => setUiFlags({ showAuthModal: true })}
                className={`tactile-btn hidden rounded-full border px-4 py-2 text-xs font-semibold sm:inline-flex ${
                  isDark
                    ? 'border-[#2E2D2A] bg-[#1A1917] text-[#F5F4F0] hover:border-white/25'
                    : 'border-[#E6E4DD] bg-white text-[#111214] hover:border-[#111214]/30'
                }`}
              >
                Giriş Yap
              </button>
            )}

            <button
              onClick={() => navigateWeb('agents')}
              className={`tactile-btn flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold ${
                isDark
                  ? 'border-[#2E2D2A] bg-[#1A1917] text-[#F5F4F0] hover:border-[#FF542E]/50'
                  : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#111214] hover:border-[#FF542E]/40'
              }`}
            >
              Open Web App
              <ArrowUpRight className="h-3.5 w-3.5 text-[#FF542E]" />
            </button>

            <button
              onClick={() => setUiFlags({ showDownloadModal: true })}
              className={`tactile-btn flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold shadow-md ${
                isDark
                  ? 'bg-[#FF542E] text-white shadow-[#FF542E]/20 hover:bg-[#FF6845]'
                  : 'bg-[#111214] text-white shadow-black/15 hover:bg-[#23252A]'
              }`}
            >
              <Download className={`h-3.5 w-3.5 ${isDark ? 'text-white' : 'text-[#FF542E]'}`} />
              Masaüstü İndir
            </button>
          </div>
        </div>
      </header>

      {/* Desktop Download / Launch Modal */}
      {showDownloadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div
            className={`relative w-full max-w-lg rounded-3xl border p-7 shadow-2xl ${
              isDark
                ? 'border-[#2A2926] bg-[#1A1917] text-[#F5F4F0]'
                : 'border-[#E6E4DD] bg-white text-[#111214]'
            }`}
          >
            <button
              onClick={() => setUiFlags({ showDownloadModal: false })}
              className={`absolute right-5 top-5 rounded-full p-1.5 ${
                isDark
                  ? 'text-[#9C9990] hover:bg-white/10 hover:text-white'
                  : 'text-[#52524E] hover:bg-[#F3F2EC] hover:text-[#111214]'
              }`}
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3.5">
              <AlloyLogo size={42} />
              <div>
                <h3 className="text-lg font-extrabold">
                  Alloy IDE Desktop (Windows / Mac / Linux)
                </h3>
                <p className={`text-xs ${isDark ? 'text-[#9C9990]' : 'text-[#52524E]'}`}>
                  Gerçek Electron Masaüstü Uygulaması · PowerShell · Git Worktrees · OpenVSX
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-xs">
              <div
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? 'border-[#2A2926] bg-[#121210]'
                    : 'border-[#E6E4DD] bg-[#FAFAF7]'
                }`}
              >
                <div className="font-bold text-[#FF542E]">
                  Geliştirici Modunda Masaüstü Penceresini Başlat:
                </div>
                <pre className="mt-2 rounded-xl bg-[#0D0C0B] p-3 font-mono text-[11px] text-emerald-300">
                  npm run dev:desktop
                </pre>
              </div>

              <div
                className={`rounded-2xl border p-4 ${
                  isDark
                    ? 'border-[#2A2926] bg-[#121210]'
                    : 'border-[#E6E4DD] bg-[#FAFAF7]'
                }`}
              >
                <div className="font-bold text-[#10B981]">
                  Kurulabilir Windows (.exe) Paketi Üret:
                </div>
                <pre className="mt-2 rounded-xl bg-[#0D0C0B] p-3 font-mono text-[11px] text-amber-300">
                  npm run dist:win
                </pre>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span
                  className={`flex items-center gap-1.5 text-[11px] ${
                    isDark ? 'text-[#9C9990]' : 'text-[#52524E]'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                  Tarayıcıda Masaüstü IDE düzenini test et
                </span>
                <button
                  onClick={() => {
                    setUiFlags({ showDownloadModal: false });
                    navigateWeb('ide');
                  }}
                  className={`tactile-btn rounded-full px-4 py-2 font-bold ${
                    isDark ? 'bg-[#FF542E] text-white' : 'bg-[#111214] text-white'
                  }`}
                >
                  IDE Önizlemesini Aç
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
