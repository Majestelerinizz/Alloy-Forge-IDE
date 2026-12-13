import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type {
  CustomModelBlueprint,
  OpenVsxExtension,
  PipelinePreset,
  ProviderStatus,
} from '../../shared/types.js';
import { getEnvKeyForProvider } from '../ai/providers.js';
import { PROVIDERS_CATALOG } from '../data/catalog.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { db, sanitizeUser } from '../storage/db.js';

const router = Router();

router.get('/providers', (_req, res) => {
  const hasOpenRouter = Boolean(getEnvKeyForProvider('openrouter'));
  const providers: ProviderStatus[] = PROVIDERS_CATALOG.map((p) => {
    const configured = Boolean(getEnvKeyForProvider(p.id));
    return {
      id: p.id,
      name: p.name,
      company: p.company,
      region: p.region,
      color: p.color,
      configured,
      viaOpenRouter: !configured && hasOpenRouter && p.id !== 'openrouter',
      consoleUrl: p.consoleUrl,
      docsHint: p.docsHint,
      models: p.models,
    };
  });
  res.json({ providers, hasOpenRouter });
});

const ALLOWED_ENV_KEYS = new Set([
  'OPENROUTER_API_KEY',
  'OPENAI_API_KEY',
  'ANTHROPIC_API_KEY',
  'GEMINI_API_KEY',
  'XAI_API_KEY',
  'PERPLEXITY_API_KEY',
  'DEEPSEEK_API_KEY',
  'QWEN_API_KEY',
  'KIMI_API_KEY',
  'GLM_API_KEY',
]);

function isLoopbackIp(ip: string | undefined): boolean {
  if (!ip) return false;
  return (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip === '::ffff:127.0.0.1' ||
    ip.startsWith('127.')
  );
}

router.post('/save-env', (req, res) => {
  const remoteIp = req.ip || req.socket.remoteAddress;
  if (!isLoopbackIp(remoteIp)) {
    res.status(403).json({
      error: 'Güvenlik: Yerel .env kaydı sadece localhost üzerinden yapılabilir.',
    });
    return;
  }

  const body = req.body as { keys?: Record<string, unknown> };
  const incoming = body?.keys;
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    res.status(400).json({ error: 'Geçersiz payload: keys nesnesi gerekli.' });
    return;
  }

  const sanitized: Record<string, string> = {};
  for (const [k, rawVal] of Object.entries(incoming)) {
    if (!ALLOWED_ENV_KEYS.has(k)) {
      res.status(400).json({ error: `İzin verilmeyen env anahtarı: ${k}` });
      return;
    }
    if (typeof rawVal !== 'string') {
      res.status(400).json({ error: `${k} değeri metin olmalıdır.` });
      return;
    }
    const cleanVal = rawVal.replace(/[\r\n]/g, '').trim();
    if (cleanVal) {
      sanitized[k] = cleanVal;
    }
  }

  if (Object.keys(sanitized).length === 0) {
    res.status(400).json({ error: 'Kaydedilecek geçerli bir API anahtarı girilmedi.' });
    return;
  }

  const envPath = path.resolve(process.cwd(), '.env');
  let lines: string[] = [];
  if (fs.existsSync(envPath)) {
    lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
  } else {
    lines = [
      `PORT=${process.env.PORT || '3001'}`,
      `JWT_SECRET=${process.env.JWT_SECRET || 'alloy_dev_secret_change_in_production_2026'}`,
    ];
  }

  for (const [key, val] of Object.entries(sanitized)) {
    process.env[key] = val;
    const prefix = `${key}=`;
    const idx = lines.findIndex((l) => l.startsWith(prefix));
    if (idx >= 0) {
      lines[idx] = `${key}=${val}`;
    } else {
      lines.push(`${key}=${val}`);
    }
  }

  const finalBody = lines.filter((l, i, arr) => i < arr.length - 1 || l !== '').join('\n') + '\n';
  fs.writeFileSync(envPath, finalBody, 'utf-8');

  res.json({
    ok: true,
    savedKeys: Object.keys(sanitized),
    envPath,
  });
});

