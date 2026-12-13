import { Router, type Response } from 'express';
import type {
  AgentStepTrace,
  AgentToolName,
  ApiKeysMap,
  ArenaResult,
  PipelineStep,
  ProjectFile,
  ProviderId,
  ThinkingEffort,
} from '../../shared/types.js';
import {
  computeRequestCreditCost,
  executeAiCall,
  resolveExecutionKey,
  testProviderKey,
} from '../ai/providers.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { db } from '../storage/db.js';

const router = Router();
router.use(requireAuth);

function initSse(res: Response): void {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
}

function sendSse(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

router.post('/chat', async (req: AuthRequest, res) => {
  const {
    prompt,
    provider = 'google',
    model = 'gemini-4-neon',
    thinkingEffort = 'medium',
    blueprintId,
    history = [],
    files = [],
    allowCodeEdits = true,
    userKeys = {},
  } = req.body as {
    prompt?: string;
    provider?: ProviderId;
    model?: string;
    thinkingEffort?: ThinkingEffort;
    blueprintId?: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    files?: ProjectFile[];
    allowCodeEdits?: boolean;
    userKeys?: ApiKeysMap;
  };

  if (!prompt?.trim()) {
    res.status(400).json({ error: 'Mesaj boş olamaz.' });
    return;
  }

  const user = db.getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }

  const blueprint = blueprintId ? db.getBlueprintById(blueprintId) : undefined;
  const activeProvider = blueprint ? blueprint.baseProvider : provider;
  const activeModel = blueprint ? blueprint.baseModel : model;
  const resolved = resolveExecutionKey(activeProvider, activeModel, userKeys);

  const hasOwnKey = Boolean(
    userKeys[activeProvider]?.trim() || userKeys.openrouter?.trim()
  );
  if (resolved.mode !== 'sandbox' && !hasOwnKey) {
    if (user.credits <= 0) {
      res.status(402).json({
        error: 'Aylık krediniz tükendi. Pro/Super/Ultra planına yükseltin veya BYOK anahtarı girin.',
      });
      return;
    }
    if (user.windowCreditsRemaining <= 0) {
      res.status(429).json({
        error: '5 saatlik hızlı kullanım pencereniz doldu. Yenilenmeyi bekleyin veya plan yükseltin.',
      });
      return;
    }
  }

  initSse(res);
  sendSse(res, 'meta', {
    provider: activeProvider,
    model: activeModel,
    thinkingEffort,
    blueprintName: blueprint?.name,
    mode: resolved.mode,
  });

  try {
    const result = await executeAiCall({
      provider: activeProvider,
      model: activeModel,
      systemPrompt:
        blueprint?.systemPrompt ||
        'Sen Alloy IDE içinde çalışan kıdemli bir AI yazılım mühendisisin. Türkçe, net ve çalışır çözümler üret.',
      userPrompt: prompt,
      history,
      filesContext: files,
      temperature: blueprint?.temperature ?? 0.35,
      maxTokens: blueprint?.maxTokens ?? 4096,
      thinkingEffort,
      userKeys,
      allowCodeEdits,
      onDelta: (chunk) => {
        sendSse(res, 'delta', { chunk });
      },
    });

    const creditCost = hasOwnKey
      ? 0
      : computeRequestCreditCost(activeProvider, activeModel, thinkingEffort, result.mode);

    const updatedUser = db.recordUsage(
      user.id,
      activeModel,
      creditCost,
      result.tokens
    );

    sendSse(res, 'done', {
      content: result.content,
      mode: result.mode,
      provider: result.provider,
      model: result.model,
      thinkingEffort,
      blueprintName: blueprint?.name,
      latencyMs: result.latencyMs,
      tokens: result.tokens,
      costCredits: creditCost,
      creditsRemaining: updatedUser?.credits ?? user.credits,
      windowCreditsRemaining:
        updatedUser?.windowCreditsRemaining ?? user.windowCreditsRemaining,
      citations: result.citations,
      proposedChanges: result.proposedChanges,
      suggestedCommands: result.suggestedCommands,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI isteği başarısız oldu.';
    sendSse(res, 'error', { error: message });
  } finally {
    res.end();
  }
});

router.post('/pipeline', async (req: AuthRequest, res) => {
  const {
    goal,
    steps,
    thinkingEffort = 'medium',
    files = [],
    userKeys = {},
  } = req.body as {
    goal?: string;
    steps?: PipelineStep[];
    thinkingEffort?: ThinkingEffort;
    files?: ProjectFile[];
    userKeys?: ApiKeysMap;
  };

  if (!goal?.trim() || !Array.isArray(steps) || steps.length === 0) {
    res.status(400).json({ error: 'Hedef ve en az 1 pipeline adımı gerekli.' });
    return;
  }

  const user = db.getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }

  initSse(res);

  let accumulatedNotes = '';
  let totalCreditsUsed = 0;
  let totalTokens = 0;

  try {
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const blueprint = step.blueprintId
        ? db.getBlueprintById(step.blueprintId)
        : undefined;
      const provider = blueprint ? blueprint.baseProvider : step.provider;
      const model = blueprint ? blueprint.baseModel : step.model;
      const resolved = resolveExecutionKey(provider, model, userKeys);

      sendSse(res, 'step_start', {
        stepIndex: i,
        stepId: step.id,
        title: step.title,
        role: step.role,
        provider,
        model,
        mode: resolved.mode,
      });

      const stepPrompt =
        `ANA HEDEF:\n${goal}\n\n` +
        `SENİN ROLÜN (${step.role} - ${step.title}):\n${step.instruction}\n\n` +
        (accumulatedNotes
          ? `ÖNCEKİ ADIMLARIN ÇIKTILARI:\n${accumulatedNotes.slice(-8000)}\n\n`
          : '') +
        `Yukarıdaki bağlama dayanarak görevini tamamla.`;

      const isFinalOrBuilder =
        i === steps.length - 1 ||
        step.role.toLowerCase().includes('build') ||
        step.role.toLowerCase().includes('engineer') ||
        step.role.toLowerCase().includes('audit');

      const result = await executeAiCall({
        provider,
        model,
        systemPrompt:
          blueprint?.systemPrompt ||
          `Sen bir Synapse Çoklu-AI Pipeline ajanısın. Görevin: ${step.role}.`,
        userPrompt: stepPrompt,
        filesContext: files,
        temperature: blueprint?.temperature ?? 0.3,
        maxTokens: blueprint?.maxTokens ?? 4096,
        thinkingEffort,
        userKeys,
        allowCodeEdits: isFinalOrBuilder,
        onDelta: (chunk) => {
          sendSse(res, 'step_delta', { stepId: step.id, chunk });
        },
      });

      accumulatedNotes += `\n\n--- [${step.title} | ${provider}/${model}] ---\n${result.content}`;
      totalTokens += result.tokens;

      const isOwnKey = Boolean(
        userKeys[provider]?.trim() || userKeys.openrouter?.trim()
      );
      const stepCost = isOwnKey
        ? 0
        : computeRequestCreditCost(provider, model, thinkingEffort, result.mode);
      totalCreditsUsed += stepCost;
      db.recordUsage(user.id, model, stepCost, result.tokens);

      sendSse(res, 'step_done', {
        stepId: step.id,
        content: result.content,
        mode: result.mode,
        latencyMs: result.latencyMs,
        tokens: result.tokens,
        costCredits: stepCost,
        citations: result.citations,
        proposedChanges: result.proposedChanges,
      });
    }

    const latestUser = db.getUserById(user.id);
    sendSse(res, 'pipeline_done', {
      totalTokens,
      totalCreditsUsed,
      creditsRemaining: latestUser?.credits ?? user.credits,
      windowCreditsRemaining:
        latestUser?.windowCreditsRemaining ?? user.windowCreditsRemaining,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Pipeline çalıştırılırken hata oluştu.';
    sendSse(res, 'error', { error: message });
  } finally {
    res.end();
  }
});

router.post('/arena', async (req: AuthRequest, res) => {
  const {
    prompt,
    slots,
    thinkingEffort = 'medium',
    files = [],
    allowCodeEdits = true,
    userKeys = {},
  } = req.body as {
    prompt?: string;
    slots?: Array<{
      slotId: string;
      provider: ProviderId;
      model: string;
      blueprintId?: string;
    }>;
    thinkingEffort?: ThinkingEffort;
    files?: ProjectFile[];
    allowCodeEdits?: boolean;
    userKeys?: ApiKeysMap;
  };

  if (!prompt?.trim() || !Array.isArray(slots) || slots.length < 2) {
    res.status(400).json({ error: 'Arena için prompt ve en az 2 model seçilmelidir.' });
    return;
  }

  const user = db.getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }

  const results: ArenaResult[] = await Promise.all(
    slots.slice(0, 3).map(async (slot) => {
      const bp = slot.blueprintId ? db.getBlueprintById(slot.blueprintId) : undefined;
      const provider = bp ? bp.baseProvider : slot.provider;
      const model = bp ? bp.baseModel : slot.model;
      try {
        const resCall = await executeAiCall({
          provider,
          model,
          systemPrompt:
            bp?.systemPrompt ||
            'Sen Alloy Arena modunda yarışan uzman bir yazılım mühendisisin. En temiz, hızlı ve çalışır çözümü üret.',
          userPrompt: prompt,
          filesContext: files,
          temperature: bp?.temperature ?? 0.35,
          maxTokens: bp?.maxTokens ?? 4096,
          thinkingEffort,
          userKeys,
          allowCodeEdits,
        });
        const isOwnKey = Boolean(
          userKeys[provider]?.trim() || userKeys.openrouter?.trim()
        );
        const costCredits = isOwnKey
          ? 0
          : computeRequestCreditCost(provider, model, thinkingEffort, resCall.mode);
        db.recordUsage(user.id, model, costCredits, resCall.tokens);
        return {
          slotId: slot.slotId,
          provider,
          model,
          blueprintName: bp?.name,
          content: resCall.content,
          mode: resCall.mode,
          latencyMs: resCall.latencyMs,
          tokens: resCall.tokens,
          costCredits,
          citations: resCall.citations,
          proposedChanges: resCall.proposedChanges,
        };
      } catch (err) {
        return {
          slotId: slot.slotId,
          provider,
          model,
          blueprintName: bp?.name,
          content: '',
          mode: 'live',
          latencyMs: 0,
          tokens: 0,
          costCredits: 0,
          proposedChanges: [],
          error: err instanceof Error ? err.message : 'Model yanıt veremedi.',
        };
      }
    })
  );

  const latestUser = db.getUserById(user.id);
  res.json({
    results,
    creditsRemaining: latestUser?.credits ?? user.credits,
    windowCreditsRemaining:
      latestUser?.windowCreditsRemaining ?? user.windowCreditsRemaining,
  });
});

const VALID_AGENT_TOOLS = new Set<AgentToolName>([
  'list_files',
  'read_file',
  'search_code',
  'edit_file',
  'run_command',
  'finish',
]);

function extractAgentDecision(rawText: string): {
  thought: string;
  tool: AgentToolName;
  args: Record<string, string>;
} {
  let cleaned = rawText.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) cleaned = fenceMatch[1].trim();
  const objMatch = cleaned.match(/\{[\s\S]*\}/);
  if (objMatch) cleaned = objMatch[0];

  try {
    const parsed = JSON.parse(cleaned) as {
      thought?: unknown;
      tool?: unknown;
      args?: Record<string, unknown>;
    };
    const rawTool = String(parsed.tool || 'finish') as AgentToolName;
    const tool = VALID_AGENT_TOOLS.has(rawTool) ? rawTool : 'finish';
    const args: Record<string, string> = {};
    if (parsed.args && typeof parsed.args === 'object') {
      for (const [k, v] of Object.entries(parsed.args)) {
        args[k] = typeof v === 'string' ? v : JSON.stringify(v);
      }
    }
    return {
      thought: String(parsed.thought || 'Adım analiz edildi.'),
      tool,
      args,
    };
  } catch {
    return {
      thought: 'Model metin yanıtı döndürdü.',
      tool: 'finish',
      args: { summary: rawText },
    };
  }
}

