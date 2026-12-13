import type {
  ApiKeysMap,
  ExecutionMode,
  FileChangeProposal,
  ProjectFile,
  ProviderId,
  ThinkingEffort,
} from '../../shared/types.js';
import { OPENROUTER_MODEL_MAP, PROVIDERS_CATALOG } from '../data/catalog.js';

export interface AiCallOptions {
  provider: ProviderId;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  filesContext?: ProjectFile[];
  temperature?: number;
  maxTokens?: number;
  thinkingEffort?: ThinkingEffort;
  userKeys?: ApiKeysMap;
  allowCodeEdits?: boolean;
  onDelta?: (chunk: string) => void;
}

export interface AiCallResult {
  content: string;
  mode: ExecutionMode;
  provider: ProviderId;
  model: string;
  latencyMs: number;
  tokens: number;
  citations: string[];
  proposedChanges: FileChangeProposal[];
  suggestedCommands: string[];
}

interface ResolvedKey {
  mode: ExecutionMode;
  apiKey?: string;
  effectiveProvider: ProviderId;
  effectiveModel: string;
}

const OPENAI_COMPAT_ENDPOINTS: Partial<Record<ProviderId, string>> = {
  openai: 'https://api.openai.com/v1/chat/completions',
  perplexity: 'https://api.perplexity.ai/chat/completions',
  xai: 'https://api.x.ai/v1/chat/completions',
  deepseek: 'https://api.deepseek.com/chat/completions',
  qwen: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
  kimi: 'https://api.moonshot.ai/v1/chat/completions',
  glm: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
};

export function getEnvKeyForProvider(provider: ProviderId): string {
  const meta = PROVIDERS_CATALOG.find((p) => p.id === provider);
  if (!meta) return '';
  return (process.env[meta.envKey] || '').trim();
}

export function resolveExecutionKey(
  provider: ProviderId,
  model: string,
  userKeys?: ApiKeysMap
): ResolvedKey {
  const userDirect = userKeys?.[provider]?.trim();
  if (userDirect) {
    return {
      mode: provider === 'openrouter' ? 'openrouter' : 'live',
      apiKey: userDirect,
      effectiveProvider: provider,
      effectiveModel: model,
    };
  }

  const envDirect = getEnvKeyForProvider(provider);
  if (envDirect) {
    return {
      mode: provider === 'openrouter' ? 'openrouter' : 'live',
      apiKey: envDirect,
      effectiveProvider: provider,
      effectiveModel: model,
    };
  }

  const openRouterKey =
    userKeys?.openrouter?.trim() || getEnvKeyForProvider('openrouter');
  if (openRouterKey) {
    const mappedModel =
      provider === 'openrouter'
        ? model
        : OPENROUTER_MODEL_MAP[model] ||
          (model.includes('/') ? model : `${provider}/${model}`);
    return {
      mode: 'openrouter',
      apiKey: openRouterKey,
      effectiveProvider: 'openrouter',
      effectiveModel: mappedModel,
    };
  }

  return {
    mode: 'sandbox',
    effectiveProvider: provider,
    effectiveModel: model,
  };
}

export function computeRequestCreditCost(
  provider: ProviderId,
  modelId: string,
  effort: ThinkingEffort = 'medium',
  mode: ExecutionMode = 'live'
): number {
  if (mode === 'sandbox') return 0;
  const prov = PROVIDERS_CATALOG.find((p) => p.id === provider);
  const model = prov?.models.find((m) => m.id === modelId);
  const base = model?.creditMultiplier ?? 1;
  const mult = model?.effortMultipliers?.[effort] ?? 1.5;
  return Number((base * mult).toFixed(2));
}

