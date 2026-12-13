import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthModal } from './components/auth/AuthModal';
import { UsageModal } from './components/common/UsageModal';
import { GatewayModal } from './components/studio/GatewayModal';
import { DesktopIde } from './pages/DesktopIde';
import { EnterprisePage } from './pages/web/EnterprisePage';
import { HomePage } from './pages/web/HomePage';
import { PricingPage } from './pages/web/PricingPage';
import { WebAgentsHub } from './pages/web/WebAgentsHub';
import { useIdeStore } from './store/useIdeStore';

export function App() {
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const webRoute = useIdeStore((s) => s.webRoute);
  const bootstrapping = useIdeStore((s) => s.bootstrapping);
  const toast = useIdeStore((s) => s.toast);
  const bootstrapSession = useIdeStore((s) => s.bootstrapSession);
  const navigateWeb = useIdeStore((s) => s.navigateWeb);

  useEffect(() => {
    void bootstrapSession();
  }, [bootstrapSession]);

  useEffect(() => {
    if (isDesktop) return;
    const onPop = () => {
      const p = window.location.pathname.toLowerCase();
      if (p.startsWith('/agents')) navigateWeb('agents');
      else if (p.startsWith('/pricing')) navigateWeb('pricing');
      else if (p.startsWith('/enterprise')) navigateWeb('enterprise');
      else if (p.startsWith('/ide')) navigateWeb('ide');
      else navigateWeb('home');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [isDesktop, navigateWeb]);

  if (bootstrapping) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#121210] text-[#E7E5DF]">
        <div className="flex items-center gap-2.5 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#FF542E]" />
          <span>Alloy Platform başlatılıyor...</span>
        </div>
      </div>
    );
  }

  let content: React.ReactNode;
  if (isDesktop || webRoute === 'ide') {
    content = <DesktopIde />;
  } else if (webRoute === 'agents') {
    content = <WebAgentsHub />;
  } else if (webRoute === 'pricing') {
    content = <PricingPage />;
  } else if (webRoute === 'enterprise') {
    content = <EnterprisePage />;
  } else {
    content = <HomePage />;
  }

  return (
    <>
      {content}
      <AuthModal />
      <UsageModal />
      <GatewayModal />

      {toast && (
        <div className="fixed bottom-5 right-5 z-[60] rounded-xl border border-sky-400/40 bg-[#0E1420] px-4 py-2.5 text-xs font-semibold text-sky-200 shadow-2xl">
          {toast}
        </div>
      )}
    </>
  );
}

export default App;
