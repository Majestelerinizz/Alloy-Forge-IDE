import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type {
  AutomationJob,
  BillingCycle,
  PlanTier,
  ProviderId,
} from '../../shared/types.js';
import { executeAiCall } from '../ai/providers.js';
import { PLAN_CATALOG } from '../data/catalog.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { db, sanitizeUser } from '../storage/db.js';

const router = Router();

router.get('/plans', (_req, res) => {
  res.json({ plans: PLAN_CATALOG });
});

router.use(requireAuth);

router.get('/usage', (req: AuthRequest, res) => {
  const user = db.getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }
  const profile = sanitizeUser(user);
  const currentPlan =
    PLAN_CATALOG.find((p) => p.id === profile.plan) || PLAN_CATALOG[0];
  res.json({
    user: profile,
    plan: currentPlan,
  });
});

router.post('/subscribe', (req: AuthRequest, res) => {
  const { plan, billingCycle = 'monthly' } = req.body as {
    plan?: PlanTier;
    billingCycle?: BillingCycle;
  };
  const validPlan = PLAN_CATALOG.some((p) => p.id === plan);
  if (!validPlan || !plan) {
    res.status(400).json({ error: 'Geçersiz abonelik paketi.' });
    return;
  }
  const cycle: BillingCycle = billingCycle === 'yearly' ? 'yearly' : 'monthly';
  const updated = db.updateUserPlan(req.userId!, plan, cycle);
  if (!updated) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }
  res.json({ user: sanitizeUser(updated) });
});

router.get('/automations', (req: AuthRequest, res) => {
  res.json({ automations: db.getAutomations(req.userId!) });
});

router.post('/automations', (req: AuthRequest, res) => {
  const { name, schedule, prompt, provider, model } = req.body as {
    name?: string;
    schedule?: string;
    prompt?: string;
    provider?: ProviderId;
    model?: string;
  };
  if (!name?.trim() || !prompt?.trim()) {
    res.status(400).json({ error: 'Otomasyon adı ve talimatı zorunludur.' });
    return;
  }
  const job: AutomationJob = {
    id: `auto-${uuidv4().slice(0, 8)}`,
    userId: req.userId!,
    name: name.trim(),
    schedule: schedule?.trim() || 'Her gün 09:00',
    prompt: prompt.trim(),
    provider: provider || 'deepseek',
    model: model || 'deepseek/deepseek-v4-pro',
    enabled: true,
    createdAt: new Date().toISOString(),
  };
  db.saveAutomation(job);
  res.status(201).json({ automation: job });
});

router.patch('/automations/:id', (req: AuthRequest, res) => {
  const jobs = db.getAutomations(req.userId!);
  const existing = jobs.find((j) => j.id === String(req.params.id));
  if (!existing) {
    res.status(404).json({ error: 'Otomasyon bulunamadı.' });
    return;
  }
  const patch = req.body as Partial<AutomationJob>;
  const updated = { ...existing, ...patch, id: existing.id, userId: existing.userId };
  db.saveAutomation(updated);
  res.json({ automation: updated });
});

router.delete('/automations/:id', (req: AuthRequest, res) => {
  const ok = db.deleteAutomation(String(req.params.id), req.userId!);
  if (!ok) {
    res.status(404).json({ error: 'Silinecek otomasyon bulunamadı.' });
    return;
  }
  res.json({ ok: true });
});

router.post('/automations/:id/run', async (req: AuthRequest, res) => {
  const jobs = db.getAutomations(req.userId!);
  const job = jobs.find((j) => j.id === String(req.params.id));
  if (!job) {
    res.status(404).json({ error: 'Otomasyon bulunamadı.' });
    return;
  }
  try {
    const result = await executeAiCall({
      provider: job.provider,
      model: job.model,
      systemPrompt: 'Sen Alloy Automations arka plan ajanısın. Kısa ve net rapor üret.',
      userPrompt: job.prompt,
      thinkingEffort: 'medium',
      allowCodeEdits: false,
    });
    const updated: AutomationJob = {
      ...job,
      lastRunAt: new Date().toISOString(),
      lastSummary: result.content.slice(0, 600),
    };
    db.saveAutomation(updated);
    res.json({ automation: updated, mode: result.mode });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Otomasyon çalıştırılamadı.',
    });
  }
});

export default router;
