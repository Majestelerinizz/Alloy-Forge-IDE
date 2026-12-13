import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Blocks,
  BookOpen,
  Check,
  Code2,
  Container,
  Cpu,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  GitMerge,
  Globe,
  Layers,
  ListTodo,
  Loader2,
  PackagePlus,
  Palette,
  Play,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Table2,
  Trash2,
  Upload,
  User,
  Wand2,
  Wrench,
  X,
} from 'lucide-react';
import type { CoreExtensionId } from '../../../shared/types';
import { useIdeStore } from '../../store/useIdeStore';
import { MarkdownRenderer } from '../common/MarkdownRenderer';

interface CuratedPack {
  id: string;
  name: string;
  tagline: string;
  accent: string;
  items: Array<{ namespace: string; name: string; label: string; desc: string }>;
}

const CORE_EXTENSIONS_META: Array<{
  id: CoreExtensionId;
  name: string;
  desc: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'alloy.formatter',
    name: 'Alloy Code Formatter',
    desc: 'JSON, TypeScript, JS, HTML ve CSS dosyalarını tek tıkla biçimlendirir.',
    badge: 'Editör Toolbar',
    icon: Wand2,
  },
  {
    id: 'alloy.diagnostics',
    name: 'Live Diagnostics & Problems',
    desc: 'Anlık TypeScript/JS sözdizimi hatalarını alt Problems sekmesinde listeler.',
    badge: 'Status Bar + Panel',
    icon: AlertTriangle,
  },
  {
    id: 'alloy.markdown-preview',
    name: 'Markdown Live Preview',
    desc: '.md dosyaları için yan yana canlı doküman önizleme penceresi açar.',
    badge: 'Split Preview',
    icon: BookOpen,
  },
  {
    id: 'alloy.rest-client',
    name: 'Alloy REST API İstemcisi',
    desc: 'GET/POST/PUT/DELETE HTTP endpointlerini IDE içinden anlık test eder.',
    badge: 'Yerleşik İstemci',
    icon: Globe,
  },
  {
    id: 'alloy.git-blame',
    name: 'Git Blame Lens',
    desc: 'Açık dosyanın son commit yazarını ve zamanını Breadcrumbs çubuğunda gösterir.',
    badge: 'Git Entegre',
    icon: User,
  },
  {
    id: 'alloy.snippets-pack',
    name: 'TS / React / Python / Go / Flutter Snippets',
    desc: 'rafce, rfc, usestate, pymain, fastapi, stless, phproute, bladefor, gomain, ghnode tamamlamaları.',
    badge: '16 Snippet',
    icon: Code2,
  },
  {
    id: 'alloy.docker',
    name: 'Docker & Containers Live Panel',
    desc: 'Gerçek docker ps / images, Start/Stop/Logs ve Dockerfile / Compose Build yönetimi.',
    badge: 'Sol Panel (Docker)',
    icon: Container,
  },
  {
    id: 'alloy.jupyter',
    name: 'Jupyter Notebook Studio (.ipynb)',
    desc: 'Etkileşimli Python/Markdown hücreleri, Cell Tags, Slideshow ve gerçek yerel kernel çalıştırma.',
    badge: '.ipynb Editör',
    icon: Cpu,
  },
  {
    id: 'alloy.pdf-viewer',
    name: 'Alloy PDF Viewer',
    desc: '.pdf belgelerini IDE sekmesi içinde yerel olarak görüntüler ve indirir.',
    badge: '.pdf Görüntüleyici',
    icon: FileText,
  },
  {
    id: 'alloy.rainbow-csv',
    name: 'Rainbow CSV & Tablo Editörü',
    desc: '.csv / .tsv dosyalarını renkli sütunlarla filtreler, sıralar ve hücreden düzenler.',
    badge: '.csv / .tsv Tablo',
    icon: Table2,
  },
  {
    id: 'alloy.html-suite',
    name: 'HTML↔MD, Validate & Blade Formatter',
    desc: 'Canlı HTML hata denetimi, HTML↔Markdown dönüşümü, Untangled/Blade biçimlendirme.',
    badge: 'Editör Toolbar + LSP',
    icon: FileSpreadsheet,
  },
  {
    id: 'alloy.python-tools',
    name: 'Python Envs & Pyrefly/Ruff LSP',
    desc: '.venv / sistem Python yorumlayıcısı seçimi ve dosya çalıştırma / statik analiz.',
    badge: 'Araçlar Paneli',
    icon: Wrench,
  },
  {
    id: 'alloy.github-actions',
    name: 'GitHub Actions Workflow Lens',
    desc: '.github/workflows/*.yml dosyalarını tetikleyici ve job özetiyle tarar.',
    badge: 'CI/CD Panel',
    icon: GitMerge,
  },
  {
    id: 'alloy.polyglot-runners',
    name: 'PHP/Laravel, Dart/Flutter, Go, Clangd, Ruby, Gradle',
    desc: 'Projedeki dil manifestlerini algılar, tek tıkla build/test/analyze çalıştırır.',
    badge: 'Çoklu Dil Runner',
    icon: Layers,
  },
  {
    id: 'alloy.error-lens',
    name: 'Error Lens Inline Diagnostics',
    desc: 'Hata ve uyarıları kod satırının hemen sağında kırmızı/amber rozetle anlık vurgular.',
    badge: 'Editör Satır İçi',
    icon: AlertTriangle,
  },
  {
    id: 'alloy.todo-tree',
    name: 'TODO / FIXME Tree Scanner',
    desc: 'Projedeki tüm TODO ve FIXME yorumlarını Explorer alt panelinde tek tıkla listeler.',
    badge: 'Explorer TODO Tree',
    icon: ListTodo,
  },
];