export function parseFileProposals(markdownText: string): FileChangeProposal[] {
  const proposals: FileChangeProposal[] = [];
  const regex =
    /```alloy-file\s+path=["']([^"']+)["'](?:\s+action=["']([^"']+)["'])?\s*\r?\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(markdownText)) !== null) {
    const filePath = match[1].trim();
    const actionRaw = (match[2] || 'update').trim();
    const action =
      actionRaw === 'create' || actionRaw === 'delete' ? actionRaw : 'update';
    const content = match[3].replace(/\n$/, '');
    if (filePath) {
      proposals.push({ path: filePath, action, content });
    }
  }
  return proposals;
}

export function parseSuggestedCommands(markdownText: string): string[] {
  const cmds: string[] = [];
  const regex = /```alloy-cmd\s*\r?\n([\s\S]*?)```/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(markdownText)) !== null) {
    const line = match[1].trim();
    if (line) cmds.push(line);
  }
  return cmds;
}

function buildSystemInstruction(opts: AiCallOptions): string {
  const effort = opts.thinkingEffort || 'medium';
  const effortHint =
    effort === 'high'
      ? 'DERİN MUHAKEME (HIGH EFFORT): Mimari sınır durumlarını, tip güvenliğini ve performansı adım adım doğrula.'
      : effort === 'low'
        ? 'HIZLI YANIT (LOW EFFORT): Doğrudan çözüme ve net koda odaklan.'
        : 'DENGELİ MUHAKEME (MEDIUM EFFORT): Net plan ve çalışır kod üret.';

  const editRule = opts.allowCodeEdits
    ? `\n\nKOD DÜZENLEME PROTOKOLÜ:\nDosya oluşturma/güncelleme gerektiğinde tam çalışan içeriği şu formatta ver:\n\`\`\`alloy-file path="dosya_yolu"\n// tam kod\n\`\`\`\nTerminal komutu önermek istersen \`\`\`alloy-cmd\`\`\` bloğu kullanabilirsin.`
    : '\n\nAçıklamalarını net, teknik ve uygulanabilir tut.';

  const contextBlock =
    opts.filesContext && opts.filesContext.length > 0
      ? `\n\nBAĞLAM DOSYALARI:\n` +
        opts.filesContext
          .map(
            (f) =>
              `--- DOSYA: ${f.path} (${f.language}) ---\n${f.content.slice(0, 14000)}`
          )
          .join('\n\n')
      : '';

  return `${opts.systemPrompt}\n\n${effortHint}${editRule}${contextBlock}`;
}

async function readSseLines(
  response: Response,
  onEvent: (data: string) => void
): Promise<void> {
  if (!response.body) return;
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.startsWith('data:')) {
        onEvent(line.slice(5).trim());
      }
    }
  }
}

