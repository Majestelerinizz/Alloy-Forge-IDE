import React, { useState } from 'react';
import {
  ChevronDown,
  Download,
  Eye,
  FolderTree,
  KeyRound,
  LogOut,
  Plus,
  Search,
  Sparkles,
  TerminalSquare,
  Zap,
} from 'lucide-react';
import type { ProjectTemplate } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { AlloyLogo } from '../common/AlloyLogo';

export function TopBar() {
  const user = useIdeStore((s) => s.user);
  const projects = useIdeStore((s) => s.projects);
  const activeProjectId = useIdeStore((s) => s.activeProjectId);
  const providers = useIdeStore((s) => s.providers);
  const apiKeys = useIdeStore((s) => s.apiKeys);
  const showExplorer = useIdeStore((s) => s.showExplorer);
  const showPreview = useIdeStore((s) => s.showPreview);
  const showTerminal = useIdeStore((s) => s.showTerminal);
  const showAiPanel = useIdeStore((s) => s.showAiPanel);

  const setView = useIdeStore((s) => s.setView);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const selectProject = useIdeStore((s) => s.selectProject);
  const createProject = useIdeStore((s) => s.createProject);
  const exportProjectZip = useIdeStore((s) => s.exportProjectZip);
  const logout = useIdeStore((s) => s.logout);

  const [showProjMenu, setShowProjMenu] = useState(false);
  const [showNewProjModal, setShowNewProjModal] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjTemplate, setNewProjTemplate] = useState<ProjectTemplate>('saas-web');

  const activeProject = projects.find((p) => p.id === activeProjectId);
  const configuredCount =
    providers.filter((p) => p.configured || p.viaOpenRouter).length +
    Object.keys(apiKeys).filter((k) => Boolean(apiKeys[k as keyof typeof apiKeys])).length;

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim()) return;
    await createProject(newProjName.trim(), newProjTemplate);
    setNewProjName('');
    setShowNewProjModal(false);
    setShowProjMenu(false);
  };

  return (
    <>
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-800/90 bg-[#0B0E15] px-3 text-xs">
        {/* Left: Brand + Project Switcher */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setView('landing')}
            title="Ana Sayfaya Dön"
            className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-slate-800/70"
          >
            <AlloyLogo size={24} />
            <span className="hidden font-extrabold tracking-tight text-white sm:inline">
              Alloy
            </span>
          </button>

          <span className="text-slate-700">/</span>

          <div className="relative">
            <button
              onClick={() => setShowProjMenu((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 font-medium text-slate-200 hover:border-slate-700"
            >
              <span className="max-w-[150px] truncate">
                {activeProject?.name || 'Proje Seç'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {showProjMenu && (
              <div className="absolute left-0 top-10 z-50 w-64 rounded-xl border border-slate-700/80 bg-[#0F141F] p-1.5 shadow-2xl">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Bulut Projelerim
                </div>
                <div className="max-h-52 space-y-0.5 overflow-y-auto">
                  {projects.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        selectProject(p.id);
                        setShowProjMenu(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                        p.id === activeProjectId
                          ? 'bg-sky-500/15 text-sky-300'
                          : 'text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">{p.name}</span>
                      <span className="text-[10px] text-slate-500">{p.files.length} dosya</span>
                    </button>
                  ))}
                </div>
                <div className="my-1 border-t border-slate-800" />
                <button
                  onClick={() => {
                    setShowNewProjModal(true);
                    setShowProjMenu(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sky-300 hover:bg-sky-500/10"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Yeni Proje Oluştur
                </button>
              </div>
            )}
          </div>

          <button
            onClick={exportProjectZip}
            title="Projeyi ZIP İndir"
            className="hidden items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 text-slate-300 hover:border-slate-700 hover:text-white md:flex"
          >
            <Download className="h-3.5 w-3.5" />
            ZIP
          </button>
        </div>

        {/* Center: Command Palette trigger */}
        <button
          onClick={() => setUiFlags({ showCommandPalette: true })}
          className="hidden w-72 items-center justify-between rounded-lg border border-slate-800 bg-[#090B10] px-3 py-1.5 text-slate-400 transition hover:border-slate-700 hover:text-slate-200 lg:flex"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            Dosya veya komut ara...
          </span>
          <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
            Ctrl+K
          </kbd>
        </button>

        {/* Right: Panel toggles + Gateway + Credits */}
        <div className="flex items-center gap-1.5">
          <div className="hidden items-center gap-1 rounded-lg border border-slate-800 bg-slate-900/60 p-0.5 sm:flex">
            <button
              onClick={() => setUiFlags({ showExplorer: !showExplorer })}
              title="Dosya Gezgini"
              className={`rounded-md p-1.5 ${
                showExplorer ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FolderTree className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setUiFlags({ showPreview: !showPreview })}
              title="Canlı Önizleme"
              className={`rounded-md p-1.5 ${
                showPreview ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setUiFlags({ showTerminal: !showTerminal })}
              title="Konsol & Terminal"
              className={`rounded-md p-1.5 ${
                showTerminal ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              <TerminalSquare className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setUiFlags({ showAiPanel: !showAiPanel })}
              title="Synapse AI Komuta Merkezi"
              className={`rounded-md p-1.5 ${
                showAiPanel ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            onClick={() => setUiFlags({ showGatewayModal: true })}
            className="flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 font-medium text-indigo-200 hover:bg-indigo-500/20"
          >
            <KeyRound className="h-3.5 w-3.5 text-indigo-300" />
            <span className="hidden md:inline">API Gateway</span>
            <span className="rounded bg-indigo-500/25 px-1.5 py-0.5 text-[10px] text-indigo-200">
              {configuredCount > 0 ? `${configuredCount} Aktif` : 'Sandbox'}
            </span>
          </button>

          {user && (
            <div className="flex items-center gap-1.5 rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 py-1.5 font-semibold text-sky-200">
              <Zap className="h-3.5 w-3.5 text-sky-400" />
              <span>{user.credits.toLocaleString('tr-TR')}</span>
              <span className="hidden text-[10px] text-sky-300/80 sm:inline">Kredi</span>
            </div>
          )}

          <button
            onClick={logout}
            title="Çıkış Yap"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* New Project Modal */}
      {showNewProjModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0E121B] p-6 shadow-2xl"
          >
            <h3 className="text-base font-bold text-white">Yeni Bulut Projesi Oluştur</h3>
            <p className="mt-1 text-xs text-slate-400">
              Anında canlı önizleme ve Synapse AI desteğiyle başlar.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Proje Adı</label>
                <input
                  type="text"
                  required
                  value={newProjName}
                  onChange={(e) => setNewProjName(e.target.value)}
                  placeholder="Örn: AI Müşteri Paneli"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">Şablon</label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { id: 'saas-web', label: 'SaaS Web App', sub: 'HTML + CSS + JS' },
                    { id: 'react-playground', label: 'React Playground', sub: 'React 18 + JSX' },
                    { id: 'api-starter', label: 'Cloud API Starter', sub: 'TypeScript API' },
                    { id: 'blank', label: 'Boş Proje', sub: 'Sıfırdan başla' },
                  ].map((tpl) => (
                    <button
                      type="button"
                      key={tpl.id}
                      onClick={() => setNewProjTemplate(tpl.id as ProjectTemplate)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        newProjTemplate === tpl.id
                          ? 'border-sky-400 bg-sky-500/15 text-white'
                          : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-semibold">{tpl.label}</div>
                      <div className="text-[10px] text-slate-400">{tpl.sub}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewProjModal(false)}
                className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs text-slate-300 hover:text-white"
              >
                İptal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-sky-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-300"
              >
                Oluştur
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
