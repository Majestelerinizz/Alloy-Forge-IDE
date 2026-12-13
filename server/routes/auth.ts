import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import type { BillingCycle, PlanTier, Project } from '../../shared/types.js';
import { createTemplateFiles, PLAN_CATALOG } from '../data/catalog.js';
import { requireAuth, signToken, type AuthRequest } from '../middleware/auth.js';
import { db, sanitizeUser, type StoredUser } from '../storage/db.js';

const router = Router();

function ensureStarterProject(userId: string): Project {
  const existing = db.getProjectsByUser(userId);
  if (existing.length > 0) return existing[0];
  const now = new Date().toISOString();
  const starter: Project = {
    id: uuidv4(),
    userId,
    name: 'NovaPulse SaaS Paneli',
    template: 'saas-web',
    description: 'Başlangıç projesi',
    files: createTemplateFiles('saas-web'),
    createdAt: now,
    updatedAt: now,
  };
  return db.saveProject(starter);
}

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body as {
    name?: string;
    email?: string;
    password?: string;
  };
  if (!name?.trim() || !email?.trim() || !password || password.length < 4) {
    res.status(400).json({ error: 'Ad, e-posta ve en az 4 karakterli şifre zorunludur.' });
    return;
  }
  const existing = db.getUserByEmail(email.trim());
  if (existing) {
    res.status(409).json({ error: 'Bu e-posta adresi ile zaten bir hesap var.' });
    return;
  }

  const proPlan = PLAN_CATALOG.find((p) => p.id === 'free') || PLAN_CATALOG[0];
  const passwordHash = await bcrypt.hash(password, 8);
  const newUser: StoredUser = {
    id: uuidv4(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
    plan: 'free',
    billingCycle: 'monthly',
    credits: proPlan.creditsPerMonth,
    maxCredits: proPlan.creditsPerMonth,
    windowCreditsMax: proPlan.windowCredits5h,
    windowCreditsRemaining: proPlan.windowCredits5h,
    windowResetAt: new Date(Date.now() + 5 * 3600 * 1000).toISOString(),
    totalTokensUsed: 0,
    usageByModel: {},
    createdAt: new Date().toISOString(),
  };
  db.createUser(newUser);
  ensureStarterProject(newUser.id);
  const token = signToken(newUser.id);
  res.status(201).json({ token, user: sanitizeUser(newUser) });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email?.trim() || !password) {
    res.status(400).json({ error: 'E-posta ve şifre gereklidir.' });
    return;
  }
  const user = db.getUserByEmail(email.trim());
  if (!user) {
    res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
    return;
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'E-posta veya şifre hatalı.' });
    return;
  }
  ensureStarterProject(user.id);
  const token = signToken(user.id);
  res.json({ token, user: sanitizeUser(user) });
});

router.post('/demo', async (_req, res) => {
  const demoEmail = 'founder@alloy-ide.cloud';
  let user = db.getUserByEmail(demoEmail);
  if (!user) {
    const proPlan = PLAN_CATALOG.find((p) => p.id === 'pro') || PLAN_CATALOG[1];
    const passwordHash = await bcrypt.hash('alloy-demo-2026', 6);
    user = db.createUser({
      id: 'user-demo-founder',
      name: 'Alloy Kurucu (Pro)',
      email: demoEmail,
      passwordHash,
      plan: 'pro',
      billingCycle: 'monthly',
      credits: proPlan.creditsPerMonth,
      maxCredits: proPlan.creditsPerMonth,
      windowCreditsMax: proPlan.windowCredits5h,
      windowCreditsRemaining: proPlan.windowCredits5h,
      windowResetAt: new Date(Date.now() + 5 * 3600 * 1000).toISOString(),
      totalTokensUsed: 0,
      usageByModel: {},
      createdAt: new Date().toISOString(),
    });
  }
  ensureStarterProject(user.id);
  const token = signToken(user.id);
  res.json({ token, user: sanitizeUser(user) });
});

router.get('/me', requireAuth, (req: AuthRequest, res) => {
  const user = db.getUserById(req.userId!);
  if (!user) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }
  res.json({ user: sanitizeUser(user) });
});

router.post('/plan', requireAuth, (req: AuthRequest, res) => {
  const { plan, billingCycle = 'monthly' } = req.body as {
    plan?: PlanTier;
    billingCycle?: BillingCycle;
  };
  if (!plan || !PLAN_CATALOG.some((p) => p.id === plan)) {
    res.status(400).json({ error: 'Geçersiz paket seçimi.' });
    return;
  }
  const updated = db.updateUserPlan(req.userId!, plan, billingCycle);
  if (!updated) {
    res.status(404).json({ error: 'Kullanıcı bulunamadı.' });
    return;
  }
  res.json({ user: sanitizeUser(updated) });
});

export default router;