async function callOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  systemInstruction: string,
  opts: AiCallOptions,
  extraHeaders: Record<string, string> = {}
): Promise<{ content: string; tokens: number; citations: string[] }> {
  const messages = [
    { role: 'system', content: systemInstruction },
    ...(opts.history || []).slice(-8),
    { role: 'user', content: opts.userPrompt },
  ];

  const stream = Boolean(opts.onDelta);
  const body: Record<string, unknown> = {
    model,
    messages,
    temperature: opts.temperature ?? 0.35,
    max_tokens: opts.maxTokens ?? 4096,
    stream,
  };

  if (
    opts.thinkingEffort &&
    (opts.provider === 'openai' || opts.provider === 'xai' || opts.provider === 'openrouter')
  ) {
    body.reasoning_effort = opts.thinkingEffort;
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API Hatası (${res.status}): ${errText.slice(0, 260)}`);
  }

  if (!stream) {
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
      citations?: string[];
    };
    const content = json.choices?.[0]?.message?.content || '';
    const tokens = json.usage?.total_tokens || Math.ceil(content.length / 4);
    const citations = Array.isArray(json.citations) ? json.citations : [];
    return { content, tokens, citations };
  }

  let full = '';
  let citations: string[] = [];
  let tokens = 0;

  await readSseLines(res, (data) => {
    if (data === '[DONE]') return;
    try {
      const parsed = JSON.parse(data) as {
        choices?: Array<{ delta?: { content?: string } }>;
        usage?: { total_tokens?: number };
        citations?: string[];
      };
      const delta = parsed.choices?.[0]?.delta?.content;
      if (delta) {
        full += delta;
        opts.onDelta?.(delta);
      }
      if (Array.isArray(parsed.citations)) citations = parsed.citations;
      if (parsed.usage?.total_tokens) tokens = parsed.usage.total_tokens;
    } catch {
      // Ignore partial frames
    }
  });

  if (!tokens) {
    tokens = Math.ceil((systemInstruction.length + opts.userPrompt.length + full.length) / 4);
  }
  return { content: full, tokens, citations };
}

async function callAnthropic(
  apiKey: string,
  model: string,
  systemInstruction: string,
  opts: AiCallOptions
): Promise<{ content: string; tokens: number; citations: string[] }> {
  const messages = [
    ...(opts.history || []).slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: 'user' as const, content: opts.userPrompt },
  ];

  const stream = Boolean(opts.onDelta);
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-beta': 'prompt-caching-2024-07-31',
    },
    body: JSON.stringify({
      model,
      system: [
        {
          type: 'text',
          text: systemInstruction,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages,
      temperature: opts.temperature ?? 0.3,
      max_tokens: opts.maxTokens ?? 4096,
      stream,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Anthropic Hatası (${res.status}): ${errText.slice(0, 260)}`);
  }

  if (!stream) {
    const json = (await res.json()) as {
      content?: Array<{ type: string; text?: string }>;
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const content = (json.content || [])
      .filter((c) => c.type === 'text')
      .map((c) => c.text || '')
      .join('');
    const tokens =
      (json.usage?.input_tokens || 0) + (json.usage?.output_tokens || 0) ||
      Math.ceil(content.length / 4);
    return { content, tokens, citations: [] };
  }

  let full = '';
  let tokens = 0;

  await readSseLines(res, (data) => {
    if (data === '[DONE]') return;
    try {
      const parsed = JSON.parse(data) as {
        type?: string;
        delta?: { type?: string; text?: string };
        usage?: { output_tokens?: number };
      };
      if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
        full += parsed.delta.text;
        opts.onDelta?.(parsed.delta.text);
      }
      if (parsed.usage?.output_tokens) tokens += parsed.usage.output_tokens;
    } catch {
      // Ignore partial frames
    }
  });

  if (!tokens) {
    tokens = Math.ceil((systemInstruction.length + opts.userPrompt.length + full.length) / 4);
  }
  return { content: full, tokens, citations: [] };
}