router.post('/agent-step', async (req: AuthRequest, res) => {
  const {
    goal,
    provider = 'google',
    model = 'gemini-4-neon',
    thinkingEffort = 'medium',
    blueprintId,
    workspaceFiles = [],
    stepHistory = [],
    userKeys = {},
  } = req.body as {
    goal?: string;
    provider?: ProviderId;
    model?: string;
    thinkingEffort?: ThinkingEffort;
    blueprintId?: string;
    workspaceFiles?: string[];
    stepHistory?: AgentStepTrace[];
    userKeys?: ApiKeysMap;
  };

  if (!goal?.trim()) {
    res.status(400).json({ error: 'Görev (goal) boş olamaz.' });
    return;
  }

  const user = db.getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }

  const blueprint = blueprintId ? db.getBlueprintById(blueprintId) : undefined;
  const activeProvider = blueprint ? blueprint.baseProvider : provider;
  const activeModel = blueprint ? blueprint.baseModel : model;
  const resolved = resolveExecutionKey(activeProvider, activeModel, userKeys);

  const hasOwnKey = Boolean(
    userKeys[activeProvider]?.trim() || userKeys.openrouter?.trim()
  );
  if (resolved.mode !== 'sandbox' && !hasOwnKey) {
    if (user.credits <= 0) {
      res.status(402).json({ error: 'Aylık krediniz tükendi.' });
      return;
    }
    if (user.windowCreditsRemaining <= 0) {
      res.status(429).json({ error: '5 saatlik hızlı kullanım pencereniz doldu.' });
      return;
    }
  }

  const startedAt = Date.now();

  if (resolved.mode === 'sandbox') {
    const stepIdx = stepHistory.length;
    const goalLower = goal.toLowerCase();
    const mentionedFile = goal.match(
      /([a-zA-Z0-9_./\\-]+\.(?:json|tsx|ts|jsx|js|py|md|css|html))\b/i
    )?.[1];

    let decision: { thought: string; tool: AgentToolName; args: Record<string, string> };

    if (stepIdx === 0) {
      if (mentionedFile) {
        decision = {
          thought: `İlk adımda hedefte geçen "${mentionedFile}" dosyasını diskten okuyup inceliyorum.`,
          tool: 'read_file',
          args: { path: mentionedFile.replace(/\\/g, '/') },
        };
      } else if (workspaceFiles.length === 0) {
        decision = {
          thought: 'Çalışma alanındaki dosya yapısını görmek için dosyaları listeliyorum.',
          tool: 'list_files',
          args: {},
        };
      } else {
        const target =
          workspaceFiles.find((f) => f === 'package.json') || workspaceFiles[0];
        decision = {
          thought: `Proje bağlamını doğrulamak için "${target}" dosyasını okuyorum.`,
          tool: 'read_file',
          args: { path: target },
        };
      }
    } else if (stepIdx === 1) {
      const searchKw =
        mentionedFile?.split('/').pop()?.replace(/\.\w+$/, '') ||
        goal.split(/\s+/).find((w) => w.length > 4) ||
        'export';
      decision = {
        thought: `İlgili referansları görmek için çalışma alanında "${searchKw}" arıyorum.`,
        tool: 'search_code',
        args: { query: searchKw },
      };
    } else if (stepIdx === 2) {
      const wantsTsc = goalLower.includes('ts') || goalLower.includes('hata') || goalLower.includes('error');
      const cmd = wantsTsc ? 'npx tsc --noEmit' : 'npm run build';
      decision = {
        thought: `Projenin gerçekten derlendiğini doğrulamak için terminalde "${cmd}" çalıştırıyorum.`,
        tool: 'run_command',
        args: { command: cmd },
      };
    } else {
      const lastRun = [...stepHistory].reverse().find((s) => s.tool === 'run_command');
      const filesChecked = stepHistory
        .filter((s) => s.tool === 'read_file' || s.tool === 'list_files')
        .map((s) => s.args.path || 'workspace')
        .join(', ');
      const buildStatus = lastRun
        ? lastRun.exitCode === 0
          ? `Terminal komutu (\`${lastRun.args.command}\`) **Exit 0** ile hatasız tamamlandı.`
          : `Terminal komutu (\`${lastRun.args.command}\`) **Exit ${lastRun.exitCode}** ile çıktı üretti:\n\`\`\`\n${lastRun.output.slice(0, 600)}\n\`\`\``
        : 'Araç adımları tamamlandı.';

      decision = {
        thought: 'Gerçek dosya ve terminal çıktıları toplandı, özet raporu tamamlıyorum.',
        tool: 'finish',
        args: {
          summary:
            `**Otonom Ajan Döngüsü Tamamlandı** (\`${activeModel}\` · Sandbox Yerel Araç Modu)\n\n` +
            `- **İncelenen Bağlam:** ${filesChecked || 'Proje ağacı'}\n` +
            `- **Gerçek Doğrulama:** ${buildStatus}\n\n` +
            `*Not:* Şu an disk okuma, kod arama ve terminal çalıştırma araçları **gerçekten** yerel bilgisayarında çalıştı. Otonom kod yazma/hata düzeltme (\`edit_file\`) kararları için **API Key Bağla** panelinden OpenRouter veya Gemini anahtarı bağlayabilirsin.`,
        },
      };
    }

    res.json({
      ...decision,
      mode: 'sandbox',
      provider: activeProvider,
      model: activeModel,
      latencyMs: Date.now() - startedAt,
      tokens: 0,
      creditsRemaining: user.credits,
      windowCreditsRemaining: user.windowCreditsRemaining,
    });
    return;
  }

  // Live / OpenRouter autonomous loop step
  const systemPrompt = [
    'Sen Alloy Forge IDE içinde çalışan otonom bir yazılım mühendisliği ajanısın.',
    'Her adımda YALNIZCA geçerli tek bir JSON nesnesi döndür; ekstra açıklama veya markdown dışı metin yazma.',
    'JSON formatı:',
    '{"thought":"kısa Türkçe düşünce","tool":"list_files|read_file|search_code|edit_file|run_command|finish","args":{...}}',
    'Araçlar:',
    '- list_files: args: {} (proje dosyalarını listeler)',
    '- read_file: args: {"path":"goreceli/dosya/yolu"}',
    '- search_code: args: {"query":"aranacak metin veya sembol"}',
    '- edit_file: args: {"path":"goreceli/dosya/yolu","content":"dosyanın tam güncel içeriği"}',
    '- run_command: args: {"command":"çalıştırılacak güvenli terminal komutu örn: npm run build veya npx tsc --noEmit"}',
    '- finish: args: {"summary":"Kullanıcıya Türkçe net ve eksiksiz final raporu"}',
    'Kurallar: Değişiklik yapmadan önce dosyayı read_file ile oku; edit_file sonrasında run_command ile build/test doğrula; hata görürsen tekrar okuyup düzelt; bitince finish çağır.',
  ].join('\n');

  const historySummary = stepHistory
    .map(
      (st) =>
        `Adım ${st.step} [${st.tool}] (${st.status}):\nArgs: ${JSON.stringify(st.args)}\nÇıktı:\n${st.output.slice(0, 2600)}`
    )
    .join('\n\n---\n\n');

  const userPrompt = [
    `HEDEF: ${goal}`,
    `ÇALIŞMA ALANI ÖRNEK DOSYALARI (${workspaceFiles.length}): ${workspaceFiles.slice(0, 45).join(', ')}`,
    historySummary ? `ÖNCEKİ ADIMLAR:\n${historySummary}` : 'Henüz adım çalıştırılmadı. İlk adımı seç.',
  ].join('\n\n');

  try {
    const result = await executeAiCall({
      provider: activeProvider,
      model: activeModel,
      systemPrompt,
      userPrompt,
      temperature: 0.2,
      maxTokens: 4096,
      thinkingEffort,
      userKeys,
      allowCodeEdits: true,
    });

    const decision = extractAgentDecision(result.content);
    const creditCost = hasOwnKey
      ? 0
      : computeRequestCreditCost(activeProvider, activeModel, thinkingEffort, result.mode);
    const updatedUser = db.recordUsage(
      user.id,
      activeModel,
      creditCost,
      result.tokens
    );

    res.json({
      ...decision,
      mode: result.mode,
      provider: result.provider,
      model: result.model,
      latencyMs: result.latencyMs,
      tokens: result.tokens,
      creditsRemaining: updatedUser?.credits ?? user.credits,
      windowCreditsRemaining:
        updatedUser?.windowCreditsRemaining ?? user.windowCreditsRemaining,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Otonom adım çalıştırılamadı.',
    });
  }
});

router.post('/test-key', async (req, res) => {
  const { provider, apiKey } = req.body as {
    provider?: ProviderId;
    apiKey?: string;
  };
  if (!provider || !apiKey) {
    res.status(400).json({ ok: false, message: 'Sağlayıcı ve API anahtarı gerekli.' });
    return;
  }
  const result = await testProviderKey(provider, apiKey);
  res.json(result);
});

export default router;