router.get('/openvsx/search', async (req, res) => {
  try {
    const query = String(req.query.query || '').trim();
    const category = String(req.query.category || '').trim();
    const sortBy =
      String(req.query.sortBy || 'downloadCount') === 'relevance'
        ? 'relevance'
        : 'downloadCount';

    const params = new URLSearchParams({
      size: '24',
      sortBy,
      sortOrder: 'desc',
    });
    if (query) params.set('query', query);
    if (category) params.set('category', category);

    const apiRes = await fetch(`https://open-vsx.org/api/-/search?${params.toString()}`);
    if (!apiRes.ok) {
      res.status(502).json({ error: `OpenVSX arama hatası (${apiRes.status})` });
      return;
    }
    const data = (await apiRes.json()) as {
      extensions?: Array<{
        namespace?: string;
        name?: string;
        displayName?: string;
        description?: string;
        version?: string;
        downloadCount?: number;
        averageRating?: number;
        categories?: string[];
        timestamp?: string;
        files?: { icon?: string; download?: string };
      }>;
    };

    const extensions: OpenVsxExtension[] = (data.extensions || []).map((ext) => {
      const ns = ext.namespace || 'community';
      const name = ext.name || 'extension';
      return {
        namespace: ns,
        name,
        id: `${ns}.${name}`,
        displayName: ext.displayName || name,
        description: ext.description || '',
        version: ext.version || '1.0.0',
        downloadCount: ext.downloadCount || 0,
        averageRating: ext.averageRating,
        iconUrl: ext.files?.icon,
        downloadUrl: ext.files?.download,
        publisher: ns,
        categories: ext.categories || [],
        timestamp: ext.timestamp,
      };
    });

    res.json({ extensions });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'OpenVSX bağlantısı kurulamadı.',
    });
  }
});

router.get('/openvsx/detail/:namespace/:name', async (req, res) => {
  try {
    const namespace = String(req.params.namespace);
    const name = String(req.params.name);
    const apiRes = await fetch(
      `https://open-vsx.org/api/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`
    );
    if (!apiRes.ok) {
      res.status(502).json({ error: `OpenVSX detay hatası (${apiRes.status})` });
      return;
    }
    const meta = (await apiRes.json()) as {
      displayName?: string;
      description?: string;
      version?: string;
      downloadCount?: number;
      averageRating?: number;
      categories?: string[];
      repository?: string;
      license?: string;
      homepage?: string;
      timestamp?: string;
      dependencies?: Array<{ namespace?: string; extension?: string }>;
      files?: { icon?: string; download?: string; readme?: string; changelog?: string };
    };

    let readme = '';
    if (meta.files?.readme) {
      try {
        const r = await fetch(meta.files.readme);
        if (r.ok) readme = (await r.text()).slice(0, 14000);
      } catch {
        // Ignore README error
      }
    }

    let changelog = '';
    if (meta.files?.changelog) {
      try {
        const c = await fetch(meta.files.changelog);
        if (c.ok) changelog = (await c.text()).slice(0, 8000);
      } catch {
        // Ignore changelog error
      }
    }

    const extension: OpenVsxExtension = {
      namespace,
      name,
      id: `${namespace}.${name}`,
      displayName: meta.displayName || name,
      description: meta.description || '',
      version: meta.version || '1.0.0',
      downloadCount: meta.downloadCount || 0,
      averageRating: meta.averageRating,
      iconUrl: meta.files?.icon,
      downloadUrl: meta.files?.download,
      publisher: namespace,
      categories: meta.categories || [],
      repository: meta.repository,
      license: meta.license,
      homepage: meta.homepage,
      timestamp: meta.timestamp,
      dependencies: (meta.dependencies || [])
        .map((d) =>
          d.namespace && d.extension ? `${d.namespace}.${d.extension}` : ''
        )
        .filter(Boolean),
      readme,
      changelog,
    };

    res.json({ extension });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'OpenVSX detay alınamadı.',
    });
  }
});

