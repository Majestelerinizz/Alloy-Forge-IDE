import JSZip from 'jszip';
import { create } from 'zustand';
import type {
  AgentStepTrace,
  AgentToolName,
  AntigravityExtensionItem,
  ApiKeysMap,
  ArenaResult,
  AutomationJob,
  BillingCycle,
  ChatMessage,
  CheckpointRecord,
  CoreExtensionId,
  CustomModelBlueprint,
  EditorProblem,
  ExecutionMode,
  ExtensionRuntimePayload,
  FileChangeProposal,
  GitFileStatus,
  GitWorktreeInfo,
  LocalFileNode,
  OpenVsxExtension,
  PipelinePreset,
  PlanSpec,
  PlanTier,
  Project,
  ProjectFile,
  ProjectTemplate,
  ProviderId,
  ProviderStatus,
  ThinkingEffort,
  UserProfile,
} from '../../shared/types';
import { executeAgentTool, flattenWorkspacePaths } from '../lib/agentLoop';
import { apiRequest, getStoredToken, setStoredToken, streamPost } from '../lib/api';
import {
  getDynamicLanguageForPath,
  registerBuiltInSnippets,
  registerCustomLanguages,
  syncExtensionRuntimeToMonaco,
} from '../lib/monacoRuntime';

const BYOK_STORAGE_KEY = 'alloy_user_api_keys';
const WEB_THEME_KEY = 'alloy_web_theme';
const IDE_THEME_KEY = 'alloy_ide_theme';
const MONACO_THEME_KEY = 'alloy_monaco_theme';
const CORE_EXTENSIONS_KEY = 'alloy_core_extensions';
const WEB_CHATS_KEY = 'alloy_web_chats';

const DEFAULT_CORE_EXTENSIONS: Record<CoreExtensionId, boolean> = {
  'alloy.formatter': true,
  'alloy.diagnostics': true,
  'alloy.markdown-preview': true,
  'alloy.rest-client': true,
  'alloy.git-blame': true,
  'alloy.snippets-pack': true,
  'alloy.docker': true,
  'alloy.jupyter': true,
  'alloy.pdf-viewer': true,
  'alloy.rainbow-csv': true,
  'alloy.html-suite': true,
  'alloy.python-tools': true,
  'alloy.github-actions': true,
  'alloy.polyglot-runners': true,
  'alloy.error-lens': true,
  'alloy.todo-tree': true,
};

const EMPTY_RUNTIME: ExtensionRuntimePayload = {
  themes: [],
  snippets: [],
  languageMap: {},
  capabilitiesByExtId: {},
};

function loadCoreExtensions(): Record<CoreExtensionId, boolean> {
  try {
    const raw = localStorage.getItem(CORE_EXTENSIONS_KEY);
    if (!raw) return { ...DEFAULT_CORE_EXTENSIONS };
    return { ...DEFAULT_CORE_EXTENSIONS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_CORE_EXTENSIONS };
  }
}

function loadMonacoTheme(): string {
  try {
    return localStorage.getItem(MONACO_THEME_KEY) || 'alloy-forge-dark';
  } catch {
    return 'alloy-forge-dark';
  }
}

export interface FileHistoryEntry {
  id: string;
  timestamp: string;
  label: string;
  content: string;
}