function useLaunchNativeEngine() {
  const extensionRuntime = useIdeStore((s) => s.extensionRuntime);
  const openTabs = useIdeStore((s) => s.openTabs);
  const openFile = useIdeStore((s) => s.openFile);
  const createFile = useIdeStore((s) => s.createFile);
  const openExternalFileDialog = useIdeStore((s) => s.openExternalFileDialog);
  const setActiveMonacoTheme = useIdeStore((s) => s.setActiveMonacoTheme);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const setModelSelection = useIdeStore((s) => s.setModelSelection);
  const runWorkspaceLspCheck = useIdeStore((s) => s.runWorkspaceLspCheck);
  const showToast = useIdeStore((s) => s.showToast);

  return async (
    engineId?: CoreExtensionId | 'alloy.autonomous-agent',
    extId?: string
  ) => {
    const matchedTheme = extId
      ? extensionRuntime.themes.find(
          (t) => t.extensionId.toLowerCase() === extId.toLowerCase()
        )
      : undefined;
    if (matchedTheme) {
      setActiveMonacoTheme(matchedTheme.id);
      return;
    }

    switch (engineId) {
      case 'alloy.docker':
        setUiFlags({ showExplorer: true, desktopSidebarTab: 'docker', showRestClient: false });
        return;
      case 'alloy.python-tools':
      case 'alloy.github-actions':
      case 'alloy.polyglot-runners':
        setUiFlags({ showExplorer: true, desktopSidebarTab: 'toolchain', showRestClient: false });
        return;
      case 'alloy.autonomous-agent':
        setModelSelection('anthropic', 'claude-fable-5-2', null);
        setUiFlags({ showAiPanel: true, aiTab: 'chat', autonomousMode: true });
        showToast('Claude Otonom AI Agent paneli açıldı.');
        return;
      case 'alloy.rest-client':
        setUiFlags({ showRestClient: true });
        return;
      case 'alloy.diagnostics':
      case 'alloy.error-lens':
        setUiFlags({ showTerminal: true, bottomTab: 'problems' });
        void runWorkspaceLspCheck();
        return;
      case 'alloy.git-blame':
        setUiFlags({ showExplorer: true, desktopSidebarTab: 'git', showRestClient: false });
        return;
      case 'alloy.todo-tree':
        setUiFlags({ showExplorer: true, desktopSidebarTab: 'explorer', showRestClient: false });
        showToast('Sol Explorer altındaki TODO Tree bölümünü açabilirsiniz.');
        return;
      case 'alloy.pdf-viewer':
        await openExternalFileDialog();
        return;
      case 'alloy.jupyter': {
        const existingNb = openTabs.find((p) => p.toLowerCase().endsWith('.ipynb'));
        if (existingNb) {
          await openFile(existingNb);
          return;
        }
        const sampleNb = JSON.stringify(
          {
            cells: [
              {
                cell_type: 'markdown',
                metadata: {},
                source: ['# Alloy Jupyter Studio\n', 'Python hücrelerini doğrudan çalıştırabilirsiniz.\n'],
              },
              {
                cell_type: 'code',
                metadata: { tags: ['demo'] },
                execution_count: null,
                outputs: [],
                source: ['print("Alloy Jupyter Kernel aktif!", 21 * 2)\n'],
              },
            ],
            nbformat: 4,
            nbformat_minor: 5,
          },
          null,
          2
        );
        await createFile('alloy-demo.ipynb', sampleNb + '\n');
        return;
      }
      case 'alloy.rainbow-csv': {
        const existingCsv = openTabs.find(
          (p) => p.toLowerCase().endsWith('.csv') || p.toLowerCase().endsWith('.tsv')
        );
        if (existingCsv) {
          await openFile(existingCsv);
          return;
        }
        await createFile(
          'alloy-sample.csv',
          'Model,Saglayici,Fiyat_1M,Durum\nGPT 6.3 Astra,OpenAI,3.00,Aktif\nClaude Fable 5.2,Anthropic,5.00,Aktif\nGemini 4 Neon,Google,0.20,Aktif\n'
        );
        return;
      }
      case 'alloy.html-suite': {
        const existingHtml = openTabs.find(
          (p) => p.toLowerCase().endsWith('.html') || p.toLowerCase().endsWith('.htm')
        );
        if (existingHtml) {
          await openFile(existingHtml);
          return;
        }
        await createFile(
          'alloy-demo.html',
          '<!DOCTYPE html>\n<html lang="tr">\n<head>\n  <meta charset="UTF-8" />\n  <title>Alloy HTML Suite</title>\n</head>\n<body>\n  <h1>Alloy HTML & Markdown Suite</h1>\n  <p>Toolbar üzerinden HTML→MD dönüşümünü test edebilirsin.</p>\n</body>\n</html>\n'
        );
        return;
      }
      case 'alloy.markdown-preview':
      case 'alloy.formatter':
      case 'alloy.snippets-pack':
        showToast('Bu motor açık kod editörü içinde anlık aktiftir.');
        return;
      default:
        showToast('Eklenti metadata olarak yüklü; tam Node Extension Host Faz 2 kapsamındadır.');
    }
  };
}