router.use(requireAuth);

router.get('/blueprints', (req: AuthRequest, res) => {
  const blueprints = db.getBlueprints(req.userId!);
  res.json({ blueprints });
});

router.post('/blueprints', (req: AuthRequest, res) => {
  const user = db.getUserById(req.userId!);
  const body = req.body as Partial<CustomModelBlueprint>;
  if (!body.name?.trim() || !body.baseProvider || !body.baseModel) {
    res.status(400).json({ error: 'Model adı, sağlayıcı ve temel model zorunludur.' });
    return;
  }
  const bp: CustomModelBlueprint = {
    id: body.id || `bp-${uuidv4().slice(0, 8)}`,
    userId: req.userId!,
    name: body.name.trim(),
    tagline: body.tagline?.trim() || 'Özel Synapse AI Modeli',
    baseProvider: body.baseProvider,
    baseModel: body.baseModel,
    systemPrompt:
      body.systemPrompt?.trim() ||
      'Sen Alloy IDE içinde çalışan uzman bir yazılım geliştirme ajanısın.',
    temperature: typeof body.temperature === 'number' ? body.temperature : 0.35,
    maxTokens: typeof body.maxTokens === 'number' ? body.maxTokens : 4096,
    color: body.color || '#38BDF8',
    icon: body.icon || 'Sparkles',
    capabilities: body.capabilities || {
      readFiles: true,
      editFiles: true,
      webSearch: body.baseProvider === 'perplexity',
      codeReview: true,
    },
    isPublic: Boolean(body.isPublic),
    authorName: user ? sanitizeUser(user).name : 'Developer',
    createdAt: new Date().toISOString(),
  };
  db.saveBlueprint(bp);
  res.status(201).json({ blueprint: bp });
});

router.put('/blueprints/:id', (req: AuthRequest, res) => {
  const existing = db.getBlueprintById(String(req.params.id));
  if (!existing || (existing.userId !== req.userId && existing.userId !== 'system')) {
    res.status(404).json({ error: 'Model taslağı bulunamadı.' });
    return;
  }
  if (existing.userId === 'system') {
    res.status(403).json({
      error: 'Sistem modelleri doğrudan düzenlenemez; kopya oluşturabilirsiniz.',
    });
    return;
  }
  const body = req.body as Partial<CustomModelBlueprint>;
  const updated: CustomModelBlueprint = {
    ...existing,
    ...body,
    id: existing.id,
    userId: existing.userId,
  };
  db.saveBlueprint(updated);
  res.json({ blueprint: updated });
});

router.delete('/blueprints/:id', (req: AuthRequest, res) => {
  const ok = db.deleteBlueprint(String(req.params.id), req.userId!);
  if (!ok) {
    res.status(404).json({ error: 'Silinecek özel model bulunamadı.' });
    return;
  }
  res.json({ ok: true });
});

router.get('/pipelines', (req: AuthRequest, res) => {
  const pipelines = db.getPipelines(req.userId!);
  res.json({ pipelines });
});

router.post('/pipelines', (req: AuthRequest, res) => {
  const body = req.body as Partial<PipelinePreset>;
  if (!body.name?.trim() || !Array.isArray(body.steps) || body.steps.length === 0) {
    res.status(400).json({ error: 'Pipeline adı ve en az 1 adım zorunludur.' });
    return;
  }
  const preset: PipelinePreset = {
    id: body.id || `pipe-${uuidv4().slice(0, 8)}`,
    userId: req.userId!,
    name: body.name.trim(),
    description: body.description?.trim() || 'Özel çoklu AI zinciri',
    steps: body.steps,
  };
  db.savePipeline(preset);
  res.status(201).json({ pipeline: preset });
});

router.delete('/pipelines/:id', (req: AuthRequest, res) => {
  const ok = db.deletePipeline(String(req.params.id), req.userId!);
  if (!ok) {
    res.status(404).json({ error: 'Silinecek pipeline bulunamadı.' });
    return;
  }
  res.json({ ok: true });
});

export default router;
