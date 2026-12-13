import type {
  CustomModelBlueprint,
  ModelInfo,
  PipelinePreset,
  PlanSpec,
  ProjectFile,
  ProjectTemplate,
  ProviderId,
} from '../../shared/types.js';

export interface ProviderMeta {
  id: ProviderId;
  name: string;
  company: string;
  region: 'us' | 'cn' | 'router';
  color: string;
  consoleUrl: string;
  docsHint: string;
  envKey: string;
  models: ModelInfo[];
}

export const PLAN_CATALOG: PlanSpec[] = [
  {
    id: 'free',
    name: 'Alloy Free',
    badge: 'Başlangıç',
    tagline: 'Bireysel deneme · Masaüstü IDE + Web Konsol',
    monthlyPrice: 0,
    yearlyMonthlyPrice: 0,
    yearlyTotal: 0,
    creditsPerMonth: 50,
    windowCredits5h: 20,
    maxParallelAgents: 1,
    cloudAgents: false,
    automations: false,
    features: [
      'Alloy IDE Desktop (Windows / Mac / Linux) + OpenVSX',
      '50 Kredi / Hafta yenilenen deneme kotası',
      'Ekonomik Modeller: DeepSeek V4 Flash, Qwen 3.8 Flash, Gemini 4 Neon, Haiku 5.5',
      '1 Yerel Ajan · Gerçek PowerShell & Git Diff',
    ],
  },
  {
    id: 'pro',
    name: 'Alloy Pro',
    badge: 'Popüler',
    tagline: 'Günlük profesyonel geliştiriciler için 9 sağlayıcı tek abonelikte',
    monthlyPrice: 20,
    yearlyMonthlyPrice: 16,
    yearlyTotal: 192,
    creditsPerMonth: 500,
    windowCredits5h: 120,
    maxParallelAgents: 3,
    cloudAgents: false,
    automations: true,
    features: [
      '500 Fast Kredi / Ay (5 saatlik akıllı kayan pencere)',
      '9 Sağlayıcının Tamamı: Astra 6.3, Fable 5.2, Opus/Sonnet 5.5, Gemini 4 Carbon/Neon, Grok 4.7, Perplexity, DeepSeek V4, Qwen 3.8, Kimi, GLM',
      '3 Paralel Ajan (Git Worktrees izolasyonu)',
      'Thinking Effort (Low / Medium / High) + Synapse Studio',
    ],
  },
  {
    id: 'super',
    name: 'Alloy Super (5x)',
    badge: '5x Pro',
    tagline: 'Ağır çoklu dosya ajan işleri & Web Automations için 5 kat güç',
    monthlyPrice: 100,
    yearlyMonthlyPrice: 83,
    yearlyTotal: 996,
    creditsPerMonth: 2500,
    windowCredits5h: 500,
    maxParallelAgents: 6,
    cloudAgents: true,
    automations: true,
    features: [
      '2.500 Fast Kredi / Ay (Pro’nun 5 katı) + Öncelikli 5h Pencere',
      'Yüksek hacimli GPT-6.3 Astra, Claude Fable 5.2 / Opus 5.5, Gemini 4 Carbon (High)',
      '6 Paralel Ajan (Git Worktrees) + Zamanlanmış Web Automations',
      'Cloud Background Agents erken erişimi + Shadow Rollback',
    ],
  },
  {
    id: 'ultra',
    name: 'Alloy Ultra (20x)',
    badge: '20x Max',
    tagline: 'Kesintisiz Max Mode, otonom ajan sürüleri ve dev repolar için',
    monthlyPrice: 200,
    yearlyMonthlyPrice: 167,
    yearlyTotal: 2000,
    creditsPerMonth: 10000,
    windowCredits5h: 1800,
    maxParallelAgents: 12,
    cloudAgents: true,
    automations: true,
    features: [
      '10.000 Fast Kredi / Ay (Pro’nun 20 katı) + Öncelikli Kuyruk',
      'High Thinking Effort & Max Mode’da kesintisiz frontier model akışı',
      'Ekonomik Çinli & Flash modellerde pratik olarak sınırsız günlük kullanım',
      '12 Paralel Ajan + Tam Cloud Background Agents + Yeni Modellere İlk Erişim',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise / Business',
    badge: 'Kurumsal',
    tagline: 'Sandboxed Isolation, Parallel Agents, Verifiable Audit Artifacts & ZDR',
    monthlyPrice: 35,
    yearlyMonthlyPrice: 29,
    yearlyTotal: 348,
    creditsPerMonth: 50000,
    windowCredits5h: 10000,
    maxParallelAgents: 24,
    cloudAgents: true,
    automations: true,
    features: [
      'Koltuk başı $35/ay (veya $0 koltuk + Pay-As-You-Go API)',
      'Sandboxed Workspace Isolation & Kurumsal Politika Sınırları',
      'Verifiable Audit Artifacts (Plan, Test Logu, Tam Diff İzi)',
      'Zero Data Retention (ZDR), SAML SSO, SCIM, SOC 2 Type II Uyumluluğu',
    ],
  },
];

const DEFAULT_EFFORT = { low: 1, medium: 1.5, high: 2.5 };
const HEAVY_EFFORT = { low: 1, medium: 2, high: 3.5 };
const ULTRA_EFFORT = { low: 1, medium: 2, high: 4 };
const FLAT_EFFORT = { low: 1, medium: 1.2, high: 1.5 };

export const PROVIDERS_CATALOG: ProviderMeta[] = [
  {
    id: 'openai',
    name: 'OpenAI GPT',
    company: 'OpenAI',
    region: 'us',
    color: '#10B981',
    consoleUrl: 'https://platform.openai.com/api-keys',
    docsHint: 'platform.openai.com veya tek OPENROUTER_API_KEY üzerinden çalışır.',
    envKey: 'OPENAI_API_KEY',
    models: [
      {
        id: 'gpt-6.3-astra',
        provider: 'openai',
        name: 'ChatGPT 6.3 Astra',
        badge: 'Flagship',
        region: 'us',
        contextWindow: '1M',
        inputCostPer1M: 3.0,
        outputCostPer1M: 12.0,
        creditMultiplier: 2.5,
        supportsThinking: true,
        effortMultipliers: HEAVY_EFFORT,
        description: 'Karmaşık muhakeme, ileri kodlama ve çok adımlı ajan yürütme lideri.',
        capabilities: ['Kodlama', 'Çoklu Dosya', 'Ajan'],
      },
      {
        id: 'gpt-6.2-sol',
        provider: 'openai',
        name: 'GPT-6.2 Sol',
        badge: 'Balanced',
        region: 'us',
        contextWindow: '1M',
        inputCostPer1M: 1.2,
        outputCostPer1M: 4.8,
        creditMultiplier: 1.0,
        supportsThinking: true,
        effortMultipliers: DEFAULT_EFFORT,
        description: 'Günlük full-stack geliştirme için yüksek hız ve denge.',
        capabilities: ['Full-Stack', 'Hızlı'],
      },
      {
        id: 'gpt-6-luna',
        provider: 'openai',
        name: 'GPT-6 Luna',
        badge: 'Fast',
        region: 'us',
        contextWindow: '512K',
        inputCostPer1M: 0.25,
        outputCostPer1M: 1.0,
        creditMultiplier: 0.25,
        supportsThinking: false,
        effortMultipliers: FLAT_EFFORT,
        description: 'Ultra hızlı yama, UI bileşeni ve ekonomik trafik işleri.',
        capabilities: ['Ekonomik', 'Anlık'],
      },
    ],
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    company: 'Anthropic',
    region: 'us',
    color: '#F59E0B',
    consoleUrl: 'https://console.anthropic.com/settings/keys',
    docsHint: 'console.anthropic.com veya tek OPENROUTER_API_KEY üzerinden çalışır (Prompt Caching destekli).',
    envKey: 'ANTHROPIC_API_KEY',
    models: [
      {
        id: 'claude-fable-5-2',
        provider: 'anthropic',
        name: 'Claude Fable 5.2',
        badge: 'Long-Horizon',
        region: 'us',
        contextWindow: '500K',
        inputCostPer1M: 5.0,
        outputCostPer1M: 22.0,
        creditMultiplier: 3.5,
        supportsThinking: true,
        effortMultipliers: ULTRA_EFFORT,
        description: 'Uzun soluklu otonom ajan görevleri ve derin sistem mimarisi.',
        capabilities: ['Otonom', 'Mimari', 'Derin Analiz'],
      },
      {
        id: 'claude-opus-5-5',
        provider: 'anthropic',
        name: 'Claude Opus 5.5',
        badge: 'Heavy Code',
        region: 'us',
        contextWindow: '400K',
        inputCostPer1M: 3.5,
        outputCostPer1M: 16.0,
        creditMultiplier: 2.5,
        supportsThinking: true,
        effortMultipliers: HEAVY_EFFORT,
        description: 'Büyük kod tabanlarında yüksek hassasiyetli mühendislik ve refactor.',
        capabilities: ['Büyük Repo', 'Refactor', 'Thinking'],
      },
      {
        id: 'claude-sonnet-5-5',
        provider: 'anthropic',
        name: 'Claude Sonnet 5.5',
        badge: 'Kod Ustası',
        region: 'us',
        contextWindow: '400K',
        inputCostPer1M: 1.8,
        outputCostPer1M: 8.0,
        creditMultiplier: 1.0,
        supportsThinking: true,
        effortMultipliers: DEFAULT_EFFORT,
        description: 'Hız ve üstün kod kalitesini birleştiren günlük ana motor.',
        capabilities: ['Agentic', 'Temiz Kod'],
      },
      {
        id: 'claude-haiku-5-5',
        provider: 'anthropic',
        name: 'Claude Haiku 5.5',
        badge: 'Ultra Hızlı',
        region: 'us',
        contextWindow: '200K',
        inputCostPer1M: 0.3,
        outputCostPer1M: 1.2,
        creditMultiplier: 0.25,
        supportsThinking: false,
        effortMultipliers: FLAT_EFFORT,
        description: 'Hızlı yönlendirme, kod açıklaması ve düşük maliyetli görevler.',
        capabilities: ['Çok Hızlı', 'Ekonomik'],
      },
    ],
  },
  {
    id: 'google',
    name: 'Google Gemini',
    company: 'Google DeepMind',
    region: 'us',
    color: '#38BDF8',
    consoleUrl: 'https://aistudio.google.com/apikey',
    docsHint: 'aistudio.google.com veya tek OPENROUTER_API_KEY üzerinden çalışır.',
    envKey: 'GEMINI_API_KEY',
    models: [
      {
        id: 'gemini-4-carbon',
        provider: 'google',
        name: 'Gemini 4 Carbon',
        badge: 'Max Reasoning',
        region: 'us',
        contextWindow: '2M',
        inputCostPer1M: 2.5,
        outputCostPer1M: 12.0,
        creditMultiplier: 2.5,
        supportsThinking: true,
        effortMultipliers: HEAVY_EFFORT,
        description: 'Maksimum akıl yürütme, güvenlik incelemesi ve karmaşık mimari.',
        capabilities: ['2M Bağlam', 'Araştırma', 'Güvenlik'],
      },
      {
        id: 'gemini-4-hydrogen',
        provider: 'google',
        name: 'Gemini 4 Hydrogen',
        badge: 'Agentic',
        region: 'us',
        contextWindow: '2M',
        inputCostPer1M: 1.2,
        outputCostPer1M: 6.0,
        creditMultiplier: 1.5,
        supportsThinking: true,
        effortMultipliers: DEFAULT_EFFORT,
        description: 'Günlük ajan akışları ve büyük ölçekli dosya üretimi.',
        capabilities: ['Çoklu Dosya', 'Ajan'],
      },
      {
        id: 'gemini-4-neon',
        provider: 'google',
        name: 'Gemini 4 Neon',
        badge: 'Hız + Kalite',
        region: 'us',
        contextWindow: '1M',
        inputCostPer1M: 0.5,
        outputCostPer1M: 2.0,
        creditMultiplier: 0.75,
        supportsThinking: true,
        effortMultipliers: DEFAULT_EFFORT,
        description: 'Yüksek hızda frontier kalitesine yakın yanıtlar ve akıcı UI.',
        capabilities: ['Hızlı', 'UI/UX', 'Thinking'],
      },
    ],
  },
  {
    id: 'xai',
    name: 'xAI Grok',
    company: 'xAI',
    region: 'us',
    color: '#F43F5E',
    consoleUrl: 'https://console.x.ai/',
    docsHint: 'console.x.ai veya tek OPENROUTER_API_KEY üzerinden çalışır.',
    envKey: 'XAI_API_KEY',
    models: [
      {
        id: 'grok-4.7',
        provider: 'xai',
        name: 'Grok 4.7',
        badge: 'Code & Audit',
        region: 'us',
        contextWindow: '256K',
        inputCostPer1M: 2.0,
        outputCostPer1M: 10.0,
        creditMultiplier: 1.5,
        supportsThinking: true,
        effortMultipliers: HEAVY_EFFORT,
        description: 'Çok turlu programlama, keskin teknik eleştiri ve hızlı refactor.',
        capabilities: ['Kod', 'Audit', 'Hızlı'],
      },
      {
        id: 'grok-420-reasoning',
        provider: 'xai',
        name: 'Grok 420 Reasoning',
        badge: 'Deep Logic',
        region: 'us',
        contextWindow: '256K',
        inputCostPer1M: 2.5,
        outputCostPer1M: 12.0,
        creditMultiplier: 2.0,
        supportsThinking: true,
        effortMultipliers: HEAVY_EFFORT,
        description: 'Ayarlanabilir bilişsel eforlu derin mantık ve bug avcısı.',
        capabilities: ['Reasoning', 'Güvenlik'],
      },
    ],
  },
  {
    id: 'perplexity',
    name: 'Perplexity Sonar',
    company: 'Perplexity AI',
    region: 'us',
    color: '#22D3EE',
    consoleUrl: 'https://www.perplexity.ai/settings/api',
    docsHint: 'Canlı internet dokümantasyonu ve kaynak doğrulaması için.',
    envKey: 'PERPLEXITY_API_KEY',
    models: [
      {
        id: 'perplexity/sonar-pro',
        provider: 'perplexity',
        name: 'Sonar Pro',
        badge: 'Live Web',
        region: 'us',
        contextWindow: '200K',
        inputCostPer1M: 1.5,
        outputCostPer1M: 6.0,
        creditMultiplier: 1.0,
        supportsThinking: false,
        effortMultipliers: FLAT_EFFORT,
        description: 'Canlı internet aramalı en güncel API & paket dokümantasyonu.',
        capabilities: ['Canlı İnternet', 'Kaynak Linki'],
      },
      {
        id: 'perplexity/sonar-deep-research',
        provider: 'perplexity',
        name: 'Sonar Deep Research',
        badge: 'Deep Research',
        region: 'us',
        contextWindow: '200K',
        inputCostPer1M: 3.0,
        outputCostPer1M: 10.0,
        creditMultiplier: 3.0,
        supportsThinking: true,
        effortMultipliers: DEFAULT_EFFORT,
        description: 'Otonom çok kaynaklı teknik araştırma ve mimari keşif.',
        capabilities: ['Derin Web', 'Rapor'],
      },
      {
        id: 'perplexity/sonar',
        provider: 'perplexity',
        name: 'Sonar Fast',
        badge: 'Quick Search',
        region: 'us',
        contextWindow: '128K',
        inputCostPer1M: 0.25,
        outputCostPer1M: 2.5,
        creditMultiplier: 0.5,
        supportsThinking: false,
        effortMultipliers: FLAT_EFFORT,
        description: 'Hızlı güncel hata ve kütüphane sürüm sorgulama.',
        capabilities: ['Hızlı Arama'],
      },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    company: 'DeepSeek AI',
    region: 'cn',
    color: '#6366F1',
    consoleUrl: 'https://platform.deepseek.com/',
    docsHint: 'Çok düşük API maliyeti! OpenRouter veya api.deepseek.com üzerinden bağlanır.',
    envKey: 'DEEPSEEK_API_KEY',
    models: [
      {
        id: 'deepseek/deepseek-v4-pro',
        provider: 'deepseek',
        name: 'DeepSeek V4 Pro',
        badge: 'Best Value',
        region: 'cn',
        contextWindow: '1M',
        inputCostPer1M: 0.25,
        outputCostPer1M: 0.8,
        creditMultiplier: 0.2,
        supportsThinking: true,
        effortMultipliers: FLAT_EFFORT,
        description: 'Algoritma, muhakeme ve kodlamada ultra düşük maliyetli dev.',
        capabilities: ['Kodlama', 'Çok Ucuz', 'Reasoning'],
      },
      {
        id: 'deepseek/deepseek-v4-flash',
        provider: 'deepseek',
        name: 'DeepSeek V4 Flash',
        badge: 'Ultra Eco',
        region: 'cn',
        contextWindow: '1M',
        inputCostPer1M: 0.05,
        outputCostPer1M: 0.12,
        creditMultiplier: 0.05,
        supportsThinking: false,
        effortMultipliers: FLAT_EFFORT,
        description: '$20/ay pakette pratik olarak sınırsız ajan döngüsü sağlar.',
        capabilities: ['1M Bağlam', 'Ultra Ucuz'],
      },
    ],
  },
  {
    id: 'qwen',
    name: 'Alibaba Qwen',
    company: 'Alibaba Cloud',
    region: 'cn',
    color: '#8B5CF6',
    consoleUrl: 'https://www.alibabacloud.com/product/modelstudio',
    docsHint: 'OpenRouter veya Alibaba Model Studio üzerinden tek tıkla bağlanır.',
    envKey: 'QWEN_API_KEY',
    models: [
      {
        id: 'qwen/qwen3.8-max',
        provider: 'qwen',
        name: 'Qwen 3.8 Max',
        badge: 'Flagship CN',
        region: 'cn',
        contextWindow: '1M',
        inputCostPer1M: 2.0,
        outputCostPer1M: 6.0,
        creditMultiplier: 0.8,
        supportsThinking: true,
        effortMultipliers: DEFAULT_EFFORT,
        description: 'Karmaşık kodlama, matematik ve çok dilli sistemlerde amiral gemisi.',
        capabilities: ['Kod', 'Matematik', 'Çok Dilli'],
      },
      {
        id: 'qwen/qwen3.6-plus',
        provider: 'qwen',
        name: 'Qwen 3.6 Plus',
        badge: 'Balanced',
        region: 'cn',
        contextWindow: '512K',
        inputCostPer1M: 0.32,
        outputCostPer1M: 1.95,
        creditMultiplier: 0.25,
        supportsThinking: true,
        effortMultipliers: FLAT_EFFORT,
        description: 'Prompt Caching uyumlu dengeli full-stack kodlama motoru.',
        capabilities: ['Cache', 'Ekonomik'],
      },
      {
        id: 'qwen/qwen3.8-flash',
        provider: 'qwen',
        name: 'Qwen 3.8 Flash',
        badge: '1M Eco',
        region: 'cn',
        contextWindow: '1M',
        inputCostPer1M: 0.08,
        outputCostPer1M: 0.35,
        creditMultiplier: 0.05,
        supportsThinking: false,
        effortMultipliers: FLAT_EFFORT,
        description: '1M bağlamda hızlı dosya tarama ve özetleme.',
        capabilities: ['Ultra Hızlı', '1M Bağlam'],
      },
    ],
  },
  {
    id: 'kimi',
    name: 'Moonshot Kimi',
    company: 'Moonshot AI',
    region: 'cn',
    color: '#EC4899',
    consoleUrl: 'https://platform.moonshot.ai/',
    docsHint: 'OpenRouter veya platform.moonshot.ai üzerinden bağlanır.',
    envKey: 'KIMI_API_KEY',
    models: [
      {
        id: 'moonshotai/kimi-k3.1-pro',
        provider: 'kimi',
        name: 'Kimi K3.1 Pro',
        badge: '1M Repo',
        region: 'cn',
        contextWindow: '1M',
        inputCostPer1M: 0.8,
        outputCostPer1M: 4.0,
        creditMultiplier: 0.6,
        supportsThinking: true,
        effortMultipliers: DEFAULT_EFFORT,
        description: 'Uzun soluklu ajan kodlama ve depo seviyesi UI/UX üretimi.',
        capabilities: ['1M Repo', 'UI/UX', 'Ajan'],
      },
      {
        id: 'moonshotai/kimi-k2.7-code',
        provider: 'kimi',
        name: 'Kimi K2.7 Code',
        badge: 'Code Specialist',
        region: 'cn',
        contextWindow: '262K',
        inputCostPer1M: 0.6,
        outputCostPer1M: 3.0,
        creditMultiplier: 0.4,
        supportsThinking: true,
        effortMultipliers: FLAT_EFFORT,
        description: 'Dahili düşünme modlu saf yazılım mühendisliği uzmanı.',
        capabilities: ['Thinking', 'Kod Uzmanı'],
      },
    ],
  },
  {
    id: 'glm',
    name: 'Zhipu GLM',
    company: 'Z.ai / Zhipu',
    region: 'cn',
    color: '#14B8A6',
    consoleUrl: 'https://open.bigmodel.cn/',
    docsHint: 'OpenRouter veya Z.ai üzerinden tek tıkla bağlanır.',
    envKey: 'GLM_API_KEY',
    models: [
      {
        id: 'z-ai/glm-5.4',
        provider: 'glm',
        name: 'GLM 5.4',
        badge: 'Agent Planner',
        region: 'cn',
        contextWindow: '256K',
        inputCostPer1M: 1.2,
        outputCostPer1M: 4.0,
        creditMultiplier: 0.5,
        supportsThinking: true,
        effortMultipliers: DEFAULT_EFFORT,
        description: 'Çok adımlı ajan planlama ve kendi kendini düzeltme uzmanı.',
        capabilities: ['Planlama', 'Self-Correct'],
      },
      {
        id: 'z-ai/glm-5.3-flash',
        provider: 'glm',
        name: 'GLM 5.3 Flash',
        badge: 'Eco',
        region: 'cn',
        contextWindow: '128K',
        inputCostPer1M: 0.04,
        outputCostPer1M: 0.2,
        creditMultiplier: 0.05,
        supportsThinking: false,
        effortMultipliers: FLAT_EFFORT,
        description: 'Yüksek hacimli rutin görevler için ultra hafif model.',
        capabilities: ['Ultra Ucuz', 'Hızlı'],
      },
    ],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter Unified',
    company: 'OpenRouter',
    region: 'router',
    color: '#A855F7',
    consoleUrl: 'https://openrouter.ai/keys',
    docsHint: 'TEK KASA ANAHTARI: 9 sağlayıcının tamamını ek komisyonsuz tek bakiyeyle çalıştırır.',
    envKey: 'OPENROUTER_API_KEY',
    models: [
      {
        id: 'openrouter/auto',
        provider: 'openrouter',
        name: 'Alloy Orchestrator (Auto)',
        badge: 'Smart Router',
        region: 'router',
        contextWindow: '1M',
        inputCostPer1M: 0.8,
        outputCostPer1M: 3.5,
        creditMultiplier: 1.0,
        supportsThinking: true,
        effortMultipliers: DEFAULT_EFFORT,
        description: 'Görevin zorluğuna göre maliyeti ve kaliteyi optimize eden akıllı yönlendirici.',
        capabilities: ['Oto Yönlendirme', 'Kâr Optimize'],
      },
    ],
  },
];

export const OPENROUTER_MODEL_MAP: Record<string, string> = {
  'gpt-6.3-astra': 'openai/gpt-6.3-astra',
  'gpt-6.2-sol': 'openai/gpt-6.2-sol',
  'gpt-6-luna': 'openai/gpt-6-luna',
  'claude-fable-5-2': 'anthropic/claude-fable-5.2',
  'claude-opus-5-5': 'anthropic/claude-opus-5.5',
  'claude-sonnet-5-5': 'anthropic/claude-sonnet-5.5',
  'claude-haiku-5-5': 'anthropic/claude-haiku-5.5',
  'gemini-4-carbon': 'google/gemini-4-carbon',
  'gemini-4-hydrogen': 'google/gemini-4-hydrogen',
  'gemini-4-neon': 'google/gemini-4-neon',
  'grok-4.7': 'x-ai/grok-4.7',
  'grok-420-reasoning': 'x-ai/grok-420-reasoning',
  'perplexity/sonar-pro': 'perplexity/sonar-pro',
  'perplexity/sonar-deep-research': 'perplexity/sonar-deep-research',
  'perplexity/sonar': 'perplexity/sonar',
  'deepseek/deepseek-v4-pro': 'deepseek/deepseek-v4-pro',
  'deepseek/deepseek-v4-flash': 'deepseek/deepseek-v4-flash',
  'qwen/qwen3.8-max': 'qwen/qwen3.8-max',
  'qwen/qwen3.6-plus': 'qwen/qwen3.6-plus',
  'qwen/qwen3.8-flash': 'qwen/qwen3.8-flash',
  'moonshotai/kimi-k3.1-pro': 'moonshotai/kimi-k3.1-pro',
  'moonshotai/kimi-k2.7-code': 'moonshotai/kimi-k2.7-code',
  'z-ai/glm-5.4': 'z-ai/glm-5.4',
  'z-ai/glm-5.3-flash': 'z-ai/glm-5.3-flash',
};

export const DEFAULT_BLUEPRINTS: CustomModelBlueprint[] = [
  {
    id: 'bp-alloy-orchestrator',
    userId: 'system',
    name: 'Orchestrator (Gemini 4 Neon)',
    tagline: 'Antigravity tarzı hızlı + akıl yürütmeli ana IDE orkestratörü',
    baseProvider: 'google',
    baseModel: 'gemini-4-neon',
    systemPrompt:
      'Sen Alloy IDE içinde çalışan baş orkestratörsün. Kullanıcı isteğini analiz et, temiz mimari kur ve dosya değişikliklerini alloy-file blokları olarak ver.',
    temperature: 0.25,
    maxTokens: 4096,
    color: '#38BDF8',
    icon: 'Sparkles',
    capabilities: { readFiles: true, editFiles: true, webSearch: false, codeReview: true },
    isPublic: true,
    authorName: 'Alloy Core',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'bp-opus-architect',
    userId: 'system',
    name: 'Claude Opus 5.5 Architect',
    tagline: 'Büyük kod tabanları için kıdemli yazılım mimarı',
    baseProvider: 'anthropic',
    baseModel: 'claude-opus-5-5',
    systemPrompt:
      'Sen kıdemli bir Full-Stack Mimarsın. Güvenli, modüler, tip güvenli TypeScript/React kodu yaz ve tam çalışan dosya blokları üret.',
    temperature: 0.2,
    maxTokens: 4096,
    color: '#F59E0B',
    icon: 'Cpu',
    capabilities: { readFiles: true, editFiles: true, webSearch: false, codeReview: true },
    isPublic: true,
    authorName: 'Alloy Core',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'bp-deepseek-turbo',
    userId: 'system',
    name: 'DeepSeek V4 Eco Coder',
    tagline: 'Ultra düşük krediyle hızlı kodlama & bug temizleme',
    baseProvider: 'deepseek',
    baseModel: 'deepseek/deepseek-v4-pro',
    systemPrompt:
      'Sen yüksek hızda çalışan pratik bir yazılım mühendisisin. Gereksiz açıklamaları kısalt, doğrudan çalışır kodu alloy-file formatında ver.',
    temperature: 0.2,
    maxTokens: 4096,
    color: '#6366F1',
    icon: 'Zap',
    capabilities: { readFiles: true, editFiles: true, webSearch: false, codeReview: true },
    isPublic: true,
    authorName: 'Alloy Core',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'bp-grok-auditor',
    userId: 'system',
    name: 'Grok 4.7 Security Hawk',
    tagline: 'Keskin teknik denetim, güvenlik ve performans avcısı',
    baseProvider: 'xai',
    baseModel: 'grok-4.7',
    systemPrompt:
      'Sen acımasız bir Security & Performance Auditor ajanısın. Koddaki açıkları, yarış durumlarını ve bugları tespit edip düzeltilmiş dosyayı ver.',
    temperature: 0.15,
    maxTokens: 3500,
    color: '#F43F5E',
    icon: 'ShieldAlert',
    capabilities: { readFiles: true, editFiles: true, webSearch: false, codeReview: true },
    isPublic: true,
    authorName: 'Alloy Core',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export const DEFAULT_PIPELINES: PipelinePreset[] = [
  {
    id: 'pipe-4ai-forge',
    userId: 'system',
    name: '4-AI Synapse Forge (Perplexity → Claude → GPT → Grok)',
    description: 'Sonar araştırır → Claude Opus 5.5 planlar → ChatGPT 6.3 Astra kodlar → Grok 4.7 denetler.',
    isDefault: true,
    steps: [
      {
        id: 'step-1',
        title: '1. Canlı Web Araştırması',
        role: 'Researcher',
        provider: 'perplexity',
        model: 'perplexity/sonar-pro',
        instruction: 'En güncel kütüphane, API ve UX standartlarını kaynak belirterek özetle.',
      },
      {
        id: 'step-2',
        title: '2. Mimari & Dosya Planı',
        role: 'Architect',
        provider: 'anthropic',
        model: 'claude-opus-5-5',
        instruction: 'Araştırmaya göre dosya değişim planını ve veri modellerini tasarla.',
      },
      {
        id: 'step-3',
        title: '3. Üretim Kodu Yazımı',
        role: 'Builder',
        provider: 'openai',
        model: 'gpt-6.3-astra',
        instruction: 'Planlanan tüm değişiklikleri tam alloy-file blokları olarak üret.',
      },
      {
        id: 'step-4',
        title: '4. Güvenlik & Kalite Denetimi',
        role: 'Auditor',
        provider: 'xai',
        model: 'grok-4.7',
        instruction: 'Kodu denetle; açık veya edge-case bug varsa son cilalı alloy-file çıktısını ver.',
      },
    ],
  },
  {
    id: 'pipe-cn-eco',
    userId: 'system',
    name: 'Eco Hybrid Pipeline (DeepSeek V4 → Qwen 3.8 → Kimi Code)',
    description: 'Süper düşük kredi tüketimiyle ultra hızlı tam özellik üretimi.',
    isDefault: true,
    steps: [
      {
        id: 'step-c1',
        title: '1. Hızlı Analiz & İskelet',
        role: 'Planner',
        provider: 'deepseek',
        model: 'deepseek/deepseek-v4-pro',
        instruction: 'Görev adımlarını ve gerekli dosya yapısını çıkar.',
      },
      {
        id: 'step-c2',
        title: '2. UI & Kod İnşası',
        role: 'Builder',
        provider: 'kimi',
        model: 'moonshotai/kimi-k2.7-code',
        instruction: 'Modern arayüz ve iş mantığını eksiksiz alloy-file bloklarıyla yaz.',
      },
    ],
  },
];

export function createTemplateFiles(template: ProjectTemplate): ProjectFile[] {
  const now = new Date().toISOString();

  if (template === 'react-playground') {
    return [
      {
        path: 'index.html',
        language: 'html',
        updatedAt: now,
        content: `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Alloy React App</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div id="root"></div>
  <script type="text/babel" src="App.jsx"></script>
</body>
</html>`,
      },
      {
        path: 'styles.css',
        language: 'css',
        updatedAt: now,
        content: `:root { color-scheme: dark; font-family: Inter, system-ui, sans-serif; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  min-height: 100vh;
  background: radial-gradient(circle at top right, #1e1b4b, #090b10 60%);
  color: #f8fafc;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.card {
  width: 100%; max-width: 560px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(56, 189, 248, 0.25);
  border-radius: 20px; padding: 28px;
}`,
      },
      {
        path: 'App.jsx',
        language: 'javascript',
        updatedAt: now,
        content: `function App() {
  const [activeAi, setActiveAi] = React.useState('Claude Opus 5.5');
  const models = ['ChatGPT 6.3 Astra', 'Claude Opus 5.5', 'Gemini 4 Carbon', 'DeepSeek V4 Pro', 'Grok 4.7'];
  return (
    <div className="card">
      <h1>Synapse Model Karıştırıcı</h1>
      <p>Aktif motor: <strong>{activeAi}</strong></p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
        {models.map((m) => (
          <button key={m} onClick={() => setActiveAi(m)}>{m}</button>
        ))}
      </div>
    </div>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<App />);`,
      },
    ];
  }

  if (template === 'api-starter') {
    return [
      {
        path: 'server.ts',
        language: 'typescript',
        updatedAt: now,
        content: `export async function handleRequest(path: string) {
  if (path === '/api/health') return { status: 200, ok: true };
  return { status: 404, error: 'Not found' };
}`,
      },
    ];
  }

  if (template === 'blank') {
    return [
      {
        path: 'index.html',
        language: 'html',
        updatedAt: now,
        content: `<!DOCTYPE html><html lang="tr"><body><h1>Alloy Workspace</h1></body></html>`,
      },
    ];
  }

  return [
    {
      path: 'index.html',
      language: 'html',
      updatedAt: now,
      content: `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>NovaPulse AI — Alloy Cloud Preview</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div class="shell">
    <h1>NovaPulse SaaS Paneli</h1>
    <p>Alloy Desktop IDE veya Web Agents Hub üzerinden canlı düzenleyebilirsiniz.</p>
    <div id="metricsGrid" class="grid"></div>
  </div>
  <script src="app.js"></script>
</body>
</html>`,
    },
    {
      path: 'styles.css',
      language: 'css',
      updatedAt: now,
      content: `body { background: #090b10; color: #f1f5f9; font-family: Inter, sans-serif; padding: 28px; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-top: 20px; }
.card { background: #111827; border: 1px solid #1e293b; border-radius: 12px; padding: 16px; }`,
    },
    {
      path: 'app.js',
      language: 'javascript',
      updatedAt: now,
      content: `const grid = document.getElementById('metricsGrid');
if (grid) {
  grid.innerHTML = ['9 AI Sağlayıcı', '500+ Fast Kredi', 'Thinking Effort High']
    .map((x) => '<div class="card"><strong>' + x + '</strong></div>').join('');
}`,
    },
  ];
}