function loadIdeTheme(): 'dark' | 'light' {
  try {
    return localStorage.getItem(IDE_THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function loadApiKeys(): ApiKeysMap {
  try {
    const raw = localStorage.getItem(BYOK_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ApiKeysMap) : {};
  } catch {
    return {};
  }
}

function loadWebTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(WEB_THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export interface WebChatSession {
  id: string;
  title: string;
  provider: ProviderId;
  model: string;
  updatedAt: string;
  messages: ChatMessage[];
}

function createInitialWebChat(welcome: ChatMessage): WebChatSession {
  return {
    id: 'wchat-1',
    title: 'Yeni Sohbet',
    provider: 'google',
    model: 'gemini-4-neon',
    updatedAt: new Date().toISOString(),
    messages: [welcome],
  };
}

function loadWebChats(welcome: ChatMessage): WebChatSession[] {
  try {
    const raw = localStorage.getItem(WEB_CHATS_KEY);
    if (!raw) return [createInitialWebChat(welcome)];
    const parsed = JSON.parse(raw) as WebChatSession[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [createInitialWebChat(welcome)];
  } catch {
    return [createInitialWebChat(welcome)];
  }
}

function saveWebChats(chats: WebChatSession[]): void {
  try {
    localStorage.setItem(WEB_CHATS_KEY, JSON.stringify(chats.slice(0, 20)));
  } catch {
    // Ignore storage quota issues
  }
}

export type WebRoute = 'home' | 'agents' | 'pricing' | 'enterprise' | 'ide';

function routeFromPathname(): WebRoute {
  if (typeof window === 'undefined') return 'home';
  const p = window.location.pathname.toLowerCase();
  if (p.startsWith('/agents')) return 'agents';
  if (p.startsWith('/pricing')) return 'pricing';
  if (p.startsWith('/enterprise')) return 'enterprise';
  if (p.startsWith('/ide')) return 'ide';
  return 'home';
}

export function detectLanguageFromPath(filePath: string): string {
  const dyn = getDynamicLanguageForPath(filePath);
  const lowerName = filePath.split('/').pop()?.toLowerCase() || '';
  if (lowerName === 'dockerfile') return 'dockerfile';
  if (lowerName === '.env' || lowerName.startsWith('.env.')) return 'dotenv';
  if (lowerName.endsWith('.blade.php')) return 'blade';
  if (dyn) return dyn;
  const ext = lowerName.split('.').pop() || '';
  if (ext === 'ts' || ext === 'tsx') return 'typescript';
  if (ext === 'js' || ext === 'jsx' || ext === 'cjs' || ext === 'mjs') return 'javascript';
  if (ext === 'html' || ext === 'htm') return 'html';
  if (ext === 'css' || ext === 'scss') return 'css';
  if (ext === 'icss') return 'icss';
  if (ext === 'csv' || ext === 'tsv') return 'csv';
  if (ext === 'json' || ext === 'ipynb') return 'json';
  if (ext === 'md') return 'markdown';
  if (ext === 'py') return 'python';
  if (ext === 'php') return 'php';
  if (ext === 'dart') return 'dart';
  if (ext === 'rb') return 'ruby';
  if (ext === 'ps1') return 'powershell';
  if (ext === 'c' || ext === 'h') return 'c';
  if (ext === 'cpp' || ext === 'hpp' || ext === 'cc') return 'cpp';
  if (ext === 'java') return 'java';
  if (ext === 'gradle') return 'groovy';
  if (ext === 'sql') return 'sql';
  if (ext === 'sh') return 'shell';
  if (ext === 'xml' || ext === 'svg') return 'xml';
  if (ext === 'rs') return 'rust';
  if (ext === 'go') return 'go';
  if (ext === 'yml' || ext === 'yaml') return 'yaml';
  if (ext === 'pdf') return 'pdf';
  return 'plaintext';
}

export interface ConsoleLogEntry {
  id: string;
  level: 'log' | 'warn' | 'error' | 'info';
  message: string;
  time: string;
}

export interface AgentSession {
  id: string;
  title: string;
  worktreePath?: string;
  messages: ChatMessage[];
}

export interface PipelineRunStepState {
  stepId: string;
  title: string;
  role: string;
  provider: ProviderId;
  model: string;
  status: 'pending' | 'running' | 'done';
  mode?: string;
  content: string;
  latencyMs?: number;
  tokens?: number;
  proposedChanges: FileChangeProposal[];
}

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  provider: 'google',
  model: 'gemini-4-neon',
  thinkingEffort: 'medium',
  blueprintName: 'Orchestrator (Gemini 4 Neon)',
  mode: 'sandbox',
  content:
    'Merhaba! Ben **Alloy Orchestrator**. Üstten veya alttaki model menüsünden **ChatGPT 6.3 Astra**, **Claude Fable 5.2 / Opus 5.5 / Sonnet 5.5**, **Gemini 4 Carbon / Neon**, **Grok 4.7**, **DeepSeek V4**, **Qwen 3.8**, **Kimi** ve **GLM** dahil 9 sağlayıcıdan istediğini seçebilir; **Thinking Effort (`Low / Medium / High`)** ayarlayıp `@dosya` ile doğrudan kod düzenletebilirsin.',
  createdAt: new Date().toISOString(),
};

interface IdeState {
  // Platform & Routing
  isDesktop: boolean;
  webRoute: WebRoute;
  webTheme: 'light' | 'dark';
  view: 'landing' | 'ide';
  bootstrapping: boolean;
  user: UserProfile | null;
  providers: ProviderStatus[];
  planCatalog: PlanSpec[];
  hasOpenRouterEnv: boolean;
  apiKeys: ApiKeysMap;
  toast: string | null;

  // Cloud Projects (Web mode)
  projects: Project[];
  activeProjectId: string | null;

  // Desktop Local Filesystem & Git & Extensions
  workspacePath: string | null;
  recentProjects: string[];
  localTree: LocalFileNode[];
  localFilesCache: Record<string, string>;
  gitStatus: { isRepo: boolean; branch: string; files: GitFileStatus[] };
  worktrees: GitWorktreeInfo[];
  checkpoints: CheckpointRecord[];
  openVsxResults: OpenVsxExtension[];
  installedExtensions: OpenVsxExtension[];
  antigravityExtensions: AntigravityExtensionItem[];
  activePythonPath: string;
  activeExtensionDetail: OpenVsxExtension | null;
  extensionRuntime: ExtensionRuntimePayload;
  activeMonacoTheme: string;
  coreExtensions: Record<CoreExtensionId, boolean>;
  problems: EditorProblem[];
  showRestClient: boolean;
  showMarkdownPreview: boolean;

  // Editor & Diffs
  ideTheme: 'dark' | 'light';
  autoSave: boolean;
  wordWrap: boolean;
  showMinimap: boolean;
  splitFilePath: string | null;
  cursorPos: { line: number; column: number };
  localHistory: Record<string, FileHistoryEntry[]>;
  openTabs: string[];
  activeFilePath: string | null;
  dirtyFiles: Record<string, boolean>;
  pendingProposals: FileChangeProposal[];
  pendingDiff: FileChangeProposal | null;

  // Studio, Agents, Automations & AI
  blueprints: CustomModelBlueprint[];
  pipelines: PipelinePreset[];
  automations: AutomationJob[];
  selectedProvider: ProviderId;
  selectedModel: string;
  selectedBlueprintId: string | null;
  thinkingEffort: ThinkingEffort;
  agentSessions: AgentSession[];
  activeSessionId: string;
  webChats: WebChatSession[];
  activeWebChatId: string;
  messages: ChatMessage[];
  aiStreaming: boolean;
  pipelineStepsState: PipelineRunStepState[];
  pipelineRunning: boolean;
  arenaResults: ArenaResult[];
  arenaRunning: boolean;
  autonomousMode: boolean;
  agentLoopRunning: boolean;
  agentLoopSteps: AgentStepTrace[];
  agentAbortFlag: boolean;
  lspRunning: boolean;
  lspToolName: string | null;

  // Layout & Modals
  desktopSidebarTab:
    | 'explorer'
    | 'search'
    | 'git'
    | 'extensions'
    | 'docker'
    | 'toolchain'
    | 'studio';
  sidebarTab: 'explorer' | 'search';
  aiTab: 'chat' | 'pipeline' | 'arena' | 'studio';
  bottomTab: 'console' | 'terminal' | 'problems';
  showExplorer: boolean;
  showPreview: boolean;
  showTerminal: boolean;
  showAiPanel: boolean;
  showCommandPalette: boolean;
  showGatewayModal: boolean;
  showAuthModal: boolean;
  showUsageModal: boolean;
  showDownloadModal: boolean;
  consoleLogs: ConsoleLogEntry[];

  // Actions
  navigateWeb: (route: WebRoute) => void;
  toggleWebTheme: () => void;
  toggleIdeTheme: () => void;
  setView: (view: 'landing' | 'ide') => void;
  showToast: (msg: string) => void;
  setUiFlags: (
    patch: Partial<
      Pick<
        IdeState,
        | 'desktopSidebarTab'
        | 'sidebarTab'
        | 'aiTab'
        | 'bottomTab'
        | 'showExplorer'
        | 'showPreview'
        | 'showTerminal'
        | 'showAiPanel'
        | 'showCommandPalette'
        | 'showGatewayModal'
        | 'showAuthModal'
        | 'showUsageModal'
        | 'showDownloadModal'
        | 'autoSave'
        | 'wordWrap'
        | 'showMinimap'
        | 'showRestClient'
        | 'showMarkdownPreview'
        | 'autonomousMode'
      >
    >
  ) => void;
  setActiveMonacoTheme: (themeId: string) => void;
  toggleCoreExtension: (id: CoreExtensionId) => void;
  setProblems: (problems: EditorProblem[]) => void;
  refreshExtensionRuntime: () => Promise<void>;
  bootstrapSession: () => Promise<void>;
  fetchProviders: () => Promise<void>;
  fetchPlans: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  enterDemo: () => Promise<void>;
  logout: () => void;
  subscribePlan: (plan: PlanTier, billingCycle?: BillingCycle) => Promise<void>;
  upgradePlan: (plan: PlanTier) => Promise<void>;
  setApiKey: (provider: ProviderId, key: string) => void;

  // Desktop OS Actions
  openLocalFolderDialog: () => Promise<void>;
  openLocalFolder: (dirPath: string) => Promise<void>;
  closeLocalWorkspace: () => void;
  refreshLocalTree: () => Promise<void>;
  cloneGitRepo: (repoUrl: string) => Promise<void>;
  refreshGitState: () => Promise<void>;
  stageGitFile: (filePath: string) => Promise<void>;
  unstageGitFile: (filePath: string) => Promise<void>;
  commitGit: (message: string) => Promise<void>;
  createGitWorktree: (branchName: string) => Promise<void>;
  removeGitWorktree: (wtPath: string) => Promise<void>;
  rollbackCheckpoint: (id: string) => Promise<void>;
  searchExtensions: (
    query: string,
    category?: string,
    sortBy?: 'relevance' | 'downloadCount'
  ) => Promise<void>;
  selectExtensionDetail: (ext: OpenVsxExtension | null) => Promise<void>;
  installExtension: (ns: string, name: string) => Promise<void>;
  uninstallExtension: (folderName: string) => Promise<void>;
  toggleExtensionEnabled: (folderName: string, disabled: boolean) => Promise<void>;
  toggleExtensionAutoUpdate: (
    folderName: string,
    autoUpdate: boolean
  ) => Promise<void>;
  installVsixFromDialog: () => Promise<void>;
  scanAntigravity: () => Promise<void>;
  syncAntigravityAll: (filterIds?: string[]) => Promise<void>;
  setActivePythonPath: (p: string) => void;

  // Unified File & Project actions
  loadWorkspaceData: () => Promise<void>;
  selectProject: (projectId: string) => void;
  createProject: (name: string, template: ProjectTemplate) => Promise<void>;
  openFile: (path: string) => Promise<void>;
  closeTab: (path: string) => void;
  updateFileContentLocal: (path: string, content: string) => void;
  saveFile: (path: string) => Promise<void>;
  saveAllFiles: () => Promise<void>;
  revertActiveFile: () => Promise<void>;
  createUntitledFile: () => Promise<void>;
  openExternalFileDialog: () => Promise<void>;
  saveActiveFileAs: () => Promise<void>;
  replaceInFiles: (search: string, replaceWith: string) => Promise<number>;
  restoreFileHistory: (path: string, content: string) => void;
  setSplitFilePath: (path: string | null) => void;
  setCursorPos: (line: number, column: number) => void;
  createFile: (path: string, content?: string) => Promise<void>;
  deleteFile: (path: string) => Promise<void>;
  setPendingDiff: (proposal: FileChangeProposal | null) => void;
  applyProposals: (proposals: FileChangeProposal[]) => Promise<void>;
  dismissProposal: (path: string) => void;
  exportProjectZip: () => Promise<void>;

  // Console
  addConsoleLog: (entry: Omit<ConsoleLogEntry, 'id' | 'time'>) => void;
  clearConsoleLogs: () => void;

  // Parallel Agents & AI Actions
  setModelSelection: (provider: ProviderId, model: string, blueprintId?: string | null) => void;
  setThinkingEffort: (effort: ThinkingEffort) => void;
  createAgentSession: (worktreePath?: string) => void;
  selectAgentSession: (sessionId: string) => void;
  closeAgentSession: (sessionId: string) => void;
  createWebChat: () => void;
  selectWebChat: (chatId: string) => void;
  deleteWebChat: (chatId: string) => void;
  sendChat: (
    prompt: string,
    attachedPaths: string[],
    allowCodeEdits: boolean
  ) => Promise<void>;
  runAutonomousAgent: (goal: string, maxSteps?: number) => Promise<void>;
  stopAutonomousAgent: () => void;
  runWorkspaceLspCheck: () => Promise<void>;
  clearChat: () => void;
  runPipeline: (
    goal: string,
    steps: PipelinePreset['steps'],
    attachedPaths: string[]
  ) => Promise<void>;
  runArena: (
    prompt: string,
    slots: Array<{ slotId: string; provider: ProviderId; model: string; blueprintId?: string }>,
    attachedPaths: string[]
  ) => Promise<void>;
  saveBlueprint: (
    bp: Omit<CustomModelBlueprint, 'id' | 'userId' | 'authorName' | 'createdAt'> & {
      id?: string;
    }
  ) => Promise<void>;
  deleteBlueprint: (id: string) => Promise<void>;

  // Automations
  createAutomation: (job: {
    name: string;
    schedule: string;
    prompt: string;
    provider: ProviderId;
    model: string;
  }) => Promise<void>;
  runAutomationNow: (id: string) => Promise<void>;
  deleteAutomation: (id: string) => Promise<void>;
}

const isDesktopEnv =
  typeof window !== 'undefined' && Boolean(window.alloy?.isElectron);

const initialWebChats = loadWebChats(WELCOME_MESSAGE);

export const useIdeStore = create<IdeState>((set, get) => ({
  isDesktop: isDesktopEnv,
  webRoute: routeFromPathname(),
  webTheme: loadWebTheme(),
  view: isDesktopEnv ? 'ide' : 'landing',
  bootstrapping: true,
  user: null,
  providers: [],
  planCatalog: [],
  hasOpenRouterEnv: false,
  apiKeys: loadApiKeys(),
  toast: null,

  projects: [],
  activeProjectId: null,

  workspacePath: null,
  recentProjects: [],
  localTree: [],
  localFilesCache: {},
  gitStatus: { isRepo: false, branch: '', files: [] },
  worktrees: [],
  checkpoints: [],
  openVsxResults: [],
  installedExtensions: [],
  antigravityExtensions: [],
  activePythonPath: '',
  activeExtensionDetail: null,
  extensionRuntime: EMPTY_RUNTIME,
  activeMonacoTheme: loadMonacoTheme(),
  coreExtensions: loadCoreExtensions(),
  problems: [],
  showRestClient: false,
  showMarkdownPreview: false,

  ideTheme: loadIdeTheme(),
  autoSave: true,
  wordWrap: true,
  showMinimap: false,
  splitFilePath: null,
  cursorPos: { line: 1, column: 1 },
  localHistory: {},
  openTabs: [],
  activeFilePath: null,
  dirtyFiles: {},
  pendingProposals: [],
  pendingDiff: null,

  blueprints: [],
  pipelines: [],
  automations: [],
  selectedProvider: 'google',
  selectedModel: 'gemini-4-neon',
  selectedBlueprintId: 'bp-alloy-orchestrator',
  thinkingEffort: 'medium',
  agentSessions: [
    { id: 'agent-1', title: 'Agent 1', messages: [WELCOME_MESSAGE] },
  ],
  activeSessionId: 'agent-1',
  webChats: initialWebChats,
  activeWebChatId: initialWebChats[0].id,
  messages: isDesktopEnv ? [WELCOME_MESSAGE] : initialWebChats[0].messages,
  aiStreaming: false,
  pipelineStepsState: [],
  pipelineRunning: false,
  arenaResults: [],
  arenaRunning: false,
  autonomousMode: true,
  agentLoopRunning: false,
  agentLoopSteps: [],
  agentAbortFlag: false,
  lspRunning: false,
  lspToolName: null,

  desktopSidebarTab: 'explorer',
  sidebarTab: 'explorer',
  aiTab: 'chat',
  bottomTab: 'terminal',
  showExplorer: true,
  showPreview: true,
  showTerminal: true,
  showAiPanel: true,
  showCommandPalette: false,
  showGatewayModal: false,
  showAuthModal: false,
  showUsageModal: false,
  showDownloadModal: false,
  consoleLogs: [],

  navigateWeb: (route) => {
    set({ webRoute: route, view: route === 'ide' ? 'ide' : 'landing' });
    if (typeof window !== 'undefined' && !get().isDesktop) {
      const target = route === 'home' ? '/' : `/${route}`;
      if (window.location.pathname !== target) {
        window.history.pushState({}, '', target);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  toggleWebTheme: () => {
    const next = get().webTheme === 'light' ? 'dark' : 'light';
    try {
      localStorage.setItem(WEB_THEME_KEY, next);
    } catch {
      // Ignore
    }
    set({ webTheme: next });
  },

  toggleIdeTheme: () => {
    const next = get().ideTheme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(IDE_THEME_KEY, next);
    } catch {
      // Ignore
    }
    const currMon = get().activeMonacoTheme;
    const nextMon =
      currMon === 'alloy-forge-dark' || currMon === 'alloy-forge-light' || currMon === 'alloy-dark'
        ? next === 'dark'
          ? 'alloy-forge-dark'
          : 'alloy-forge-light'
        : currMon;
    try {
      localStorage.setItem(MONACO_THEME_KEY, nextMon);
    } catch {
      // Ignore
    }
    set({ ideTheme: next, activeMonacoTheme: nextMon });
  },

  setActiveMonacoTheme: (themeId) => {
    try {
      localStorage.setItem(MONACO_THEME_KEY, themeId);
    } catch {
      // Ignore
    }
    const matched = get().extensionRuntime.themes.find((t) => t.id === themeId);
    let nextIde = get().ideTheme;
    if (themeId === 'alloy-forge-light' || matched?.uiTheme === 'vs') {
      nextIde = 'light';
    } else if (themeId === 'alloy-forge-dark' || matched?.uiTheme === 'vs-dark') {
      nextIde = 'dark';
    }
    set({ activeMonacoTheme: themeId, ideTheme: nextIde });
    get().showToast(`Tema aktif edildi: ${matched?.label || themeId}`);
  },

  toggleCoreExtension: (id) => {
    const nextMap = {
      ...get().coreExtensions,
      [id]: !get().coreExtensions[id],
    };
    try {
      localStorage.setItem(CORE_EXTENSIONS_KEY, JSON.stringify(nextMap));
    } catch {
      // Ignore
    }
    if (id === 'alloy.snippets-pack') {
      registerBuiltInSnippets(nextMap[id]);
    }
    if (id === 'alloy.diagnostics' && !nextMap[id]) {
      set({ problems: [] });
    }
    set({ coreExtensions: nextMap });
  },

  setProblems: (problems) => set({ problems }),

  refreshExtensionRuntime: async () => {
    registerBuiltInSnippets(get().coreExtensions['alloy.snippets-pack']);
    if (!window.alloy?.openvsx.loadRuntime) return;
    try {
      const runtime = await window.alloy.openvsx.loadRuntime();
      syncExtensionRuntimeToMonaco(runtime);
      set({ extensionRuntime: runtime });
    } catch {
      // Keep previous runtime state on error
    }
  },

  setSplitFilePath: (splitFilePath) => set({ splitFilePath }),

  setCursorPos: (line, column) => set({ cursorPos: { line, column } }),

  setView: (view) =>
    set({ view, webRoute: view === 'ide' ? 'ide' : 'home' }),

  showToast: (msg) => {
    set({ toast: msg });
    setTimeout(() => {
      if (get().toast === msg) set({ toast: null });
    }, 3200);
  },

  setUiFlags: (patch) => set(patch),

  fetchProviders: async () => {
    try {
      const data = await apiRequest<{
        providers: ProviderStatus[];
        hasOpenRouter: boolean;
      }>('/api/studio/providers');
      set({ providers: data.providers, hasOpenRouterEnv: data.hasOpenRouter });
    } catch {
      // Ignore startup error
    }
  },

  fetchPlans: async () => {
    try {
      const data = await apiRequest<{ plans: PlanSpec[] }>('/api/billing/plans');
      set({ planCatalog: data.plans });
    } catch {
      // Ignore
    }
  },

  bootstrapSession: async () => {
    registerCustomLanguages();
    registerBuiltInSnippets(get().coreExtensions['alloy.snippets-pack']);
    await Promise.all([get().fetchProviders(), get().fetchPlans()]);

    if (typeof window !== 'undefined' && window.alloy?.isElectron) {
      try {
        const [recents, installed] = await Promise.all([
          window.alloy.config.getRecentProjects(),
          window.alloy.openvsx.listInstalled(),
        ]);
        set({ recentProjects: recents, installedExtensions: installed });
        await get().refreshExtensionRuntime();
        await get().scanAntigravity();
        window.alloy.fs.onFsChange(() => {
          void get().refreshLocalTree();
        });
      } catch {
        // Ignore bridge startup issues
      }
    }

    const token = getStoredToken();
    if (!token) {
      if (get().isDesktop) {
        try {
          await get().enterDemo();
        } catch {
          // Ignore offline gateway startup
        }
      }
      set({ bootstrapping: false });
      return;
    }

    try {
      const { user } = await apiRequest<{ user: UserProfile }>('/api/auth/me');
      set({ user });
      await get().loadWorkspaceData();
    } catch {
      setStoredToken(null);
    } finally {
      set({ bootstrapping: false });
    }
  },

  login: async (email, password) => {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    set({ user: res.user, showAuthModal: false });
    await get().loadWorkspaceData();
    get().showToast(`Hoş geldin, ${res.user.name}!`);
  },

  register: async (name, email, password) => {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setStoredToken(res.token);
    set({ user: res.user, showAuthModal: false });
    await get().loadWorkspaceData();
    get().showToast('Hesabın oluşturuldu!');
  },

  enterDemo: async () => {
    const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/demo', {
      method: 'POST',
    });
    setStoredToken(res.token);
    set({ user: res.user, showAuthModal: false });
    await get().loadWorkspaceData();
  },

  logout: () => {
    setStoredToken(null);
    set({
      user: null,
      projects: [],
      activeProjectId: null,
      automations: [],
      view: get().isDesktop ? 'ide' : 'landing',
      webRoute: 'home',
    });
  },

  subscribePlan: async (plan, billingCycle = 'monthly') => {
    if (!get().user) {
      await get().enterDemo();
    }
    const { user } = await apiRequest<{ user: UserProfile }>('/api/billing/subscribe', {
      method: 'POST',
      body: JSON.stringify({ plan, billingCycle }),
    });
    set({ user });
    get().showToast(
      `Plan güncellendi: ${plan.toUpperCase()} (${billingCycle === 'yearly' ? 'Yıllık' : 'Aylık'} · ${user.credits} Kredi)`
    );
  },

  upgradePlan: async (plan) => {
    await get().subscribePlan(plan, 'monthly');
  },

  setApiKey: (provider, key) => {
    const next = { ...get().apiKeys, [provider]: key.trim() };
    if (!next[provider]) delete next[provider];
    localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(next));
    set({ apiKeys: next });
  },

  // Desktop OS Actions
  openLocalFolderDialog: async () => {
    if (!window.alloy) return;
    const chosen = await window.alloy.fs.openFolderDialog();
    if (chosen) {
      await get().openLocalFolder(chosen);
    }
  },

  openLocalFolder: async (dirPath) => {
    if (!window.alloy) return;
    const [tree, recents] = await Promise.all([
      window.alloy.fs.readTree(dirPath),
      window.alloy.config.addRecentProject(dirPath),
    ]);
    set({
      workspacePath: dirPath,
      localTree: tree,
      recentProjects: recents,
      localFilesCache: {},
      ideTheme: loadIdeTheme(),
  autoSave: true,
  wordWrap: true,
  showMinimap: false,
  splitFilePath: null,
  cursorPos: { line: 1, column: 1 },
  localHistory: {},
  openTabs: [],
      activeFilePath: null,
      dirtyFiles: {},
      pendingDiff: null,
      pendingProposals: [],
    });
    await get().refreshGitState();
    const chks = await window.alloy.checkpoints.list(dirPath);
    set({ checkpoints: chks });
    get().showToast(`Klasör açıldı: ${dirPath}`);
  },

  closeLocalWorkspace: () =>
    set({
      workspacePath: null,
      localTree: [],
      localFilesCache: {},
      ideTheme: loadIdeTheme(),
  autoSave: true,
  wordWrap: true,
  showMinimap: false,
  splitFilePath: null,
  cursorPos: { line: 1, column: 1 },
  localHistory: {},
  openTabs: [],
      activeFilePath: null,
      dirtyFiles: {},
      pendingDiff: null,
      pendingProposals: [],
    }),

  refreshLocalTree: async () => {
    const wp = get().workspacePath;
    if (!wp || !window.alloy) return;
    const tree = await window.alloy.fs.readTree(wp);
    set({ localTree: tree });
    await get().refreshGitState();
  },

  cloneGitRepo: async (repoUrl) => {
    if (!window.alloy) return;
    const clonedDir = await window.alloy.git.clone(repoUrl);
    if (clonedDir) {
      await get().openLocalFolder(clonedDir);
    }
  },

  refreshGitState: async () => {
    const wp = get().workspacePath;
    if (!wp || !window.alloy) return;
    const [status, wts] = await Promise.all([
      window.alloy.git.status(wp),
      window.alloy.git.listWorktrees(wp),
    ]);
    set({ gitStatus: status, worktrees: wts });
  },

  stageGitFile: async (filePath) => {
    const wp = get().workspacePath;
    if (!wp || !window.alloy) return;
    await window.alloy.git.stage(wp, filePath);
    await get().refreshGitState();
  },

  unstageGitFile: async (filePath) => {
    const wp = get().workspacePath;
    if (!wp || !window.alloy) return;
    await window.alloy.git.unstage(wp, filePath);
    await get().refreshGitState();
  },

  commitGit: async (message) => {
    const wp = get().workspacePath;
    if (!wp || !window.alloy || !message.trim()) return;
    await window.alloy.git.commit(wp, message.trim());
    await get().refreshGitState();
    get().showToast('Git commit oluşturuldu.');
  },

  createGitWorktree: async (branchName) => {
    const wp = get().workspacePath;
    if (!wp || !window.alloy) return;
    const wtDir = await window.alloy.git.createWorktree(wp, branchName);
    await get().refreshGitState();
    get().createAgentSession(wtDir);
    get().showToast(`Paralel Ajan Worktree açıldı: ${branchName}`);
  },

  removeGitWorktree: async (wtPath) => {
    const wp = get().workspacePath;
    if (!wp || !window.alloy) return;
    await window.alloy.git.removeWorktree(wp, wtPath);
    await get().refreshGitState();
    get().showToast('Worktree temizlendi.');
  },

  rollbackCheckpoint: async (id) => {
    const wp = get().workspacePath;
    if (!wp || !window.alloy) return;
    const ok = await window.alloy.checkpoints.rollback(wp, id);
    if (ok) {
      await get().refreshLocalTree();
      for (const tab of get().openTabs) {
        try {
          const text = await window.alloy.fs.readFile(wp, tab);
          set((s) => ({
            localFilesCache: { ...s.localFilesCache, [tab]: text },
          }));
        } catch {
          // File may have been removed on rollback
        }
      }
      get().showToast('Shadow Checkpoint geri yüklendi!');
    }
  },

  searchExtensions: async (query, category, sortBy = 'downloadCount') => {
    if (window.alloy) {
      const list = await window.alloy.openvsx.search(query, category, sortBy);
      set({ openVsxResults: list });
      return;
    }
    const params = new URLSearchParams({ sortBy });
    if (query.trim()) params.set('query', query.trim());
    if (category?.trim()) params.set('category', category.trim());
    const data = await apiRequest<{ extensions: OpenVsxExtension[] }>(
      `/api/studio/openvsx/search?${params.toString()}`
    );
    set({ openVsxResults: data.extensions || [] });
  },

  selectExtensionDetail: async (ext) => {
    if (!ext) {
      set({ activeExtensionDetail: null });
      return;
    }
    set({ activeExtensionDetail: ext });
    if (ext.source === 'antigravity-sync' && ext.readme) {
      return;
    }
    try {
      const detailed = window.alloy
        ? await window.alloy.openvsx.details(ext.namespace, ext.name)
        : (
            await apiRequest<{ extension: OpenVsxExtension }>(
              `/api/studio/openvsx/detail/${encodeURIComponent(
                ext.namespace
              )}/${encodeURIComponent(ext.name)}`
            )
          ).extension;
      set({
        activeExtensionDetail: {
          ...detailed,
          installed: ext.installed ?? detailed.installed,
          disabled: ext.disabled ?? detailed.disabled,
          autoUpdate: ext.autoUpdate ?? detailed.autoUpdate,
          installedFolder: ext.installedFolder ?? detailed.installedFolder,
          source: ext.source ?? detailed.source,
          nativeEngineId: ext.nativeEngineId ?? detailed.nativeEngineId,
          nativeEngineLabel: ext.nativeEngineLabel ?? detailed.nativeEngineLabel,
          iconUrl: ext.iconUrl || detailed.iconUrl,
        },
      });
    } catch {
      // Keep summary card
    }
  },

  installExtension: async (ns, name) => {
    if (!window.alloy) {
      get().showToast(
        'Gerçek .vsix kurulumu Masaüstü IDE (npm run dev:desktop) üzerinde çalışır.'
      );
      return;
    }
    const installedExt = await window.alloy.openvsx.install(ns, name);
    const list = await window.alloy.openvsx.listInstalled();
    set((s) => ({
      installedExtensions: list,
      activeExtensionDetail:
        s.activeExtensionDetail?.id === installedExt.id
          ? {
              ...s.activeExtensionDetail,
              installed: true,
              disabled: false,
              autoUpdate: true,
              installedFolder: installedExt.installedFolder,
            }
          : s.activeExtensionDetail,
      openVsxResults: s.openVsxResults.map((e) =>
        e.id === installedExt.id
          ? {
              ...e,
              installed: true,
              disabled: false,
              autoUpdate: true,
              installedFolder: installedExt.installedFolder,
            }
          : e
      ),
    }));
    get().showToast(`Eklenti kuruldu: ${installedExt.displayName}`);
    await get().refreshExtensionRuntime();
  },

  uninstallExtension: async (folderName) => {
    if (!window.alloy) return;
    await window.alloy.openvsx.uninstall(folderName);
    const list = await window.alloy.openvsx.listInstalled();
    set((s) => ({
      installedExtensions: list,
      activeExtensionDetail:
        s.activeExtensionDetail?.installedFolder === folderName
          ? {
              ...s.activeExtensionDetail,
              installed: false,
              disabled: false,
              installedFolder: undefined,
            }
          : s.activeExtensionDetail,
      openVsxResults: s.openVsxResults.map((e) =>
        e.installedFolder === folderName
          ? {
              ...e,
              installed: false,
              disabled: false,
              installedFolder: undefined,
            }
          : e
      ),
    }));
    get().showToast('Eklenti kaldırıldı.');
    await get().refreshExtensionRuntime();
  },

  toggleExtensionEnabled: async (folderName, disabled) => {
    if (!window.alloy) return;
    const updated = await window.alloy.openvsx.toggleEnabled(folderName, disabled);
    if (!updated) return;
    const list = await window.alloy.openvsx.listInstalled();
    set((s) => ({
      installedExtensions: list,
      activeExtensionDetail:
        s.activeExtensionDetail?.installedFolder === folderName
          ? { ...s.activeExtensionDetail, disabled }
          : s.activeExtensionDetail,
      openVsxResults: s.openVsxResults.map((e) =>
        e.installedFolder === folderName ? { ...e, disabled } : e
      ),
    }));
    get().showToast(
      disabled
        ? `Devre dışı bırakıldı: ${updated.displayName}`
        : `Etkinleştirildi: ${updated.displayName}`
    );
    await get().refreshExtensionRuntime();
  },

  toggleExtensionAutoUpdate: async (folderName, autoUpdate) => {
    if (!window.alloy) return;
    const updated = await window.alloy.openvsx.toggleAutoUpdate(
      folderName,
      autoUpdate
    );
    if (!updated) return;
    const list = await window.alloy.openvsx.listInstalled();
    set((s) => ({
      installedExtensions: list,
      activeExtensionDetail:
        s.activeExtensionDetail?.installedFolder === folderName
          ? { ...s.activeExtensionDetail, autoUpdate }
          : s.activeExtensionDetail,
    }));
  },

  installVsixFromDialog: async () => {
    if (!window.alloy) {
      get().showToast('Manuel .vsix kurulumu Masaüstü IDE içinde desteklenir.');
      return;
    }
    const installedExt = await window.alloy.openvsx.installVsixDialog();
    if (!installedExt) return;
    const list = await window.alloy.openvsx.listInstalled();
    set({
      installedExtensions: list,
      activeExtensionDetail: installedExt,
    });
    get().showToast(`.vsix kuruldu: ${installedExt.displayName}`);
    await get().refreshExtensionRuntime();
  },

  scanAntigravity: async () => {
    if (!window.alloy?.antigravity.scan) return;
    try {
      const items = await window.alloy.antigravity.scan();
      set({ antigravityExtensions: items });
    } catch {
      // Ignore if .antigravity-ide is absent
    }
  },

  syncAntigravityAll: async (filterIds) => {
    if (!window.alloy?.antigravity.sync) {
      get().showToast('Antigravity PC senkronizasyonu Masaüstü IDE içinde çalışır.');
      return;
    }
    const res = await window.alloy.antigravity.sync(filterIds);
    const list = await window.alloy.openvsx.listInstalled();
    set({
      installedExtensions: list,
      antigravityExtensions: res.items,
    });
    await get().refreshExtensionRuntime();
    get().showToast(
      `Antigravity Senkron Tamam: ${res.syncedCount} eklenti Alloy Forge IDE'ye aktarıldı!`
    );
  },

  setActivePythonPath: (p) => set({ activePythonPath: p }),

  loadWorkspaceData: async () => {
    const [projRes, bpRes, pipeRes, autoRes] = await Promise.all([
      apiRequest<{ projects: Project[] }>('/api/projects'),
      apiRequest<{ blueprints: CustomModelBlueprint[] }>('/api/studio/blueprints'),
      apiRequest<{ pipelines: PipelinePreset[] }>('/api/studio/pipelines'),
      apiRequest<{ automations: AutomationJob[] }>('/api/billing/automations'),
    ]);
    const projects = projRes.projects;
    const active = projects[0] || null;
    const defaultFiles = active ? active.files.slice(0, 3).map((f) => f.path) : [];
    set((s) => ({
      projects,
      activeProjectId: active?.id || null,
      openTabs: s.workspacePath ? s.openTabs : defaultFiles,
      activeFilePath: s.workspacePath ? s.activeFilePath : defaultFiles[0] || null,
      blueprints: bpRes.blueprints,
      pipelines: pipeRes.pipelines,
      automations: autoRes.automations,
    }));
  },

  selectProject: (projectId) => {
    const proj = get().projects.find((p) => p.id === projectId);
    if (!proj) return;
    const tabs = proj.files.slice(0, 3).map((f) => f.path);
    set({
      activeProjectId: projectId,
      openTabs: tabs,
      activeFilePath: tabs[0] || null,
      dirtyFiles: {},
      pendingDiff: null,
      consoleLogs: [],
    });
  },

  createProject: async (name, template) => {
    const { project } = await apiRequest<{ project: Project }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify({ name, template }),
    });
    const tabs = project.files.slice(0, 3).map((f) => f.path);
    set((s) => ({
      projects: [project, ...s.projects],
      activeProjectId: project.id,
      openTabs: tabs,
      activeFilePath: tabs[0] || null,
      dirtyFiles: {},
      pendingDiff: null,
    }));
    get().showToast(`Yeni proje oluşturuldu: ${project.name}`);
  },

  openFile: async (filePath) => {
    const wp = get().workspacePath;
    if (wp && window.alloy) {
      if (get().localFilesCache[filePath] === undefined) {
        if (filePath.toLowerCase().endsWith('.pdf')) {
          set((s) => ({
            localFilesCache: { ...s.localFilesCache, [filePath]: '__ALLOY_PDF_BINARY__' },
          }));
        } else {
          const text = await window.alloy.fs.readFile(wp, filePath);
          set((s) => ({
            localFilesCache: { ...s.localFilesCache, [filePath]: text },
          }));
        }
      }
    }
    set((s) => ({
      openTabs: s.openTabs.includes(filePath) ? s.openTabs : [...s.openTabs, filePath],
      activeFilePath: filePath,
      activeExtensionDetail: null,
      showRestClient: false,
      pendingDiff: null,
    }));
  },

  closeTab: (filePath) => {
    set((s) => {
      const nextTabs = s.openTabs.filter((t) => t !== filePath);
      const nextActive =
        s.activeFilePath === filePath ? nextTabs[nextTabs.length - 1] || null : s.activeFilePath;
      return { openTabs: nextTabs, activeFilePath: nextActive };
    });
  },

  updateFileContentLocal: (filePath, content) => {
    const wp = get().workspacePath;
    if (wp) {
      set((s) => ({
        localFilesCache: { ...s.localFilesCache, [filePath]: content },
        dirtyFiles: { ...s.dirtyFiles, [filePath]: true },
      }));
      return;
    }
    set((s) => ({
      projects: s.projects.map((p) =>
        p.id !== s.activeProjectId
          ? p
          : {
              ...p,
              files: p.files.map((f) =>
                f.path === filePath ? { ...f, content, updatedAt: new Date().toISOString() } : f
              ),
            }
      ),
      dirtyFiles: { ...s.dirtyFiles, [filePath]: true },
    }));
  },

  saveFile: async (filePath) => {
    const state = get();
    const wp = state.workspacePath;
    const recordSnapshot = (
      prevHistory: Record<string, FileHistoryEntry[]>,
      content: string,
      label = 'Dosya Kaydedildi'
    ): Record<string, FileHistoryEntry[]> => {
      const list = prevHistory[filePath] || [];
      if (list[0]?.content === content) return prevHistory;
      const entry: FileHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        label,
        content,
      };
      return {
        ...prevHistory,
        [filePath]: [entry, ...list].slice(0, 20),
      };
    };

    if (wp && window.alloy) {
      const content = state.localFilesCache[filePath] ?? '';
      await window.alloy.fs.writeFile(wp, filePath, content);
      set((s) => {
        const nextDirty = { ...s.dirtyFiles };
        delete nextDirty[filePath];
        return {
          dirtyFiles: nextDirty,
          localHistory: recordSnapshot(s.localHistory, content),
        };
      });
      await get().refreshGitState();
      get().showToast(`Diske kaydedildi: ${filePath}`);
      return;
    }

    const project = state.projects.find((p) => p.id === state.activeProjectId);
    const file = project?.files.find((f) => f.path === filePath);
    if (!project || !file) return;
    const { project: updated } = await apiRequest<{ project: Project }>(
      `/api/projects/${project.id}/files`,
      {
        method: 'PUT',
        body: JSON.stringify({ files: [{ path: file.path, content: file.content }] }),
      }
    );
    set((s) => {
      const nextDirty = { ...s.dirtyFiles };
      delete nextDirty[filePath];
      return {
        projects: s.projects.map((p) => (p.id === updated.id ? updated : p)),
        dirtyFiles: nextDirty,
        localHistory: recordSnapshot(s.localHistory, file.content),
      };
    });
    get().showToast(`Kaydedildi: ${filePath}`);
  },

  saveAllFiles: async () => {
    const dirtyPaths = Object.keys(get().dirtyFiles).filter((p) => get().dirtyFiles[p]);
    if (dirtyPaths.length === 0) {
      get().showToast('Tüm dosyalar zaten güncel.');
      return;
    }
    for (const p of dirtyPaths) {
      await get().saveFile(p);
    }
  },

  revertActiveFile: async () => {
    const active = get().activeFilePath;
    if (!active) return;
    const wp = get().workspacePath;
    if (wp && window.alloy) {
      const diskContent = await window.alloy.fs.readFile(wp, active);
      set((s) => {
        const nextDirty = { ...s.dirtyFiles };
        delete nextDirty[active];
        return {
          localFilesCache: { ...s.localFilesCache, [active]: diskContent },
          dirtyFiles: nextDirty,
        };
      });
      get().showToast(`Diskten geri yüklendi: ${active}`);
      return;
    }
    const hist = get().localHistory[active]?.[0];
    if (hist) {
      get().restoreFileHistory(active, hist.content);
    }
  },

  createUntitledFile: async () => {
    const existing = new Set([
      ...get().openTabs,
      ...Object.keys(get().localFilesCache),
    ]);
    let idx = 1;
    let candidate = `untitled-${idx}.ts`;
    while (existing.has(candidate)) {
      idx += 1;
      candidate = `untitled-${idx}.ts`;
    }
    await get().createFile(candidate, `// ${candidate} — Alloy IDE\n`);
  },

  openExternalFileDialog: async () => {
    if (!window.alloy?.fs.openFileDialog) {
      await get().openLocalFolderDialog();
      return;
    }
    const res = await window.alloy.fs.openFileDialog();
    if (!res) return;
    const wp = get().workspacePath;
    if (!wp) {
      await get().openLocalFolder(res.dirPath);
      await get().openFile(res.fileName);
      return;
    }
    const normWp = wp.replace(/\\/g, '/').replace(/\/$/, '');
    const normFull = res.fullPath.replace(/\\/g, '/');
    const rel = normFull.startsWith(normWp + '/')
      ? normFull.slice(normWp.length + 1)
      : res.fileName;
    set((s) => ({
      localFilesCache: { ...s.localFilesCache, [rel]: res.content },
      openTabs: s.openTabs.includes(rel) ? s.openTabs : [...s.openTabs, rel],
      activeFilePath: rel,
    }));
  },

  saveActiveFileAs: async () => {
    const active = get().activeFilePath;
    if (!active) return;
    const wp = get().workspacePath;
    const cloudProj = get().projects.find((p) => p.id === get().activeProjectId);
    const content = wp
      ? get().localFilesCache[active] ?? ''
      : cloudProj?.files.find((f) => f.path === active)?.content ?? '';

    if (window.alloy?.fs.saveFileDialog) {
      const savedPath = await window.alloy.fs.saveFileDialog(active, content);
      if (savedPath) {
        get().showToast(`Farklı kaydedildi: ${savedPath}`);
      }
      return;
    }
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = active.split('/').pop() || 'file.txt';
    a.click();
    URL.revokeObjectURL(url);
  },

  replaceInFiles: async (search, replaceWith) => {
    if (!search) return 0;
    let totalReplaced = 0;
    const wp = get().workspacePath;

    if (wp && window.alloy) {
      const hits = await window.alloy.fs.searchInFolder(wp, search);
      const uniqueFiles = Array.from(new Set(hits.map((h) => h.relativePath)));
      for (const rel of uniqueFiles) {
        const text =
          get().localFilesCache[rel] ?? (await window.alloy.fs.readFile(wp, rel));
        if (!text.includes(search)) continue;
        const count = text.split(search).length - 1;
        const nextText = text.split(search).join(replaceWith);
        await window.alloy.fs.writeFile(wp, rel, nextText);
        totalReplaced += count;
        set((s) => ({
          localFilesCache: { ...s.localFilesCache, [rel]: nextText },
        }));
      }
      if (totalReplaced > 0) {
        await get().refreshGitState();
      }
      get().showToast(`${totalReplaced} eşleşme değiştirildi.`);
      return totalReplaced;
    }

    const proj = get().projects.find((p) => p.id === get().activeProjectId);
    if (!proj) return 0;
    const modifiedFiles: Array<{ path: string; content: string }> = [];
    for (const f of proj.files) {
      if (f.content.includes(search)) {
        const count = f.content.split(search).length - 1;
        totalReplaced += count;
        modifiedFiles.push({
          path: f.path,
          content: f.content.split(search).join(replaceWith),
        });
      }
    }
    if (modifiedFiles.length > 0) {
      const { project: updated } = await apiRequest<{ project: Project }>(
        `/api/projects/${proj.id}/files`,
        {
          method: 'PUT',
          body: JSON.stringify({ files: modifiedFiles }),
        }
      );
      set((s) => ({
        projects: s.projects.map((p) => (p.id === updated.id ? updated : p)),
      }));
    }
    get().showToast(`${totalReplaced} eşleşme değiştirildi.`);
    return totalReplaced;
  },

  restoreFileHistory: (filePath, content) => {
    get().updateFileContentLocal(filePath, content);
    get().showToast(`Geçmiş sürüm editöre yüklendi: ${filePath}`);
  },

  createFile: async (filePath, content = '') => {
    const clean = filePath.replace(/^\/+/, '').trim();
    if (!clean) return;
    const wp = get().workspacePath;
    if (wp && window.alloy) {
      await window.alloy.fs.writeFile(wp, clean, content);
      await get().refreshLocalTree();
      set((s) => ({
        localFilesCache: { ...s.localFilesCache, [clean]: content },
        openTabs: s.openTabs.includes(clean) ? s.openTabs : [...s.openTabs, clean],
        activeFilePath: clean,
      }));
      get().showToast(`Oluşturuldu: ${clean}`);
      return;
    }

    const project = get().projects.find((p) => p.id === get().activeProjectId);
    if (!project) return;
    const { project: updated } = await apiRequest<{ project: Project }>(
      `/api/projects/${project.id}/files`,
      {
        method: 'PUT',
        body: JSON.stringify({ files: [{ path: clean, content, action: 'create' }] }),
      }
    );
    set((s) => ({
      projects: s.projects.map((p) => (p.id === updated.id ? updated : p)),
      openTabs: s.openTabs.includes(clean) ? s.openTabs : [...s.openTabs, clean],
      activeFilePath: clean,
    }));
  },

  deleteFile: async (filePath) => {
    const wp = get().workspacePath;
    if (wp && window.alloy) {
      await window.alloy.fs.deletePath(wp, filePath);
      await get().refreshLocalTree();
      set((s) => {
        const nextTabs = s.openTabs.filter((t) => t !== filePath);
        return {
          openTabs: nextTabs,
          activeFilePath:
            s.activeFilePath === filePath ? nextTabs[nextTabs.length - 1] || null : s.activeFilePath,
        };
      });
      return;
    }

    const project = get().projects.find((p) => p.id === get().activeProjectId);
    if (!project) return;
    const { project: updated } = await apiRequest<{ project: Project }>(
      `/api/projects/${project.id}/files?path=${encodeURIComponent(filePath)}`,
      { method: 'DELETE' }
    );
    set((s) => {
      const nextTabs = s.openTabs.filter((t) => t !== filePath);
      return {
        projects: s.projects.map((p) => (p.id === updated.id ? updated : p)),
        openTabs: nextTabs,
        activeFilePath:
          s.activeFilePath === filePath ? nextTabs[nextTabs.length - 1] || null : s.activeFilePath,
      };
    });
  },

  setPendingDiff: (proposal) => set({ pendingDiff: proposal }),

  dismissProposal: (filePath) =>
    set((s) => ({
      pendingProposals: s.pendingProposals.filter((p) => p.path !== filePath),
      pendingDiff: s.pendingDiff?.path === filePath ? null : s.pendingDiff,
    })),

  applyProposals: async (proposals) => {
    if (proposals.length === 0) return;
    const wp = get().workspacePath;

    if (wp && window.alloy) {
      await window.alloy.checkpoints.create(
        wp,
        `AI Düzenlemesi (${proposals.map((p) => p.path).join(', ')})`,
        proposals.map((p) => p.path)
      );
      for (const prop of proposals) {
        if (prop.action === 'delete') {
          await window.alloy.fs.deletePath(wp, prop.path);
        } else {
          await window.alloy.fs.writeFile(wp, prop.path, prop.content);
        }
      }
      const chks = await window.alloy.checkpoints.list(wp);
      await get().refreshLocalTree();
      const nextCache = { ...get().localFilesCache };
      for (const prop of proposals) {
        if (prop.action === 'delete') delete nextCache[prop.path];
        else nextCache[prop.path] = prop.content;
      }
      const firstChanged = proposals.find((p) => p.action !== 'delete')?.path;
      const appliedPaths = new Set(proposals.map((p) => p.path));
      set((s) => ({
        localFilesCache: nextCache,
        checkpoints: chks,
        pendingDiff: null,
        pendingProposals: s.pendingProposals.filter((p) => !appliedPaths.has(p.path)),
        openTabs:
          firstChanged && !s.openTabs.includes(firstChanged)
            ? [...s.openTabs, firstChanged]
            : s.openTabs,
        activeFilePath: firstChanged || s.activeFilePath,
      }));
      get().showToast(`${proposals.length} değişiklik diske uygulandı (Shadow Checkpoint alındı).`);
      return;
    }

    const project = get().projects.find((p) => p.id === get().activeProjectId);
    if (!project) return;
    const { project: updated } = await apiRequest<{ project: Project }>(
      `/api/projects/${project.id}/files`,
      {
        method: 'PUT',
        body: JSON.stringify({ files: proposals }),
      }
    );
    const firstChanged = proposals.find((p) => p.action !== 'delete')?.path;
    const appliedPaths = new Set(proposals.map((p) => p.path));
    set((s) => ({
      projects: s.projects.map((p) => (p.id === updated.id ? updated : p)),
      pendingDiff: null,
      pendingProposals: s.pendingProposals.filter((p) => !appliedPaths.has(p.path)),
      openTabs:
        firstChanged && !s.openTabs.includes(firstChanged)
          ? [...s.openTabs, firstChanged]
          : s.openTabs,
      activeFilePath: firstChanged || s.activeFilePath,
    }));
    get().showToast(`${proposals.length} dosya değişikliği uygulandı!`);
  },

  exportProjectZip: async () => {
    const project = get().projects.find((p) => p.id === get().activeProjectId);
    if (!project) return;
    const zip = new JSZip();
    for (const file of project.files) zip.file(file.path, file.content);
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.zip`;
    a.click();
    URL.revokeObjectURL(url);
    get().showToast('Proje ZIP olarak indirildi.');
  },

  addConsoleLog: (entry) =>
    set((s) => ({
      consoleLogs: [
        ...s.consoleLogs.slice(-150),
        {
          ...entry,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          time: new Date().toLocaleTimeString('tr-TR'),
        },
      ],
    })),

  clearConsoleLogs: () => set({ consoleLogs: [] }),

  setModelSelection: (provider, model, blueprintId = null) =>
    set({
      selectedProvider: provider,
      selectedModel: model,
      selectedBlueprintId: blueprintId,
    }),

  setThinkingEffort: (thinkingEffort) => set({ thinkingEffort }),

  createAgentSession: (worktreePath) => {
    const count = get().agentSessions.length + 1;
    const id = `agent-${Date.now()}`;
    const newSession: AgentSession = {
      id,
      title: worktreePath ? `Worktree #${count}` : `Agent ${count}`,
      worktreePath,
      messages: [WELCOME_MESSAGE],
    };
    set((s) => ({
      agentSessions: [...s.agentSessions, newSession],
      activeSessionId: id,
      messages: newSession.messages,
    }));
  },

  selectAgentSession: (sessionId) => {
    const found = get().agentSessions.find((s) => s.id === sessionId);
    if (!found) return;
    set({ activeSessionId: sessionId, messages: found.messages });
  },

  closeAgentSession: (sessionId) => {
    const sessions = get().agentSessions;
    if (sessions.length <= 1) return;
    const remaining = sessions.filter((s) => s.id !== sessionId);
    const nextActive =
      get().activeSessionId === sessionId ? remaining[remaining.length - 1] : remaining.find((s) => s.id === get().activeSessionId) || remaining[0];
    set({
      agentSessions: remaining,
      activeSessionId: nextActive.id,
      messages: nextActive.messages,
    });
  },

  createWebChat: () => {
    const s = get();
    const id = `wchat-${Date.now()}`;
    const newChat: WebChatSession = {
      id,
      title: 'Yeni Sohbet',
      provider: s.selectedProvider,
      model: s.selectedModel,
      updatedAt: new Date().toISOString(),
      messages: [WELCOME_MESSAGE],
    };
    const nextChats = [newChat, ...s.webChats];
    saveWebChats(nextChats);
    set({
      webChats: nextChats,
      activeWebChatId: id,
      messages: newChat.messages,
    });
  },

  selectWebChat: (chatId) => {
    const found = get().webChats.find((c) => c.id === chatId);
    if (!found) return;
    set({
      activeWebChatId: chatId,
      messages: found.messages,
      selectedProvider: found.provider,
      selectedModel: found.model,
    });
  },

  deleteWebChat: (chatId) => {
    const s = get();
    const filtered = s.webChats.filter((c) => c.id !== chatId);
    const nextChats =
      filtered.length > 0 ? filtered : [createInitialWebChat(WELCOME_MESSAGE)];
    const nextActive =
      s.activeWebChatId === chatId
        ? nextChats[0]
        : nextChats.find((c) => c.id === s.activeWebChatId) || nextChats[0];
    saveWebChats(nextChats);
    set({
      webChats: nextChats,
      activeWebChatId: nextActive.id,
      messages: nextActive.messages,
    });
  },

  clearChat: () =>
    set((s) => {
      const nextWebChats = s.webChats.map((wc) =>
        wc.id === s.activeWebChatId
          ? { ...wc, messages: [], updatedAt: new Date().toISOString() }
          : wc
      );
      saveWebChats(nextWebChats);
      return {
        messages: [],
        agentSessions: s.agentSessions.map((sess) =>
          sess.id === s.activeSessionId ? { ...sess, messages: [] } : sess
        ),
        webChats: nextWebChats,
      };
    }),

  sendChat: async (prompt, attachedPaths, allowCodeEdits) => {
    const state = get();
    if (!state.user) {
      await get().enterDemo();
    }
    const freshState = get();
    const filesContext: ProjectFile[] = [];

    if (freshState.workspacePath && window.alloy) {
      for (const p of attachedPaths) {
        let content = freshState.localFilesCache[p];
        if (content === undefined) {
          try {
            content = await window.alloy.fs.readFile(freshState.workspacePath, p);
          } catch {
            content = '';
          }
        }
        if (content !== undefined) {
          filesContext.push({
            path: p,
            content,
            language: detectLanguageFromPath(p),
            updatedAt: new Date().toISOString(),
          });
        }
      }
    } else {
      const project = freshState.projects.find((p) => p.id === freshState.activeProjectId);
      if (project) {
        filesContext.push(...project.files.filter((f) => attachedPaths.includes(f.path)));
      }
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
      createdAt: new Date().toISOString(),
    };
    const assistantId = `a-${Date.now() + 1}`;
    const placeholder: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      provider: freshState.selectedProvider,
      model: freshState.selectedModel,
      thinkingEffort: freshState.thinkingEffort,
      blueprintName: freshState.blueprints.find((b) => b.id === freshState.selectedBlueprintId)?.name,
      createdAt: new Date().toISOString(),
    };

    const history = freshState.messages
      .filter((m) => m.id !== 'welcome-msg' && m.content)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    const updateMsgs = (updater: (prev: ChatMessage[]) => ChatMessage[]) => {
      set((s) => {
        const nextMsgs = updater(s.messages);
        const cleanTitle = prompt.trim().replace(/\s+/g, ' ').slice(0, 42) || 'Yeni Sohbet';
        const nextWebChats = s.webChats.map((wc) =>
          wc.id === s.activeWebChatId
            ? {
                ...wc,
                title: wc.title === 'Yeni Sohbet' ? cleanTitle : wc.title,
                provider: s.selectedProvider,
                model: s.selectedModel,
                updatedAt: new Date().toISOString(),
                messages: nextMsgs,
              }
            : wc
        );
        saveWebChats(nextWebChats);
        return {
          messages: nextMsgs,
          agentSessions: s.agentSessions.map((sess) =>
            sess.id === s.activeSessionId ? { ...sess, messages: nextMsgs } : sess
          ),
          webChats: nextWebChats,
        };
      });
    };

    updateMsgs((prev) => [...prev, userMsg, placeholder]);
    set({ aiStreaming: true });

    try {
      await streamPost(
        '/api/ai/chat',
        {
          prompt,
          provider: freshState.selectedProvider,
          model: freshState.selectedModel,
          thinkingEffort: freshState.thinkingEffort,
          blueprintId: freshState.selectedBlueprintId,
          history,
          files: filesContext,
          allowCodeEdits,
          userKeys: freshState.apiKeys,
        },
        (event, data) => {
          if (event === 'meta') {
            updateMsgs((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      provider: data.provider as ProviderId,
                      model: data.model as string,
                      blueprintName: data.blueprintName as string | undefined,
                      mode: data.mode as ChatMessage['mode'],
                    }
                  : m
              )
            );
          } else if (event === 'delta') {
            const chunk = String(data.chunk || '');
            updateMsgs((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + chunk } : m
              )
            );
          } else if (event === 'done') {
            const proposals = (data.proposedChanges as FileChangeProposal[]) || [];
            updateMsgs((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: String(data.content || m.content),
                      mode: data.mode as ChatMessage['mode'],
                      latencyMs: Number(data.latencyMs || 0),
                      tokens: Number(data.tokens || 0),
                      costCredits: Number(data.costCredits || 0),
                      citations: (data.citations as string[]) || [],
                      proposedChanges: proposals,
                      suggestedCommands: (data.suggestedCommands as string[]) || [],
                    }
                  : m
              )
            );
            set((s) => ({
              pendingProposals:
                proposals.length > 0
                  ? [
                      ...s.pendingProposals.filter(
                        (old) => !proposals.some((np) => np.path === old.path)
                      ),
                      ...proposals,
                    ]
                  : s.pendingProposals,
              user: s.user
                ? {
                    ...s.user,
                    credits: Number(data.creditsRemaining ?? s.user.credits),
                    windowCreditsRemaining: Number(
                      data.windowCreditsRemaining ?? s.user.windowCreditsRemaining
                    ),
                  }
                : null,
            }));
          } else if (event === 'error') {
            throw new Error(String(data.error || 'AI yanıt hatası'));
          }
        }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Bilinmeyen hata';
      updateMsgs((prev) =>
        prev.map((m) => (m.id === assistantId ? { ...m, content: `**Hata:** ${msg}` } : m))
      );
    } finally {
      set({ aiStreaming: false });
    }
  },

  stopAutonomousAgent: () => {
    set({ agentAbortFlag: true });
    get().showToast('Otonom ajan döngüsü durduruluyor...');
  },

  runWorkspaceLspCheck: async () => {
    const wp = get().workspacePath;
    if (!wp || !window.alloy?.lsp.diagnostics) {
      get().showToast(
        'Proje çapında LSP/TSC analizi Electron Masaüstü IDE içinde yerel klasör açıkken çalışır.'
      );
      return;
    }
    set({ lspRunning: true });
    try {
      const res = await window.alloy.lsp.diagnostics(wp);
      set({
        problems: res.problems,
        lspToolName: res.tool,
      });
      if (res.problems.length === 0) {
        get().showToast(
          res.rawSummary || `Proje analizi (${res.tool}): 0 hata (${res.durationMs}ms)`
        );
      } else {
        set({ showTerminal: true, bottomTab: 'problems' });
        get().showToast(
          `Proje analizi (${res.tool}): ${res.problems.length} sorun bulundu.`
        );
      }
    } catch (err) {
      get().showToast(
        err instanceof Error ? err.message : 'LSP analizi çalıştırılamadı.'
      );
    } finally {
      set({ lspRunning: false });
    }
  },

  runAutonomousAgent: async (goal, maxSteps = 6) => {
    const cleanGoal = goal.trim();
    if (!cleanGoal || get().agentLoopRunning) return;
    if (!get().user) {
      await get().enterDemo();
    }

    const userMsg: ChatMessage = {
      id: `u-auto-${Date.now()}`,
      role: 'user',
      content: cleanGoal,
      createdAt: new Date().toISOString(),
    };

    const appendMsg = (msg: ChatMessage) => {
      set((s) => {
        const nextMsgs = [...s.messages, msg];
        return {
          messages: nextMsgs,
          agentSessions: s.agentSessions.map((sess) =>
            sess.id === s.activeSessionId ? { ...sess, messages: nextMsgs } : sess
          ),
        };
      });
    };

    appendMsg(userMsg);
    set({
      agentLoopRunning: true,
      agentAbortFlag: false,
      agentLoopSteps: [],
    });

    let checkpointCreated = false;
    let didEdit = false;
    let finalMode: ExecutionMode = 'sandbox';
    const historyTraces: AgentStepTrace[] = [];

    try {
      for (let stepIdx = 0; stepIdx < maxSteps; stepIdx++) {
        if (get().agentAbortFlag) {
          appendMsg({
            id: `a-stop-${Date.now()}`,
            role: 'assistant',
            provider: get().selectedProvider,
            model: get().selectedModel,
            mode: finalMode,
            content: 'Otonom ajan döngüsü kullanıcı tarafından durduruldu.',
            createdAt: new Date().toISOString(),
          });
          break;
        }

        const fresh = get();
        const activeProj = fresh.projects.find((p) => p.id === fresh.activeProjectId);
        const workspaceFiles = fresh.workspacePath
          ? flattenWorkspacePaths(fresh.localTree, 100)
          : (activeProj?.files || []).map((f) => f.path);

        const stepRes = await apiRequest<{
          thought: string;
          tool: AgentToolName;
          args: Record<string, string>;
          mode: ExecutionMode;
          provider: ProviderId;
          model: string;
          latencyMs: number;
          creditsRemaining: number;
          windowCreditsRemaining: number;
        }>('/api/ai/agent-step', {
          method: 'POST',
          body: JSON.stringify({
            goal: cleanGoal,
            provider: fresh.selectedProvider,
            model: fresh.selectedModel,
            thinkingEffort: fresh.thinkingEffort,
            blueprintId: fresh.selectedBlueprintId,
            workspaceFiles,
            stepHistory: historyTraces,
            userKeys: fresh.apiKeys,
          }),
        });

        finalMode = stepRes.mode;
        set((s) => ({
          user: s.user
            ? {
                ...s.user,
                credits: Number(stepRes.creditsRemaining ?? s.user.credits),
                windowCreditsRemaining: Number(
                  stepRes.windowCreditsRemaining ?? s.user.windowCreditsRemaining
                ),
              }
            : null,
        }));

        if (stepRes.tool === 'finish') {
          const finishTrace: AgentStepTrace = {
            step: stepIdx + 1,
            thought: stepRes.thought,
            tool: 'finish',
            args: stepRes.args,
            status: 'ok',
            output: stepRes.args.summary || 'Görev tamamlandı.',
            latencyMs: stepRes.latencyMs,
            mode: stepRes.mode,
          };
          historyTraces.push(finishTrace);
          set({ agentLoopSteps: [...historyTraces] });

          appendMsg({
            id: `a-auto-${Date.now()}`,
            role: 'assistant',
            provider: stepRes.provider,
            model: stepRes.model,
            thinkingEffort: get().thinkingEffort,
            mode: stepRes.mode,
            content: stepRes.args.summary || stepRes.thought,
            createdAt: new Date().toISOString(),
          });
          break;
        }

        const runningTrace: AgentStepTrace = {
          step: stepIdx + 1,
          thought: stepRes.thought,
          tool: stepRes.tool,
          args: stepRes.args,
          status: 'running',
          output: 'Çalıştırılıyor...',
          latencyMs: stepRes.latencyMs,
          mode: stepRes.mode,
        };
        set({ agentLoopSteps: [...historyTraces, runningTrace] });

        const execResult = await executeAgentTool(stepRes.tool, stepRes.args, {
          workspacePath: fresh.workspacePath,
          localTree: fresh.localTree,
          localFilesCache: fresh.localFilesCache,
          cloudFiles: activeProj?.files || [],
          checkpointCreated,
          onCheckpointCreated: () => {
            checkpointCreated = true;
          },
          onCacheUpdate: (p, content) => {
            set((s) => ({
              localFilesCache: { ...s.localFilesCache, [p]: content },
            }));
          },
          onOpenFile: (p) => get().openFile(p),
          onRefreshTreeAndGit: async () => {
            await Promise.all([get().refreshLocalTree(), get().refreshGitState()]);
          },
          onUpdateCloudFile: async (p, content) => {
            get().updateFileContentLocal(p, content);
            await get().saveFile(p);
          },
        });

        if (stepRes.tool === 'edit_file' && execResult.status === 'ok') {
          didEdit = true;
        }

        const doneTrace: AgentStepTrace = {
          ...runningTrace,
          status: execResult.status,
          output: execResult.output,
          exitCode: execResult.exitCode,
        };
        historyTraces.push(doneTrace);
        set({ agentLoopSteps: [...historyTraces] });

        if (stepIdx === maxSteps - 1) {
          appendMsg({
            id: `a-max-${Date.now()}`,
            role: 'assistant',
            provider: stepRes.provider,
            model: stepRes.model,
            mode: stepRes.mode,
            content: `Maksimum otonom adım sınırına (${maxSteps}) ulaşıldı. Yukarıdaki adım izinden tüm araç çıktılarını inceleyebilirsin.`,
            createdAt: new Date().toISOString(),
          });
        }
      }

      if (didEdit && get().workspacePath) {
        await get().runWorkspaceLspCheck();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Otonom ajan hatası';
      appendMsg({
        id: `a-err-${Date.now()}`,
        role: 'assistant',
        provider: get().selectedProvider,
        model: get().selectedModel,
        mode: finalMode,
        content: `**Otonom Döngü Hatası:** ${msg}`,
        createdAt: new Date().toISOString(),
      });
    } finally {
      set({ agentLoopRunning: false, agentAbortFlag: false });
    }
  },

  runPipeline: async (goal, steps, attachedPaths) => {
    const state = get();
    const filesContext: ProjectFile[] = [];
    if (state.workspacePath && window.alloy) {
      for (const p of attachedPaths.slice(0, 6)) {
        const content = state.localFilesCache[p];
        if (content !== undefined) {
          filesContext.push({
            path: p,
            content,
            language: detectLanguageFromPath(p),
            updatedAt: new Date().toISOString(),
          });
        }
      }
    } else {
      const project = state.projects.find((p) => p.id === state.activeProjectId);
      if (project) {
        filesContext.push(...project.files.filter((f) => attachedPaths.includes(f.path)));
      }
    }

    set({
      pipelineRunning: true,
      pipelineStepsState: steps.map((st) => ({
        stepId: st.id,
        title: st.title,
        role: st.role,
        provider: st.provider,
        model: st.model,
        status: 'pending',
        content: '',
        proposedChanges: [],
      })),
    });

    try {
      await streamPost(
        '/api/ai/pipeline',
        {
          goal,
          steps,
          thinkingEffort: state.thinkingEffort,
          files: filesContext,
          userKeys: state.apiKeys,
        },
        (event, data) => {
          if (event === 'step_start') {
            const stepId = String(data.stepId);
            set((s) => ({
              pipelineStepsState: s.pipelineStepsState.map((st) =>
                st.stepId === stepId
                  ? { ...st, status: 'running', mode: String(data.mode || 'sandbox') }
                  : st
              ),
            }));
          } else if (event === 'step_delta') {
            const stepId = String(data.stepId);
            const chunk = String(data.chunk || '');
            set((s) => ({
              pipelineStepsState: s.pipelineStepsState.map((st) =>
                st.stepId === stepId ? { ...st, content: st.content + chunk } : st
              ),
            }));
          } else if (event === 'step_done') {
            const stepId = String(data.stepId);
            const proposals = (data.proposedChanges as FileChangeProposal[]) || [];
            set((s) => ({
              pipelineStepsState: s.pipelineStepsState.map((st) =>
                st.stepId === stepId
                  ? {
                      ...st,
                      status: 'done',
                      content: String(data.content || st.content),
                      mode: String(data.mode || st.mode),
                      latencyMs: Number(data.latencyMs || 0),
                      tokens: Number(data.tokens || 0),
                      proposedChanges: proposals,
                    }
                  : st
              ),
              pendingProposals:
                proposals.length > 0 ? [...s.pendingProposals, ...proposals] : s.pendingProposals,
            }));
          } else if (event === 'pipeline_done') {
            set((s) => ({
              user: s.user
                ? {
                    ...s.user,
                    credits: Number(data.creditsRemaining ?? s.user.credits),
                    windowCreditsRemaining: Number(
                      data.windowCreditsRemaining ?? s.user.windowCreditsRemaining
                    ),
                  }
                : null,
            }));
            get().showToast('Synapse Multi-AI Pipeline tamamlandı!');
          } else if (event === 'error') {
            throw new Error(String(data.error || 'Pipeline hatası'));
          }
        }
      );
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Pipeline hatası');
    } finally {
      set({ pipelineRunning: false });
    }
  },

  runArena: async (prompt, slots, attachedPaths) => {
    const state = get();
    const filesContext: ProjectFile[] = [];
    if (state.workspacePath) {
      for (const p of attachedPaths.slice(0, 6)) {
        const content = state.localFilesCache[p];
        if (content !== undefined) {
          filesContext.push({
            path: p,
            content,
            language: detectLanguageFromPath(p),
            updatedAt: new Date().toISOString(),
          });
        }
      }
    } else {
      const project = state.projects.find((p) => p.id === state.activeProjectId);
      if (project) {
        filesContext.push(...project.files.filter((f) => attachedPaths.includes(f.path)));
      }
    }

    set({ arenaRunning: true, arenaResults: [] });
    try {
      const res = await apiRequest<{
        results: ArenaResult[];
        creditsRemaining: number;
        windowCreditsRemaining: number;
      }>('/api/ai/arena', {
        method: 'POST',
        body: JSON.stringify({
          prompt,
          slots,
          thinkingEffort: state.thinkingEffort,
          files: filesContext,
          allowCodeEdits: true,
          userKeys: state.apiKeys,
        }),
      });
      set((s) => ({
        arenaResults: res.results,
        user: s.user
          ? {
              ...s.user,
              credits: res.creditsRemaining,
              windowCreditsRemaining: res.windowCreditsRemaining,
            }
          : null,
      }));
    } catch (err) {
      get().showToast(err instanceof Error ? err.message : 'Arena hatası');
    } finally {
      set({ arenaRunning: false });
    }
  },

  saveBlueprint: async (bp) => {
    const { blueprint } = await apiRequest<{ blueprint: CustomModelBlueprint }>(
      '/api/studio/blueprints',
      {
        method: 'POST',
        body: JSON.stringify(bp),
      }
    );
    set((s) => {
      const exists = s.blueprints.some((b) => b.id === blueprint.id);
      return {
        blueprints: exists
          ? s.blueprints.map((b) => (b.id === blueprint.id ? blueprint : b))
          : [blueprint, ...s.blueprints],
        selectedProvider: blueprint.baseProvider,
        selectedModel: blueprint.baseModel,
        selectedBlueprintId: blueprint.id,
      };
    });
    get().showToast(`Özel model kaydedildi: ${blueprint.name}`);
  },

  deleteBlueprint: async (id) => {
    await apiRequest(`/api/studio/blueprints/${id}`, { method: 'DELETE' });
    set((s) => ({
      blueprints: s.blueprints.filter((b) => b.id !== id),
      selectedBlueprintId: s.selectedBlueprintId === id ? null : s.selectedBlueprintId,
    }));
    get().showToast('Özel model silindi.');
  },

  createAutomation: async (job) => {
    if (!get().user) await get().enterDemo();
    const { automation } = await apiRequest<{ automation: AutomationJob }>(
      '/api/billing/automations',
      {
        method: 'POST',
        body: JSON.stringify(job),
      }
    );
    set((s) => ({ automations: [automation, ...s.automations] }));
    get().showToast(`Otomasyon oluşturuldu: ${automation.name}`);
  },

  runAutomationNow: async (id) => {
    const { automation } = await apiRequest<{ automation: AutomationJob }>(
      `/api/billing/automations/${id}/run`,
      { method: 'POST' }
    );
    set((s) => ({
      automations: s.automations.map((a) => (a.id === id ? automation : a)),
    }));
    get().showToast(`Otomasyon çalıştırıldı: ${automation.name}`);
  },

  deleteAutomation: async (id) => {
    await apiRequest(`/api/billing/automations/${id}`, { method: 'DELETE' });
    set((s) => ({
      automations: s.automations.filter((a) => a.id !== id),
    }));
    get().showToast('Otomasyon silindi.');
  },
}));