const CURATED_PACKS: CuratedPack[] = [
  {
    id: 'web-ts',
    name: 'Full-Stack Web & TypeScript',
    tagline: 'ESLint, Prettier, Tailwind CSS ve otomatik HTML etiket yönetimi.',
    accent: '#FF542E',
    items: [
      {
        namespace: 'dbaeumer',
        name: 'vscode-eslint',
        label: 'ESLint',
        desc: 'TypeScript/JavaScript statik analiz ve anlık hata yakalama',
      },
      {
        namespace: 'esbenp',
        name: 'prettier-vscode',
        label: 'Prettier',
        desc: 'Tek tıkla ve kaydetmede otomatik kod biçimlendirme',
      },
      {
        namespace: 'bradlc',
        name: 'vscode-tailwindcss',
        label: 'Tailwind CSS IntelliSense',
        desc: 'Sınıf adı otomatik tamamlama ve renk önizleme',
      },
      {
        namespace: 'formulahendry',
        name: 'auto-rename-tag',
        label: 'Auto Rename Tag',
        desc: 'JSX / HTML açılış-kapanış etiketlerini eşzamanlı düzenler',
      },
    ],
  },
  {
    id: 'themes-live',
    name: 'Popüler Renk Temaları (Anında Aktif!)',
    tagline: 'Kurduğun anda editöre doğrudan uygulanan gerçek Monaco renk temaları.',
    accent: '#F59E0B',
    items: [
      {
        namespace: 'dracula-theme',
        name: 'theme-dracula',
        label: 'Dracula Official',
        desc: 'Yüksek kontrastlı klasik koyu tema',
      },
      {
        namespace: 'zhuangtongfa',
        name: 'material-theme',
        label: 'One Dark Pro',
        desc: 'VS Code tarihinin en popüler koyu renk teması',
      },
      {
        namespace: 'enkia',
        name: 'tokyo-night',
        label: 'Tokyo Night',
        desc: 'Gece odaklı dengeli kod sözdizimi paleti',
      },
      {
        namespace: 'catppuccin',
        name: 'catppuccin-vsc',
        label: 'Catppuccin Theme',
        desc: 'Mocha, Macchiato, Frappé ve Latte tema seti',
      },
      {
        namespace: 'github',
        name: 'github-vscode-theme',
        label: 'GitHub Theme',
        desc: 'Resmi GitHub Dark / Light editör temaları',
      },
    ],
  },
  {
    id: 'snippets-live',
    name: 'Kod Snippet Paketleri (Anında Aktif!)',
    tagline: 'Kurulduğunda Monaco otomatik tamamlama listesinde canlı çalışır.',
    accent: '#10B981',
    items: [
      {
        namespace: 'dsznajder',
        name: 'es7-react-js-snippets',
        label: 'ES7+ React/Redux Snippets',
        desc: 'Yüzlerce React, TypeScript ve Redux kısayolu',
      },
      {
        namespace: 'xabikos',
        name: 'javascriptsnippets',
        label: 'JavaScript (ES6) Snippets',
        desc: 'Modern ES6 modül, promise ve döngü kısayolları',
      },
      {
        namespace: 'kevinrose',
        name: 'vsc-python-indent',
        label: 'Python Indent & Snippets',
        desc: 'Doğru Python girintileme ve yardımcı yapılar',
      },
    ],
  },
  {
    id: 'python-ai',
    name: 'Python & AI Engineering',
    tagline: 'Python dil desteği, ultra hızlı Ruff linter ve Jupyter Notebook.',
    accent: '#CA8A04',
    items: [
      {
        namespace: 'ms-python',
        name: 'python',
        label: 'Python',
        desc: 'IntelliSense, sanal ortam seçimi ve debug desteği',
      },
      {
        namespace: 'charliermarsh',
        name: 'ruff',
        label: 'Ruff',
        desc: 'Rust tabanlı ultra hızlı Python linter ve formatter',
      },
      {
        namespace: 'ms-toolsai',
        name: 'jupyter',
        label: 'Jupyter Notebooks',
        desc: '.ipynb defter düzenleme ve veri bilimi iş akışları',
      },
    ],
  },
  {
    id: 'docker-cloud',
    name: 'Docker, Cloud & DevOps',
    tagline: 'Konteyner yönetimi, YAML doğrulama, Kubernetes ve Terraform.',
    accent: '#0D9488',
    items: [
      {
        namespace: 'ms-azuretools',
        name: 'vscode-docker',
        label: 'Docker',
        desc: 'Dockerfile, Compose ve container yönetimi',
      },
      {
        namespace: 'redhat',
        name: 'vscode-yaml',
        label: 'YAML Language Support',
        desc: 'Kubernetes & CI/CD şema doğrulama',
      },
      {
        namespace: 'hashicorp',
        name: 'terraform',
        label: 'HashiCorp Terraform',
        desc: 'HCL sözdizimi ve bulut altyapı şablonları',
      },
      {
        namespace: 'ms-kubernetes-tools',
        name: 'vscode-kubernetes-tools',
        label: 'Kubernetes',
        desc: 'Cluster ve Helm manifest araçları',
      },
    ],
  },
  {
    id: 'systems-lang',
    name: 'Rust, Go & C/C++ Sistemler',
    tagline: 'Yüksek performanslı sistem programlama dil paketleri.',
    accent: '#DC2626',
    items: [
      {
        namespace: 'rust-lang',
        name: 'rust-analyzer',
        label: 'rust-analyzer',
        desc: 'Rust için resmi dil sunucusu ve makrolar',
      },
      {
        namespace: 'golang',
        name: 'go',
        label: 'Go',
        desc: 'Resmi Go dil desteği ve test araçları',
      },
      {
        namespace: 'llvm-vs-code-extensions',
        name: 'vscode-clangd',
        label: 'clangd (C/C++)',
        desc: 'Hızlı C/C++ kod tamamlama ve analiz',
      },
    ],
  },
  {
    id: 'db-graphql',
    name: 'Veritabanı, GraphQL & Prisma',
    tagline: 'ORM şemaları, SQL istemcisi ve GraphQL sözdizimi desteği.',
    accent: '#059669',
    items: [
      {
        namespace: 'prisma',
        name: 'prisma',
        label: 'Prisma ORM',
        desc: '.prisma şema sözdizimi ve biçimlendirme',
      },
      {
        namespace: 'mtxr',
        name: 'sqltools',
        label: 'SQLTools',
        desc: 'Postgres, MySQL ve SQLite veritabanı yöneticisi',
      },
      {
        namespace: 'graphql',
        name: 'vscode-graphql-syntax',
        label: 'GraphQL Syntax',
        desc: '.graphql şema ve sorgu renklendirmesi',
      },
    ],
  },
  {
    id: 'git-prod',
    name: 'Git, İkonlar & Verimlilik',
    tagline: 'Gelişmiş Git geçmişi, dosya ikon paketi ve satır içi hata gösterimi.',
    accent: '#E11D48',
    items: [
      {
        namespace: 'eamodio',
        name: 'gitlens',
        label: 'GitLens',
        desc: 'Satır içi commit geçmişi, blame ve gelişmiş Git karşılaştırma',
      },
      {
        namespace: 'pkief',
        name: 'material-icon-theme',
        label: 'Material Icon Theme',
        desc: 'Dosya ve klasörler için modern geliştirici ikon seti',
      },
      {
        namespace: 'usernamehw',
        name: 'errorlens',
        label: 'Error Lens',
        desc: 'Hata ve uyarıları kod satırının hemen yanında vurgular',
      },
      {
        namespace: 'gruntfuggly',
        name: 'todo-tree',
        label: 'TODO Tree',
        desc: 'Projede TODO ve FIXME yorumlarını ağaç halinde toplar',
      },
    ],
  },
];

const CATEGORIES = [
  { id: 'popular', label: 'Popüler', query: '', category: '' },
  { id: 'ai', label: 'AI & Agents', query: 'ai assistant copilot', category: 'Machine Learning' },
  { id: 'langs', label: 'Diller', query: 'typescript python rust', category: 'Programming Languages' },
  { id: 'themes', label: 'Temalar', query: 'theme icons', category: 'Themes' },
  { id: 'docker', label: 'Docker & Cloud', query: 'docker kubernetes', category: 'Other' },
  { id: 'format', label: 'Lint & Format', query: 'eslint prettier formatter', category: 'Formatters' },
  { id: 'git', label: 'Git', query: 'git', category: 'SCM Providers' },
];

