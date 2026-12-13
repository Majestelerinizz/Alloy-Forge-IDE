export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'xai'
  | 'perplexity'
  | 'deepseek'
  | 'qwen'
  | 'kimi'
  | 'glm'
  | 'openrouter';

export type PlanTier = 'free' | 'pro' | 'super' | 'ultra' | 'enterprise';
export type BillingCycle = 'monthly' | 'yearly';
export type ThinkingEffort = 'low' | 'medium' | 'high';

export interface ModelInfo {
  id: string;
  provider: ProviderId;
  name: string;
  badge: string;
  region: 'us' | 'cn' | 'router';
  contextWindow: string;
  inputCostPer1M: number;
  outputCostPer1M: number;
  creditMultiplier: number;
  supportsThinking: boolean;
  effortMultipliers: {
    low: number;
    medium: number;
    high: number;
  };
  description: string;
  capabilities: string[];
}

export interface ProviderStatus {
  id: ProviderId;
  name: string;
  company: string;
  region: 'us' | 'cn' | 'router';
  color: string;
  configured: boolean;
  viaOpenRouter: boolean;
  consoleUrl: string;
  docsHint: string;
  models: ModelInfo[];
}

export interface PlanSpec {
  id: PlanTier;
  name: string;
  badge: string;
  tagline: string;
  monthlyPrice: number;
  yearlyMonthlyPrice: number;
  yearlyTotal: number;
  creditsPerMonth: number;
  windowCredits5h: number;
  maxParallelAgents: number;
  cloudAgents: boolean;
  automations: boolean;
  features: string[];
}

export interface BlueprintCapabilities {
  readFiles: boolean;
  editFiles: boolean;
  webSearch: boolean;
  codeReview: boolean;
}

export interface CustomModelBlueprint {
  id: string;
  userId: string;
  name: string;
  tagline: string;
  baseProvider: ProviderId;
  baseModel: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  color: string;
  icon: string;
  capabilities: BlueprintCapabilities;
  isPublic: boolean;
  authorName: string;
  createdAt: string;
}

export interface PipelineStep {
  id: string;
  title: string;
  role: string;
  provider: ProviderId;
  model: string;
  blueprintId?: string;
  instruction: string;
}

export interface PipelinePreset {
  id: string;
  userId: string;
  name: string;
  description: string;
  steps: PipelineStep[];
  isDefault?: boolean;
}

export type ProjectTemplate =
  | 'saas-web'
  | 'react-playground'
  | 'api-starter'
  | 'blank';

export interface ProjectFile {
  path: string;
  content: string;
  language: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  template: ProjectTemplate;
  description: string;
  files: ProjectFile[];
  createdAt: string;
  updatedAt: string;
}

export interface ModelUsageStat {
  requests: number;
  credits: number;
  tokens: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  plan: PlanTier;
  billingCycle: BillingCycle;
  credits: number;
  maxCredits: number;
  windowCreditsRemaining: number;
  windowCreditsMax: number;
  windowResetAt: string;
  totalTokensUsed: number;
  usageByModel: Record<string, ModelUsageStat>;
  createdAt: string;
}

export interface AutomationJob {
  id: string;
  userId: string;
  name: string;
  schedule: string;
  prompt: string;
  provider: ProviderId;
  model: string;
  enabled: boolean;
  lastRunAt?: string;
  lastSummary?: string;
  createdAt: string;
}

export interface FileChangeProposal {
  path: string;
  action: 'create' | 'update' | 'delete';
  content: string;
  summary?: string;
}

export type ExecutionMode = 'live' | 'openrouter' | 'sandbox';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  provider?: ProviderId;
  model?: string;
  thinkingEffort?: ThinkingEffort;
  blueprintName?: string;
  mode?: ExecutionMode;
  latencyMs?: number;
  tokens?: number;
  costCredits?: number;
  citations?: string[];
  proposedChanges?: FileChangeProposal[];
  suggestedCommands?: string[];
  createdAt: string;
}

export type ApiKeysMap = Partial<Record<ProviderId, string>>;

export interface ArenaResult {
  slotId: string;
  provider: ProviderId;
  model: string;
  blueprintName?: string;
  content: string;
  mode: ExecutionMode;
  latencyMs: number;
  tokens: number;
  costCredits: number;
  citations?: string[];
  proposedChanges: FileChangeProposal[];
  error?: string;
}