async function callGemini(
  apiKey: string,
  model: string,
  systemInstruction: string,
  opts: AiCallOptions
): Promise<{ content: string; tokens: number; citations: string[] }> {
  const contents = [
    ...(opts.history || []).slice(-8).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    { role: 'user', parts: [{ text: opts.userPrompt }] },
  ];

  const payload = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents,
    generationConfig: {
      temperature: opts.temperature ?? 0.35,
      maxOutputTokens: opts.maxTokens ?? 4096,
    },
  };

  const stream = Boolean(opts.onDelta);
  const action = stream ? 'streamGenerateContent?alt=sse&' : 'generateContent?';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:${action}key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini Hatası (${res.status}): ${errText.slice(0, 260)}`);
  }

  if (!stream) {
    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: { totalTokenCount?: number };
    };
    const content =
      json.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    const tokens =
      json.usageMetadata?.totalTokenCount || Math.ceil(content.length / 4);
    return { content, tokens, citations: [] };
  }

  let full = '';
  let tokens = 0;

  await readSseLines(res, (data) => {
    try {
      const parsed = JSON.parse(data) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        usageMetadata?: { totalTokenCount?: number };
      };
      const text =
        parsed.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      if (text) {
        full += text;
        opts.onDelta?.(text);
      }
      if (parsed.usageMetadata?.totalTokenCount) {
        tokens = parsed.usageMetadata.totalTokenCount;
      }
    } catch {
      // Ignore partial frames
    }
  });

  if (!tokens) {
    tokens = Math.ceil((systemInstruction.length + opts.userPrompt.length + full.length) / 4);
  }
  return { content: full, tokens, citations: [] };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildSandboxResponse(opts: AiCallOptions): {
  text: string;
  citations: string[];
} {
  const effort = (opts.thinkingEffort || 'medium').toUpperCase();
  const promptTrimmed = opts.userPrompt.trim();
  const promptLower = promptTrimmed.toLowerCase();
  const firstFile = opts.filesContext?.[0];

  const isGreeting =
    /^(sa|s\.a\.?|as|selam+|selamlar|selam[uüıi]n\s+aleyk[uü]m|aleyk[uü]m\s+selam|slm|merhaba+|merhabalar|mrb|hey+|hi+|hello+|günaydın|günaydınlar|iyi\s+(akşamlar|günler|geceler)|naber|nasılsın)\W*$/i.test(
      promptLower
    );

  const wantsEdit =
    !isGreeting &&
    opts.allowCodeEdits &&
    (promptLower.includes('ekle') ||
      promptLower.includes('değiştir') ||
      promptLower.includes('tasarla') ||
      promptLower.includes('yap') ||
      promptLower.includes('güncelle') ||
      promptLower.includes('oluştur') ||
      promptLower.includes('düzenle') ||
      promptLower.includes('yaz') ||
      promptLower.includes('kod') ||
      promptLower.includes('fix') ||
      promptLower.includes('add') ||
      promptLower.includes('create') ||
      promptLower.includes('update') ||
      promptLower.includes('refactor'));

  const citations =
    opts.provider === 'perplexity'
      ? ['https://openrouter.ai/docs', 'https://open-vsx.org/api/-/search?query=docker']
      : [];

  if (isGreeting) {
    return {
      text:
        `Aleykümselam, hoş geldin! Şu an **${opts.model}** (\`${opts.provider}\` · Thinking: \`${effort}\`) ile konuşuyorsun.\n\n` +
        `Neler yapabiliriz?\n` +
        `- Doğrudan teknik soru sorabilir veya mimari plan çıkarttırabilirsin.\n` +
        `- \`@dosya\` bağlayarak kod yazma, refactor veya hata ayıklama isteyebilirsin.\n` +
        `- Gerçek model API yanıtı için **API Key Bağla** panelinden tek bir OpenRouter veya sağlayıcı anahtarı girmen yeterli.`,
      citations,
    };
  }

  let text = '';

  if (wantsEdit && firstFile) {
    const updatedContent =
      firstFile.content +
      `\n// [Alloy ${opts.model} · ${effort}] Önerilen iyileştirme uygulandı\n`;
    text =
      `**${firstFile.path}** üzerinde \`${opts.model}\` (\`${effort}\`) için kod düzenleme önerisi hazırlandı:\n\n` +
      `\`\`\`alloy-file path="${firstFile.path}" action="update"\n${updatedContent}\n\`\`\`\n\n` +
      `Doğrulamak için çalıştırabileceğin komut:\n\`\`\`alloy-cmd\nnpm run build\n\`\`\``;
  } else if (wantsEdit) {
    text =
      `İsteğin için örnek modül taslağı oluşturuldu (\`${opts.model}\`):\n\n` +
      `\`\`\`alloy-file path="alloy-agent-output.ts" action="create"\nexport const alloyAgentMeta = {\n  provider: '${opts.provider}',\n  model: '${opts.model}',\n  effort: '${effort}',\n  prompt: ${JSON.stringify(promptTrimmed.slice(0, 120))},\n};\n\`\`\`\n\n` +
      `Gerçek dosya içeriği üzerinden düzenleme yapmak için **Masaüstü IDE** tarafında proje klasörü açıp \`@dosya\` bağlayabilirsin.`;
  } else {
    const contextLabel = opts.filesContext?.length
      ? `Bağlı dosyalar: ${opts.filesContext.map((f) => `\`${f.path}\``).join(', ')}`
      : `Aktif model: **${opts.model}** (\`${effort}\`)`;

    text =
      `${contextLabel}\n\n` +
      `"${promptTrimmed.slice(0, 160)}" talebin için önerilen yaklaşım:\n\n` +
      `1. **Yapısal Analiz:** İlgili bileşenleri tek sorumluluk prensibiyle ayırıp tip güvenliğini (\`strict\`) koru.\n` +
      `2. **Doğrudan Kodlama:** İstersen *"bunu oluştur"*, *"hata düzelt"* veya \`@dosya\` ile revizyon isteyebilirsin.\n` +
      `3. **Canlı API Modu:** Sağ üst veya sol menüden **API Key Bağla** ile kendi anahtarını girdiğinde gerçek **${opts.model}** akışı devreye girer.`;
  }

  return { text, citations };
}