function formatDownloads(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${Math.round(count / 1_000)}K`;
  return String(count || 0);
}

function ExtensionIcon({
  url,
  name,
  size = 36,
}: {
  url?: string;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  if (url && !failed) {
    return (
      <img
        src={url}
        alt={name}
        onError={() => setFailed(true)}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-lg object-contain"
      />
    );
  }
  return (
    <div
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-lg bg-[#FF542E]/15 text-[#FF542E]"
    >
      <Blocks className="h-1/2 w-1/2" />
    </div>
  );
}

export function ExtensionsPanel() {
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const openVsxResults = useIdeStore((s) => s.openVsxResults);
  const installedExtensions = useIdeStore((s) => s.installedExtensions);
  const activeExtensionDetail = useIdeStore((s) => s.activeExtensionDetail);
  const extensionRuntime = useIdeStore((s) => s.extensionRuntime);
  const coreExtensions = useIdeStore((s) => s.coreExtensions);
  const antigravityExtensions = useIdeStore((s) => s.antigravityExtensions);

  const searchExtensions = useIdeStore((s) => s.searchExtensions);
  const selectExtensionDetail = useIdeStore((s) => s.selectExtensionDetail);
  const installExtension = useIdeStore((s) => s.installExtension);
  const uninstallExtension = useIdeStore((s) => s.uninstallExtension);
  const toggleExtensionEnabled = useIdeStore((s) => s.toggleExtensionEnabled);
  const installVsixFromDialog = useIdeStore((s) => s.installVsixFromDialog);
  const toggleCoreExtension = useIdeStore((s) => s.toggleCoreExtension);
  const setActiveMonacoTheme = useIdeStore((s) => s.setActiveMonacoTheme);
  const scanAntigravity = useIdeStore((s) => s.scanAntigravity);
  const syncAntigravityAll = useIdeStore((s) => s.syncAntigravityAll);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const launchNativeEngine = useLaunchNativeEngine();

  const [subTab, setSubTab] = useState<
    'explore' | 'antigravity' | 'installed' | 'packs' | 'builtin'
  >('antigravity');
  const [activeCat, setActiveCat] = useState('popular');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [syncingAg, setSyncingAg] = useState(false);
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [installingPackId, setInstallingPackId] = useState<string | null>(null);

  const isDark = ideTheme === 'dark';

  const runSearch = async (q: string, cat?: string) => {
    setLoading(true);
    try {
      await searchExtensions(q, cat, 'downloadCount');
    } catch {
      // Handled silently if offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (openVsxResults.length === 0) {
      void runSearch('eslint prettier docker python', '');
    }
  }, []);

  const handleCategoryClick = (cat: (typeof CATEGORIES)[number]) => {
    setActiveCat(cat.id);
    setSubTab('explore');
    setQuery(cat.query);
    void runSearch(cat.query || 'developer', cat.category);
  };

  const handleInstallOne = async (
    e: React.MouseEvent,
    ns: string,
    name: string
  ) => {
    e.stopPropagation();
    const id = `${ns}.${name}`;
    setInstallingId(id);
    try {
      await installExtension(ns, name);
    } finally {
      setInstallingId(null);
    }
  };

  const handleInstallPack = async (pack: CuratedPack) => {
    setInstallingPackId(pack.id);
    try {
      for (const item of pack.items) {
        const already = installedExtensions.some(
          (ex) => ex.id === `${item.namespace}.${item.name}`
        );
        if (!already) {
          await installExtension(item.namespace, item.name);
        }
      }
    } finally {
      setInstallingPackId(null);
    }
  };

  const shellCls = isDark
    ? 'border-[#262522] bg-[#141311] text-[#E7E5DF]'
    : 'border-[#E6E4DD] bg-[#F7F6F1] text-[#141413]';
  const mutedCls = isDark ? 'text-[#9C9990]' : 'text-[#57544F]';
  const inputCls = isDark
    ? 'border-[#2E2D2A] bg-[#111110] text-white focus:border-[#FF542E]'
    : 'border-[#D9D7CE] bg-white text-[#141413] focus:border-[#FF542E]';
  const cardCls = isDark
    ? 'border-[#262522] bg-[#1A1917] hover:border-[#FF542E]/45'
    : 'border-[#E6E4DD] bg-white hover:border-[#FF542E]/45';

  const installedIdSet = new Set(installedExtensions.map((e) => e.id));

  const renderRuntimeBadge = (extId: string, nativeLabel?: string, nativeId?: CoreExtensionId | 'alloy.autonomous-agent') => {
    const cap = extensionRuntime.capabilitiesByExtId[extId];
    const firstTheme = extensionRuntime.themes.find(
      (t) => t.extensionId === extId
    );
    if (firstTheme) {
      return (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded bg-[#10B981]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#10B981]">
            ✓ Canlı Tema
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setActiveMonacoTheme(firstTheme.id);
            }}
            className="flex items-center gap-1 rounded bg-[#F59E0B]/20 px-1.5 py-0.5 text-[9px] font-bold text-[#F59E0B] hover:bg-[#F59E0B]/30"
          >
            <Palette className="h-2.5 w-2.5" />
            Temayı Uygula
          </button>
        </div>
      );
    }
    if (nativeId) {
      return (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded bg-[#10B981]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#10B981]">
            ✓ Canlı: {nativeLabel || nativeId}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              void launchNativeEngine(nativeId, extId);
            }}
            className="flex items-center gap-0.5 rounded bg-[#FF542E] px-1.5 py-0.5 text-[9px] font-bold text-white hover:bg-[#FF6845]"
          >
            <Play className="h-2.5 w-2.5 fill-current" />
            Aç / Kullan
          </button>
        </div>
      );
    }
    if (!cap) return null;
    if (cap.hasSnippets > 0) {
      return (
        <span className="mt-1.5 inline-block rounded bg-[#10B981]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#10B981]">
          ✓ Aktif: {cap.hasSnippets} Snippet
        </span>
      );
    }
    if (cap.hasLanguages > 0) {
      return (
        <span className="mt-1.5 inline-block rounded bg-[#10B981]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#10B981]">
          ✓ Dil Eşleştirme Aktif
        </span>
      );
    }
    return (
      <span
        title="Deklaratif tema/snippet/dil eklentileri doğrudan çalışır; tam Node vscode.* API uzantı hostu sonraki fazda devreye alınacaktır."
        className="mt-1.5 inline-block rounded bg-[#F59E0B]/15 px-1.5 py-0.5 text-[9px] font-semibold text-[#F59E0B]"
      >
        .vsix Kurulu (Deklaratif · Özel JS Host Faz 2)
      </span>
    );
  };

  return (
    <div className={`flex h-full w-72 shrink-0 flex-col border-r text-xs transition-colors ${shellCls}`}>
      {/* Header */}
      <div
        className={`flex items-center justify-between border-b px-3 py-2 ${
          isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'
        }`}
      >
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
          <Blocks className="h-3.5 w-3.5 text-[#FF542E]" />
          Eklentiler · OpenVSX
        </span>

        <div className="flex items-center gap-1">
          {isDesktop && (
            <button
              onClick={() => void installVsixFromDialog()}
              title=".vsix Dosyasından Manuel Kur"
              className={`flex items-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-semibold ${
                isDark ? 'hover:bg-white/10 text-[#F59E0B]' : 'hover:bg-black/5 text-[#D97706]'
              }`}
            >
              <Upload className="h-3 w-3" />
              .vsix
            </button>
          )}
          <button
            onClick={() => void runSearch(query || 'docker eslint python')}
            title="Mağazayı Yenile"
            className={`rounded p-1 ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSubTab('explore');
          void runSearch(query || 'developer');
        }}
        className={`border-b p-2 ${isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'}`}
      >
        <div className="relative">
          <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 opacity-50" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Docker, Python, Dracula, ESLint..."
            className={`w-full rounded-lg border py-1.5 pl-8 pr-7 text-xs outline-none ${inputCls}`}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                void runSearch('eslint prettier docker python');
              }}
              className="absolute right-2 top-2 opacity-50 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* 5 Mode Switcher */}
        <div className="mt-2 grid grid-cols-5 gap-1 text-[9.5px] font-bold">
          <button
            type="button"
            onClick={() => {
              setSubTab('antigravity');
              void scanAntigravity();
            }}
            className={`rounded-md py-1 transition ${
              subTab === 'antigravity'
                ? 'bg-[#FF542E] text-white'
                : isDark
                  ? 'bg-[#1A1917] text-[#9C9990] hover:text-white'
                  : 'bg-[#EAE8E1] text-[#57544F] hover:text-black'
            }`}
          >
            PC ({antigravityExtensions.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('builtin')}
            className={`rounded-md py-1 transition ${
              subTab === 'builtin'
                ? 'bg-[#10B981] text-[#111110]'
                : isDark
                  ? 'bg-[#1A1917] text-[#9C9990] hover:text-white'
                  : 'bg-[#EAE8E1] text-[#57544F] hover:text-black'
            }`}
          >
            Motor (16)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('explore')}
            className={`rounded-md py-1 transition ${
              subTab === 'explore'
                ? 'bg-[#FF542E] text-white'
                : isDark
                  ? 'bg-[#1A1917] text-[#9C9990] hover:text-white'
                  : 'bg-[#EAE8E1] text-[#57544F] hover:text-black'
            }`}
          >
            Keşfet
          </button>
          <button
            type="button"
            onClick={() => setSubTab('packs')}
            className={`rounded-md py-1 transition ${
              subTab === 'packs'
                ? 'bg-[#F59E0B] text-[#111110]'
                : isDark
                  ? 'bg-[#1A1917] text-[#9C9990] hover:text-white'
                  : 'bg-[#EAE8E1] text-[#57544F] hover:text-black'
            }`}
          >
            Paket
          </button>
          <button
            type="button"
            onClick={() => setSubTab('installed')}
            className={`rounded-md py-1 transition ${
              subTab === 'installed'
                ? 'bg-[#FF7857] text-white'
                : isDark
                  ? 'bg-[#1A1917] text-[#9C9990] hover:text-white'
                  : 'bg-[#EAE8E1] text-[#57544F] hover:text-black'
            }`}
          >
            Kurulu ({installedExtensions.length})
          </button>
        </div>
      </form>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-2">
        {subTab === 'antigravity' && (
          <div className="space-y-2.5">
            <div className={`rounded-xl border p-3 ${cardCls}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 font-extrabold text-[#FF542E]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Antigravity PC Profili ({antigravityExtensions.length})
                </span>
                <button
                  onClick={() => void scanAntigravity()}
                  className="text-[10px] font-semibold opacity-75 hover:opacity-100"
                >
                  Yenile
                </button>
              </div>
              <p className={`mt-1 text-[10px] leading-relaxed ${mutedCls}`}>
                PC&apos;ndeki `~/.antigravity-ide/extensions` eklentilerini tarar, tema/snippet/dil dosyalarını Alloy&apos;a kopyalar ve yerleşik motorlara bağlar.
              </p>
              <button
                disabled={syncingAg || !isDesktop || antigravityExtensions.length === 0}
                onClick={() => {
                  setSyncingAg(true);
                  void syncAntigravityAll().finally(() => setSyncingAg(false));
                }}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#FF542E] py-1.5 text-[11px] font-bold text-white hover:bg-[#FF6845] disabled:opacity-50"
              >
                {syncingAg ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                {syncingAg
                  ? 'Aktarılıyor...'
                  : `Tümünü (${antigravityExtensions.length}) Alloy'a Aktar`}
              </button>
              {!isDesktop && (
                <div className="mt-1.5 text-[10px] text-[#F59E0B]">
                  Otomatik aktarım Electron Masaüstü IDE modunda çalışır.
                </div>
              )}
            </div>

            {antigravityExtensions
              .filter((item) => {
                if (!query.trim()) return true;
                const q = query.trim().toLowerCase();
                return (
                  item.displayName.toLowerCase().includes(q) ||
                  item.id.toLowerCase().includes(q) ||
                  item.nativeEngineLabel.toLowerCase().includes(q)
                );
              })
              .map((item) => {
                const syncedMatch = installedExtensions.find(
                  (e) => e.id.toLowerCase() === item.id.toLowerCase()
                );
                return (
                  <div
                    key={item.id}
                    onClick={() =>
                      void selectExtensionDetail(
                        syncedMatch || {
                          namespace: item.publisher,
                          name: item.name,
                          id: item.id,
                          displayName: item.displayName,
                          description:
                            item.description ||
                            `${item.displayName} — Alloy Forge yerel motoru ile eşleştirildi.`,
                          version: item.version,
                          downloadCount: 0,
                          publisher: item.publisher,
                          installed: item.syncedToAlloy,
                          source: 'antigravity-sync',
                          nativeEngineId: item.nativeEngineId,
                          nativeEngineLabel: item.nativeEngineLabel,
                          readme: `# ${item.displayName}\n\n${item.description || ''}\n\n- **Alloy Motoru:** ${item.nativeEngineLabel}\n- **Kimlik:** \`${item.id}\`\n- **Sürüm:** \`v${item.version}\``,
                        }
                      )
                    }
                    className={`cursor-pointer rounded-xl border p-2.5 transition ${cardCls}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-bold">{item.displayName}</div>
                        <div className={`truncate font-mono text-[10px] ${mutedCls}`}>
                          {item.id} · v{item.version}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          item.syncedToAlloy
                            ? 'bg-[#10B981]/20 text-[#10B981]'
                            : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                        }`}
                      >
                        {item.syncedToAlloy ? '✓ Senkronize' : 'Hazır'}
                      </span>
                    </div>

                    <div className="mt-1.5 rounded-lg bg-[#10B981]/10 px-2 py-1 text-[10px] font-semibold text-[#10B981]">
                      Motor: {item.nativeEngineLabel}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap gap-1 text-[9px] font-bold">
                        {item.hasThemes > 0 && (
                          <span className="rounded bg-[#F59E0B]/15 px-1.5 py-0.5 text-[#F59E0B]">
                            {item.hasThemes} Tema
                          </span>
                        )}
                        {item.hasSnippets > 0 && (
                          <span className="rounded bg-[#FF542E]/15 px-1.5 py-0.5 text-[#FF542E]">
                            {item.hasSnippets} Snippet
                          </span>
                        )}
                        {item.hasLanguages > 0 && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5">
                            {item.hasLanguages} Dil
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {!item.syncedToAlloy && isDesktop && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              void syncAntigravityAll([item.id]);
                            }}
                            className="rounded bg-[#F59E0B]/20 px-2 py-0.5 text-[10px] font-bold text-[#F59E0B] hover:bg-[#F59E0B]/30"
                          >
                            Aktar
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            void launchNativeEngine(item.nativeEngineId, item.id);
                          }}
                          className="flex items-center gap-1 rounded bg-[#FF542E] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#FF6845]"
                        >
                          <Play className="h-2.5 w-2.5 fill-current" />
                          Aç / Kullan
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {subTab === 'explore' && (
          <>
            {/* Category Pills */}
            <div className="mb-2 flex flex-wrap gap-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => handleCategoryClick(c)}
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                    activeCat === c.id
                      ? 'border-[#FF542E] bg-[#FF542E]/15 text-[#FF542E]'
                      : isDark
                        ? 'border-[#2A2926] bg-[#1A1917] text-[#9C9990] hover:text-white'
                        : 'border-[#D9D7CE] bg-white text-[#57544F] hover:text-black'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className={`flex flex-col items-center justify-center gap-2 py-10 ${mutedCls}`}>
                <Loader2 className="h-5 w-5 animate-spin text-[#FF542E]" />
                <span>OpenVSX yükleniyor...</span>
              </div>
            ) : openVsxResults.length === 0 ? (
              <div className={`p-4 text-center ${mutedCls}`}>
                Sonuç bulunamadı. Farklı bir anahtar kelime deneyin.
              </div>
            ) : (
              <div className="space-y-1.5">
                {openVsxResults.map((ext) => {
                  const localMatch = installedExtensions.find((i) => i.id === ext.id);
                  const isInstalled = Boolean(ext.installed || localMatch);
                  const isDisabled = Boolean(localMatch?.disabled ?? ext.disabled);
                  const isInstalling = installingId === ext.id;
                  const active = activeExtensionDetail?.id === ext.id;

                  return (
                    <div
                      key={ext.id}
                      onClick={() =>
                        void selectExtensionDetail({
                          ...ext,
                          installed: isInstalled,
                          disabled: isDisabled,
                          installedFolder:
                            localMatch?.installedFolder ?? ext.installedFolder,
                        })
                      }
                      className={`cursor-pointer rounded-xl border p-2.5 transition ${
                        active
                          ? 'border-[#FF542E] bg-[#FF542E]/10'
                          : cardCls
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <ExtensionIcon url={ext.iconUrl} name={ext.displayName} size={34} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-1.5">
                            <span className="truncate font-bold">{ext.displayName}</span>
                            {isInstalled ? (
                              <span
                                className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                                  isDisabled
                                    ? 'bg-[#F59E0B]/20 text-[#F59E0B]'
                                    : 'bg-[#10B981]/20 text-[#10B981]'
                                }`}
                              >
                                {isDisabled ? 'Devre Dışı' : 'Kurulu'}
                              </span>
                            ) : (
                              <button
                                onClick={(e) =>
                                  void handleInstallOne(e, ext.namespace, ext.name)
                                }
                                disabled={isInstalling}
                                className="shrink-0 rounded-md bg-[#FF542E] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#FF6845] disabled:opacity-50"
                              >
                                {isInstalling ? '...' : 'Install'}
                              </button>
                            )}
                          </div>

                          <div className={`mt-0.5 flex items-center gap-2 text-[10px] ${mutedCls}`}>
                            <span className="truncate font-medium">{ext.publisher}</span>
                            <span>·</span>
                            <span className="flex items-center gap-0.5">
                              <Download className="h-2.5 w-2.5" />
                              {formatDownloads(ext.downloadCount)}
                            </span>
                            {ext.averageRating ? (
                              <span className="flex items-center gap-0.5 text-[#F59E0B]">
                                <Star className="h-2.5 w-2.5 fill-current" />
                                {ext.averageRating.toFixed(1)}
                              </span>
                            ) : null}
                          </div>

                          <p className={`mt-1 line-clamp-2 text-[11px] leading-snug ${mutedCls}`}>
                            {ext.description}
                          </p>
                          {isInstalled &&
                            !isDisabled &&
                            renderRuntimeBadge(
                              ext.id,
                              localMatch?.nativeEngineLabel ?? ext.nativeEngineLabel,
                              localMatch?.nativeEngineId ?? ext.nativeEngineId
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {subTab === 'builtin' && (
          <div className="space-y-2">
            <div className={`rounded-xl border p-2.5 text-[11px] ${cardCls}`}>
              <div className="flex items-center gap-1.5 font-bold text-[#10B981]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Alloy Yerleşik Çekirdek Motorları (16/16 Aktif)
              </div>
              <p className={`mt-1 text-[10px] ${mutedCls}`}>
                Doğrudan IDE çekirdeğinde çalışan yerleşik araçlar. İstediğini anında açıp kapatabilirsin.
              </p>
            </div>

            {CORE_EXTENSIONS_META.map((item) => {
              const Icon = item.icon;
              const enabled = coreExtensions[item.id];
              return (
                <div key={item.id} className={`rounded-xl border p-3 ${cardCls}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#10B981]/15 text-[#10B981]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold">{item.name}</div>
                        <span className="inline-block rounded bg-[#F59E0B]/15 px-1.5 py-0.5 text-[9px] font-bold text-[#F59E0B]">
                          {item.badge}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => toggleCoreExtension(item.id)}
                      className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                        enabled ? 'bg-[#10B981] justify-end' : 'bg-stone-500/40 justify-start'
                      }`}
                    >
                      <span className="h-4 w-4 rounded-full bg-white shadow" />
                    </button>
                  </div>

                  <p className={`mt-2 text-[11px] leading-snug ${mutedCls}`}>{item.desc}</p>

                  {item.id === 'alloy.rest-client' && enabled && (
                    <button
                      onClick={() => setUiFlags({ showRestClient: true })}
                      className="mt-2 rounded-lg bg-[#FF542E] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#FF6845]"
                    >
                      REST İstemcisini Aç →
                    </button>
                  )}
                  {item.id === 'alloy.diagnostics' && enabled && (
                    <button
                      onClick={() =>
                        setUiFlags({ showTerminal: true, bottomTab: 'problems' })
                      }
                      className="mt-2 rounded-lg border border-[#F59E0B]/40 px-2.5 py-1 text-[10px] font-bold text-[#F59E0B]"
                    >
                      Problems Panelini Aç →
                    </button>
                  )}
                  {item.id === 'alloy.docker' && enabled && (
                    <button
                      onClick={() =>
                        setUiFlags({ showExplorer: true, desktopSidebarTab: 'docker' })
                      }
                      className="mt-2 rounded-lg bg-[#FF542E] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#FF6845]"
                    >
                      Docker Panelini Aç →
                    </button>
                  )}
                  {(item.id === 'alloy.python-tools' ||
                    item.id === 'alloy.github-actions' ||
                    item.id === 'alloy.polyglot-runners') &&
                    enabled && (
                      <button
                        onClick={() =>
                          setUiFlags({
                            showExplorer: true,
                            desktopSidebarTab: 'toolchain',
                          })
                        }
                        className="mt-2 rounded-lg border border-[#10B981]/40 px-2.5 py-1 text-[10px] font-bold text-[#10B981]"
                      >
                        Araçlar Panelini Aç →
                      </button>
                    )}
                </div>
              );
            })}
          </div>
        )}

        {subTab === 'installed' && (
          <div className="space-y-2">
            {!isDesktop ? (
              <div className={`rounded-xl border p-3 text-[11px] leading-relaxed ${cardCls} ${mutedCls}`}>
                Yerel `.vsix` kurulumları **Alloy IDE Desktop (`npm run dev:desktop`)** içinde `~/.alloy-ide/extensions` klasöründe yönetilir.
              </div>
            ) : installedExtensions.length === 0 ? (
              <div className={`p-6 text-center ${mutedCls}`}>
                Henüz kurulu OpenVSX eklentisi yok. **Paket (8)** veya **Keşfet** sekmesinden özellikle **Renk Temaları** ve **Snippet** paketlerini deneyebilirsin.
              </div>
            ) : (
              installedExtensions.map((ext) => (
                <div
                  key={ext.id}
                  onClick={() => void selectExtensionDetail(ext)}
                  className={`cursor-pointer rounded-xl border p-2.5 transition ${cardCls}`}
                >
                  <div className="flex items-start gap-2.5">
                    <ExtensionIcon url={ext.iconUrl} name={ext.displayName} size={32} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-bold">{ext.displayName}</span>
                        <span className={`text-[10px] ${mutedCls}`}>v{ext.version}</span>
                      </div>
                      <div className={`text-[10px] ${mutedCls}`}>{ext.publisher}</div>

                      {!ext.disabled &&
                        renderRuntimeBadge(
                          ext.id,
                          ext.nativeEngineLabel,
                          ext.nativeEngineId
                        )}

                      <div className="mt-2 flex items-center gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (ext.installedFolder) {
                              void toggleExtensionEnabled(
                                ext.installedFolder,
                                !ext.disabled
                              );
                            }
                          }}
                          className={`flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold ${
                            ext.disabled
                              ? 'bg-[#10B981]/15 text-[#10B981]'
                              : 'bg-[#F59E0B]/15 text-[#F59E0B]'
                          }`}
                        >
                          <Power className="h-2.5 w-2.5" />
                          {ext.disabled ? 'Etkinleştir' : 'Durdur'}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (ext.installedFolder) {
                              void uninstallExtension(ext.installedFolder);
                            }
                          }}
                          className="flex items-center gap-1 rounded bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-400 hover:bg-rose-500/25"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                          Kaldır
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {subTab === 'packs' && (
          <div className="space-y-2.5">
            <div className={`rounded-xl border p-2.5 text-[11px] ${cardCls}`}>
              <div className="flex items-center gap-1.5 font-bold text-[#F59E0B]">
                <PackagePlus className="h-3.5 w-3.5" />
                8 Hazır Başlangıç Paketi (30+ Eklenti)
              </div>
              <p className={`mt-1 text-[10px] ${mutedCls}`}>
                Renk Temaları, Snippetlar, Python, Docker, Rust/Go ve GitLens tek tıkla kurulur.
              </p>
            </div>

            {CURATED_PACKS.map((pack) => {
              const busy = installingPackId === pack.id;
              return (
                <div key={pack.id} className={`rounded-xl border p-3 ${cardCls}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold" style={{ color: pack.accent }}>
                        {pack.name}
                      </div>
                      <p className={`mt-0.5 text-[10px] ${mutedCls}`}>{pack.tagline}</p>
                    </div>
                    <button
                      disabled={busy}
                      onClick={() => void handleInstallPack(pack)}
                      className="shrink-0 rounded-lg bg-[#FF542E] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#FF6845] disabled:opacity-50"
                    >
                      {busy ? 'Kuruluyor...' : 'Paketi Kur'}
                    </button>
                  </div>

                  <div className="mt-2.5 space-y-1">
                    {pack.items.map((item) => {
                      const fullId = `${item.namespace}.${item.name}`;
                      const isInst = installedIdSet.has(fullId);
                      return (
                        <button
                          key={fullId}
                          onClick={() =>
                            void selectExtensionDetail({
                              namespace: item.namespace,
                              name: item.name,
                              id: fullId,
                              displayName: item.label,
                              description: item.desc,
                              version: 'latest',
                              downloadCount: 0,
                              publisher: item.namespace,
                              installed: isInst,
                            })
                          }
                          className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-[11px] ${
                            isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{item.label}</div>
                            <div className={`truncate text-[10px] ${mutedCls}`}>
                              {fullId}
                            </div>
                          </div>
                          {isInst ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                          ) : (
                            <span className="text-[10px] font-semibold text-[#FF542E]">
                              İncele →
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function ExtensionDetailTab() {
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const ext = useIdeStore((s) => s.activeExtensionDetail);
  const extensionRuntime = useIdeStore((s) => s.extensionRuntime);
  const installExtension = useIdeStore((s) => s.installExtension);
  const uninstallExtension = useIdeStore((s) => s.uninstallExtension);
  const toggleExtensionEnabled = useIdeStore((s) => s.toggleExtensionEnabled);
  const toggleExtensionAutoUpdate = useIdeStore(
    (s) => s.toggleExtensionAutoUpdate
  );
  const setActiveMonacoTheme = useIdeStore((s) => s.setActiveMonacoTheme);
  const selectExtensionDetail = useIdeStore((s) => s.selectExtensionDetail);
  const launchNativeEngine = useLaunchNativeEngine();

  const [busy, setBusy] = useState(false);
  const [detailTab, setDetailTab] = useState<'details' | 'changelog' | 'deps'>(
    'details'
  );

  if (!ext) return null;

  const isDark = ideTheme === 'dark';
  const pageBg = isDark
    ? 'bg-[#111110] text-[#E7E5DF]'
    : 'bg-[#FAFAF7] text-[#141413]';
  const borderCls = isDark ? 'border-[#262522]' : 'border-[#E6E4DD]';
  const cardCls = isDark
    ? 'border-[#262522] bg-[#161513]'
    : 'border-[#E6E4DD] bg-white';
  const mutedCls = isDark ? 'text-[#9C9990]' : 'text-[#57544F]';

  const cap = extensionRuntime.capabilitiesByExtId[ext.id];
  const extThemes = extensionRuntime.themes.filter((t) => t.extensionId === ext.id);

  const handleInstall = async () => {
    setBusy(true);
    try {
      await installExtension(ext.namespace, ext.name);
    } finally {
      setBusy(false);
    }
  };

  const handleUninstall = async () => {
    if (!ext.installedFolder) return;
    setBusy(true);
    try {
      await uninstallExtension(ext.installedFolder);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`flex min-h-0 flex-1 flex-col overflow-y-auto p-8 text-xs transition-colors ${pageBg}`}>
      <div className="mx-auto w-full max-w-4xl">
        {/* Top Banner */}
        <div className={`flex flex-wrap items-start justify-between gap-4 border-b pb-6 ${borderCls}`}>
          <div className="flex items-start gap-5">
            <div
              className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border p-2 ${cardCls}`}
            >
              <ExtensionIcon url={ext.iconUrl} name={ext.displayName} size={60} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold tracking-tight">
                  {ext.displayName}
                </h1>
                <span className="rounded-full bg-[#FF542E]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FF542E]">
                  v{ext.version}
                </span>
              </div>

              <div className={`mt-1.5 flex flex-wrap items-center gap-3 text-xs ${mutedCls}`}>
                <span className="flex items-center gap-1 font-semibold text-[#10B981]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {ext.publisher}
                </span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <Download className="h-3.5 w-3.5" />
                  {ext.downloadCount.toLocaleString('tr-TR')}
                </span>
                {ext.averageRating ? (
                  <span className="flex items-center gap-1 text-[#F59E0B]">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {ext.averageRating.toFixed(1)}
                  </span>
                ) : null}
              </div>

              <p className={`mt-2 max-w-xl text-sm leading-relaxed ${mutedCls}`}>
                {ext.description}
              </p>

              {/* Runtime Capability Status */}
              {((ext.installed && !ext.disabled && cap) || ext.nativeEngineId) && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {cap &&
                    cap.hasThemes > 0 &&
                    extThemes.map((th) => (
                      <button
                        key={th.id}
                        onClick={() => setActiveMonacoTheme(th.id)}
                        className="flex items-center gap-1 rounded-lg bg-[#F59E0B] px-3 py-1 text-[11px] font-bold text-[#111110] hover:bg-[#FBBF24]"
                      >
                        <Palette className="h-3.5 w-3.5" />
                        Temayı Uygula: {th.label}
                      </button>
                    ))}
                  {ext.nativeEngineId && (
                    <button
                      onClick={() =>
                        void launchNativeEngine(ext.nativeEngineId, ext.id)
                      }
                      className="flex items-center gap-1.5 rounded-lg bg-[#10B981] px-3 py-1 text-[11px] font-bold text-[#111110] hover:bg-[#34D399]"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {ext.nativeEngineLabel || 'Motoru Çalıştır / Aç'}
                    </button>
                  )}
                  {cap && cap.hasSnippets > 0 && (
                    <span className="rounded-lg bg-[#10B981]/15 px-2.5 py-1 text-[11px] font-bold text-[#10B981]">
                      ✓ {cap.hasSnippets} Snippet Editörde Aktif
                    </span>
                  )}
                  {cap && cap.hasLanguages > 0 && (
                    <span className="rounded-lg bg-[#10B981]/15 px-2.5 py-1 text-[11px] font-bold text-[#10B981]">
                      ✓ {cap.hasLanguages} Dosya Uzantısı Tanımlı
                    </span>
                  )}
                  {cap && cap.status === 'manifest-only' && !ext.nativeEngineId && (
                    <span className="rounded-lg bg-[#F59E0B]/15 px-2.5 py-1 text-[11px] font-semibold text-[#F59E0B]">
                      📦 .vsix Kurulu (Deklaratif · Özel JS Extension Host Faz 2)
                    </span>
                  )}
                </div>
              )}

              {/* Action Row */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {ext.installed ? (
                  <>
                    <button
                      onClick={() =>
                        ext.installedFolder &&
                        void toggleExtensionEnabled(ext.installedFolder, !ext.disabled)
                      }
                      className={`rounded-lg px-4 py-1.5 font-bold transition ${
                        ext.disabled
                          ? 'bg-[#10B981] text-[#111110]'
                          : 'bg-[#F59E0B] text-[#111110]'
                      }`}
                    >
                      {ext.disabled ? 'Enable' : 'Disable'}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => void handleUninstall()}
                      className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-4 py-1.5 font-bold text-rose-400 hover:bg-rose-500/25"
                    >
                      {busy ? 'Kaldırılıyor...' : 'Uninstall'}
                    </button>
                    <label className="ml-2 flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold">
                      <input
                        type="checkbox"
                        checked={ext.autoUpdate !== false}
                        onChange={(e) =>
                          ext.installedFolder &&
                          void toggleExtensionAutoUpdate(
                            ext.installedFolder,
                            e.target.checked
                          )
                        }
                        className="accent-[#10B981]"
                      />
                      Auto Update
                    </label>
                  </>
                ) : (
                  <button
                    disabled={busy}
                    onClick={() => void handleInstall()}
                    className="flex items-center gap-1.5 rounded-lg bg-[#FF542E] px-5 py-2 font-bold text-white shadow hover:bg-[#FF6845] disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {busy ? 'VSIX İndiriliyor...' : 'Install (.vsix)'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={() => void selectExtensionDetail(null)}
            title="Sekmeyi Kapat"
            className={`rounded-lg p-1.5 ${
              isDark ? 'text-[#9C9990] hover:bg-white/10' : 'text-[#57544F] hover:bg-black/5'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className={`mt-4 flex gap-4 border-b text-xs font-bold uppercase tracking-wider ${borderCls}`}>
          {[
            { id: 'details', label: 'Details' },
            { id: 'changelog', label: 'Changelog' },
            {
              id: 'deps',
              label: `Dependencies (${ext.dependencies?.length || 0})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setDetailTab(t.id as typeof detailTab)}
              className={`border-b-2 pb-2.5 transition ${
                detailTab === t.id
                  ? 'border-[#FF542E] text-[#FF542E]'
                  : `border-transparent ${mutedCls}`
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 2-Column Content + Marketplace Sidebar */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            {detailTab === 'details' && (
              <div className={`rounded-2xl border p-6 ${cardCls}`}>
                <MarkdownRenderer
                  content={
                    ext.readme ||
                    `# ${ext.displayName}\n\n${ext.description}\n\n- Sağlayıcı: **${ext.publisher}**\n- Kimlik: \`${ext.id}\``
                  }
                  theme={isDark ? 'dark' : 'light'}
                />
              </div>
            )}

            {detailTab === 'changelog' && (
              <div className={`rounded-2xl border p-6 ${cardCls}`}>
                <MarkdownRenderer
                  content={
                    ext.changelog ||
                    `## v${ext.version}\n\nBu eklentinin son OpenVSX sürümü (\`${ext.version}\`) yayında.`
                  }
                  theme={isDark ? 'dark' : 'light'}
                />
              </div>
            )}

            {detailTab === 'deps' && (
              <div className={`rounded-2xl border p-6 ${cardCls}`}>
                {ext.dependencies && ext.dependencies.length > 0 ? (
                  <ul className="space-y-2">
                    {ext.dependencies.map((dep) => (
                      <li
                        key={dep}
                        className="flex items-center gap-2 font-mono text-xs text-[#F59E0B]"
                      >
                        <Layers className="h-3.5 w-3.5" />
                        {dep}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={mutedCls}>Bu eklenti için harici bağımlılık bulunmuyor.</p>
                )}
              </div>
            )}
          </div>

          {/* Right Marketplace Sidebar */}
          <div className="space-y-4 lg:col-span-4">
            <div className={`rounded-2xl border p-5 ${cardCls}`}>
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#F59E0B]">
                Marketplace
              </h3>
              <dl className="space-y-2.5 text-[11px]">
                <div className="flex justify-between gap-2">
                  <dt className={mutedCls}>Identifier</dt>
                  <dd className="truncate font-mono font-semibold">{ext.id}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className={mutedCls}>Version</dt>
                  <dd className="font-mono">{ext.version}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className={mutedCls}>Published</dt>
                  <dd>{ext.publisher}</dd>
                </div>
                {ext.timestamp && (
                  <div className="flex justify-between gap-2">
                    <dt className={mutedCls}>Last Released</dt>
                    <dd>{new Date(ext.timestamp).toLocaleDateString('tr-TR')}</dd>
                  </div>
                )}
                {ext.license && (
                  <div className="flex justify-between gap-2">
                    <dt className={mutedCls}>License</dt>
                    <dd>{ext.license}</dd>
                  </div>
                )}
                {ext.repository && (
                  <div className="pt-1">
                    <a
                      href={ext.repository}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#FF542E] hover:underline"
                    >
                      Kaynak Repo / Doküman <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </dl>
            </div>

            {ext.categories && ext.categories.length > 0 && (
              <div className={`rounded-2xl border p-5 ${cardCls}`}>
                <h3 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider">
                  Categories
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {ext.categories.map((c) => (
                    <span
                      key={c}
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${borderCls}`}
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {ext.installedFolder && (
              <div className={`rounded-2xl border p-5 ${cardCls}`}>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#10B981]">
                  <FolderOpen className="h-3.5 w-3.5" />
                  Yerel Kurulum
                </h3>
                <code className={`block break-all font-mono text-[10px] ${mutedCls}`}>
                  ~/.alloy-ide/extensions/{ext.installedFolder}
                </code>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