export interface OpenVsxExtension {
  namespace: string;
  name: string;
  id: string;
  displayName: string;
  description: string;
  version: string;
  downloadCount: number;
  averageRating?: number;
  iconUrl?: string;
  downloadUrl?: string;
  publisher: string;
  readme?: string;
  changelog?: string;
  categories?: string[];
  repository?: string;
  license?: string;
  homepage?: string;
  dependencies?: string[];
  timestamp?: string;
  installed?: boolean;
  disabled?: boolean;
  autoUpdate?: boolean;
  installedFolder?: string;
  source?: 'openvsx' | 'vsix' | 'antigravity-sync';
  nativeEngineId?: CoreExtensionId | 'alloy.autonomous-agent';
  nativeEngineLabel?: string;
}

export interface GitFileStatus {
  path: string;
  status: string;
  staged: boolean;
}

export interface GitWorktreeInfo {
  path: string;
  head: string;
  branch: string;
  isMain: boolean;
}

export interface CheckpointRecord {
  id: string;
  label: string;
  createdAt: string;
  files: Array<{
    path: string;
    existed: boolean;
    previousContent: string;
  }>;
}

export interface LocalFileNode {
  name: string;
  path: string;
  relativePath: string;
  isDirectory: boolean;
  children?: LocalFileNode[];
}

export interface LoadedExtensionTheme {
  id: string;
  label: string;
  uiTheme: 'vs-dark' | 'vs';
  extensionId: string;
  colors: Record<string, string>;
  rules: Array<{ token: string; foreground?: string; fontStyle?: string }>;
}

export interface LoadedExtensionSnippet {
  extensionId: string;
  language: string;
  prefix: string;
  label: string;
  body: string;
  description: string;
}

export interface ExtensionRuntimeCapabilities {
  hasThemes: number;
  hasSnippets: number;
  hasLanguages: number;
  hasJsEntry: boolean;
  status: 'active' | 'partial' | 'manifest-only';
}

export interface ExtensionRuntimePayload {
  themes: LoadedExtensionTheme[];
  snippets: LoadedExtensionSnippet[];
  languageMap: Record<string, string>;
  capabilitiesByExtId: Record<string, ExtensionRuntimeCapabilities>;
}

export interface EditorProblem {
  resource: string;
  message: string;
  severity: 'error' | 'warning';
  line: number;
  column: number;
}

export type CoreExtensionId =
  | 'alloy.formatter'
  | 'alloy.diagnostics'
  | 'alloy.markdown-preview'
  | 'alloy.rest-client'
  | 'alloy.git-blame'
  | 'alloy.snippets-pack'
  | 'alloy.docker'
  | 'alloy.jupyter'
  | 'alloy.pdf-viewer'
  | 'alloy.rainbow-csv'
  | 'alloy.html-suite'
  | 'alloy.python-tools'
  | 'alloy.github-actions'
  | 'alloy.polyglot-runners'
  | 'alloy.error-lens'
  | 'alloy.todo-tree';

export interface AntigravityExtensionItem {
  id: string;
  publisher: string;
  name: string;
  displayName: string;
  description: string;
  version: string;
  folderName: string;
  category: string;
  hasThemes: number;
  hasSnippets: number;
  hasLanguages: number;
  syncedToAlloy: boolean;
  nativeEngineId?: CoreExtensionId | 'alloy.autonomous-agent';
  nativeEngineLabel: string;
}

export interface DockerContainerInfo {
  id: string;
  name: string;
  image: string;
  state: string;
  status: string;
  ports: string;
}

export interface DockerImageInfo {
  id: string;
  repository: string;
  tag: string;
  size: string;
  createdSince: string;
}

export interface DockerStatusResult {
  available: boolean;
  error?: string;
  containers: DockerContainerInfo[];
  images: DockerImageInfo[];
  hasDockerfile: boolean;
  hasCompose: boolean;
}

export interface PythonEnvInfo {
  label: string;
  path: string;
  version: string;
  kind: 'venv' | 'conda' | 'system';
}

export interface GithubWorkflowInfo {
  fileName: string;
  relativePath: string;
  name: string;
  triggers: string[];
  jobs: string[];
}

export interface PolyglotWorkspaceSummary {
  pythonEnvs: PythonEnvInfo[];
  workflows: GithubWorkflowInfo[];
  detectedStacks: Array<{
    id: string;
    label: string;
    manifest: string;
    commands: Array<{ label: string; command: string }>;
  }>;
}

export type AgentToolName =
  | 'list_files'
  | 'read_file'
  | 'search_code'
  | 'edit_file'
  | 'run_command'
  | 'finish';

export interface AgentStepTrace {
  step: number;
  thought: string;
  tool: AgentToolName;
  args: Record<string, string>;
  status: 'running' | 'ok' | 'error' | 'blocked';
  output: string;
  exitCode?: number;
  latencyMs?: number;
  mode?: ExecutionMode;
}

export interface WorkspaceDiagnosticsResult {
  tool: string;
  problems: EditorProblem[];
  durationMs: number;
  rawSummary?: string;
}