export async function executeAiCall(opts: AiCallOptions): Promise<AiCallResult> {
  const startedAt = Date.now();
  const resolved = resolveExecutionKey(opts.provider, opts.model, opts.userKeys);
  const systemInstruction = buildSystemInstruction(opts);

  if (resolved.mode === 'sandbox' || !resolved.apiKey) {
    const { text, citations } = buildSandboxResponse(opts);
    if (opts.onDelta) {
      const words = text.split(/(?<=\s)/);
      let buf = '';
      for (let i = 0; i < words.length; i++) {
        buf += words[i];
        if (i % 4 === 3 || i === words.length - 1) {
          opts.onDelta(buf);
          buf = '';
          await sleep(14);
        }
      }
    }
    return {
      content: text,
      mode: 'sandbox',
      provider: opts.provider,
      model: opts.model,
      latencyMs: Date.now() - startedAt,
      tokens: Math.ceil(text.length / 4),
      citations,
      proposedChanges: parseFileProposals(text),
      suggestedCommands: parseSuggestedCommands(text),
    };
  }

  let output: { content: string; tokens: number; citations: string[] };

  if (resolved.effectiveProvider === 'anthropic') {
    output = await callAnthropic(
      resolved.apiKey,
      resolved.effectiveModel,
      systemInstruction,
      opts
    );
  } else if (resolved.effectiveProvider === 'google') {
    output = await callGemini(
      resolved.apiKey,
      resolved.effectiveModel,
      systemInstruction,
      opts
    );
  } else {
    const endpoint =
      OPENAI_COMPAT_ENDPOINTS[resolved.effectiveProvider] ||
      OPENAI_COMPAT_ENDPOINTS.openrouter!;
    const extraHeaders: Record<string, string> =
      resolved.effectiveProvider === 'openrouter'
        ? {
            'HTTP-Referer': 'https://alloy-ide.cloud',
            'X-Title': 'Alloy IDE Desktop & Web Agents',
          }
        : {};
    output = await callOpenAiCompatible(
      endpoint,
      resolved.apiKey,
      resolved.effectiveModel,
      systemInstruction,
      opts,
      extraHeaders
    );
  }

  return {
    content: output.content,
    mode: resolved.mode,
    provider: opts.provider,
    model: opts.model,
    latencyMs: Date.now() - startedAt,
    tokens: output.tokens,
    citations: output.citations,
    proposedChanges: parseFileProposals(output.content),
    suggestedCommands: parseSuggestedCommands(output.content),
  };
}

export async function testProviderKey(
  provider: ProviderId,
  apiKey: string
): Promise<{ ok: boolean; message: string }> {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return { ok: false, message: 'API anahtarı boş olamaz.' };
  }
  try {
    const meta = PROVIDERS_CATALOG.find((p) => p.id === provider);
    const model = meta?.models[meta.models.length - 1]?.id || 'gpt-6-luna';
    const res = await executeAiCall({
      provider,
      model,
      systemPrompt: 'Reply with OK only.',
      userPrompt: 'Say OK.',
      maxTokens: 16,
      temperature: 0,
      thinkingEffort: 'low',
      userKeys: { [provider]: trimmed },
      allowCodeEdits: false,
    });
    return {
      ok: true,
      message: `${meta?.name || provider} bağlantısı doğrulandı (${res.latencyMs}ms).`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Bilinmeyen bağlantı hatası',
    };
  }
}
