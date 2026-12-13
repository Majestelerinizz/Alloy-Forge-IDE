import React from 'react';
import {
  Blocks,
  Container,
  Cpu,
  Files,
  GitBranch,
  Globe,
  KeyRound,
  Search,
  Settings,
  Wrench,
} from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';

export function ActivityBar() {
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const desktopSidebarTab = useIdeStore((s) => s.desktopSidebarTab);
  const showExplorer = useIdeStore((s) => s.showExplorer);
  const showRestClient = useIdeStore((s) => s.showRestClient);
  const coreExtensions = useIdeStore((s) => s.coreExtensions);
  const gitFilesCount = useIdeStore((s) => s.gitStatus.files.length);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);

  const isDark = ideTheme === 'dark';

  const antigravityCount = useIdeStore((s) => s.antigravityExtensions.length);
  const items = [
    { id: 'explorer', label: 'Dosya Gezgini (Ctrl+Shift+E)', icon: Files },
    { id: 'search', label: 'Kod Ara & Değiştir (Ctrl+Shift+F)', icon: Search },
    {
      id: 'git',
      label: 'Kaynak Kontrolü & Worktrees (Ctrl+Shift+G)',
      icon: GitBranch,
      badge: gitFilesCount,
    },
    ...(coreExtensions['alloy.docker']
      ? [
          {
            id: 'docker' as const,
            label: 'Docker & Containers',
            icon: Container,
          },
        ]
      : []),
    ...(coreExtensions['alloy.python-tools'] ||
    coreExtensions['alloy.github-actions'] ||
    coreExtensions['alloy.polyglot-runners']
      ? [
          {
            id: 'toolchain' as const,
            label: 'Python · GitHub Actions · Laravel/Flutter Araçları',
            icon: Wrench,
          },
        ]
      : []),
    {
      id: 'extensions',
      label: 'Eklentiler OpenVSX & Antigravity Sync (Ctrl+Shift+X)',
      icon: Blocks,
      badge: antigravityCount > 0 ? antigravityCount : undefined,
    },
    { id: 'studio', label: 'Synapse Model Studio', icon: Cpu },
  ] as const;

  const handleClick = (id: (typeof items)[number]['id']) => {
    if (id === 'studio') {
      setUiFlags({ showAiPanel: true, aiTab: 'studio' });
      return;
    }
    if (showExplorer && desktopSidebarTab === id && !showRestClient) {
      setUiFlags({ showExplorer: false });
    } else {
      setUiFlags({
        showExplorer: true,
        desktopSidebarTab: id,
        showRestClient: false,
      });
    }
  };

  return (
    <nav
      className={`flex w-12 shrink-0 flex-col items-center justify-between border-r py-2 transition-colors ${
        isDark
          ? 'border-[#262522] bg-[#141311]'
          : 'border-[#E6E4DD] bg-[#F3F2EC]'
      }`}
    >
      <div className="flex flex-col items-center gap-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = showExplorer && desktopSidebarTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleClick(item.id)}
              title={item.label}
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition ${
                active
                  ? isDark
                    ? 'bg-[#FF542E]/15 text-[#FF542E]'
                    : 'bg-[#FF542E]/15 text-[#FF542E]'
                  : isDark
                    ? 'text-[#9C9990] hover:bg-white/5 hover:text-white'
                    : 'text-[#57544F] hover:bg-black/5 hover:text-black'
              }`}
            >
              {active && (
                <span className="absolute left-0 top-2 h-6 w-0.5 rounded-r bg-[#FF542E]" />
              )}
              <Icon className="h-5 w-5" />
              {'badge' in item && item.badge ? (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F59E0B] px-1 text-[9px] font-extrabold text-[#111110]">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-1.5">
        {coreExtensions['alloy.rest-client'] && (
          <button
            onClick={() => setUiFlags({ showRestClient: !showRestClient })}
            title="REST API İstemcisi (Yerleşik)"
            className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
              showRestClient
                ? 'bg-[#FF542E]/15 text-[#FF542E]'
                : isDark
                  ? 'text-[#9C9990] hover:bg-white/5 hover:text-white'
                  : 'text-[#57544F] hover:bg-black/5 hover:text-black'
            }`}
          >
            <Globe className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={() => setUiFlags({ showGatewayModal: true })}
          title="API Gateway & Maliyet Lab"
          className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
            isDark
              ? 'text-[#10B981] hover:bg-white/5'
              : 'text-[#059669] hover:bg-black/5'
          }`}
        >
          <KeyRound className="h-4 w-4" />
        </button>
        <button
          onClick={() => setUiFlags({ showUsageModal: true })}
          title="Kota & Plan Ayarları"
          className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
            isDark
              ? 'text-[#9C9990] hover:bg-white/5 hover:text-white'
              : 'text-[#57544F] hover:bg-black/5 hover:text-black'
          }`}
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
