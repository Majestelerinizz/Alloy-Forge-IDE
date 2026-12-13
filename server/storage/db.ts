import fs from 'node:fs';
import path from 'node:path';
import type {
  AutomationJob,
  BillingCycle,
  CustomModelBlueprint,
  PipelinePreset,
  PlanTier,
  Project,
  UserProfile,
} from '../../shared/types.js';
import {
  DEFAULT_BLUEPRINTS,
  DEFAULT_PIPELINES,
  PLAN_CATALOG,
} from '../data/catalog.js';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

interface StoreData {
  users: StoredUser[];
  projects: Project[];
  blueprints: CustomModelBlueprint[];
  pipelines: PipelinePreset[];
  automations: AutomationJob[];
}

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function nextWindowResetIso(): string {
  return new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString();
}

function normalizeUser(user: Partial<StoredUser>): StoredUser {
  const planMeta =
    PLAN_CATALOG.find((p) => p.id === user.plan) || PLAN_CATALOG[1];
  const resetTime = user.windowResetAt ? Date.parse(user.windowResetAt) : 0;
  const expired = !resetTime || Date.now() > resetTime;
  return {
    id: user.id || 'user',
    name: user.name || 'Developer',
    email: user.email || 'dev@alloy.cloud',
    passwordHash: user.passwordHash || '',
    plan: planMeta.id,
    billingCycle: user.billingCycle || 'monthly',
    credits:
      typeof user.credits === 'number' ? user.credits : planMeta.creditsPerMonth,
    maxCredits:
      typeof user.maxCredits === 'number'
        ? user.maxCredits
        : planMeta.creditsPerMonth,
    windowCreditsMax: planMeta.windowCredits5h,
    windowCreditsRemaining: expired
      ? planMeta.windowCredits5h
      : typeof user.windowCreditsRemaining === 'number'
        ? user.windowCreditsRemaining
        : planMeta.windowCredits5h,
    windowResetAt: expired
      ? nextWindowResetIso()
      : user.windowResetAt || nextWindowResetIso(),
    totalTokensUsed: user.totalTokensUsed || 0,
    usageByModel: user.usageByModel || {},
    createdAt: user.createdAt || new Date().toISOString(),
  };
}

function ensureStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial: StoreData = {
      users: [],
      projects: [],
      blueprints: [...DEFAULT_BLUEPRINTS],
      pipelines: [...DEFAULT_PIPELINES],
      automations: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      users: (parsed.users ?? []).map(normalizeUser),
      projects: parsed.projects ?? [],
      blueprints: parsed.blueprints?.length
        ? parsed.blueprints
        : [...DEFAULT_BLUEPRINTS],
      pipelines: parsed.pipelines?.length
        ? parsed.pipelines
        : [...DEFAULT_PIPELINES],
      automations: parsed.automations ?? [],
    };
  } catch {
    const fallback: StoreData = {
      users: [],
      projects: [],
      blueprints: [...DEFAULT_BLUEPRINTS],
      pipelines: [...DEFAULT_PIPELINES],
      automations: [],
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

function writeStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function sanitizeUser(user: StoredUser): UserProfile {
  const normalized = normalizeUser(user);
  const { passwordHash: _ignored, ...profile } = normalized;
  return profile;
}

export const db = {
  getUserByEmail(email: string): StoredUser | undefined {
    const store = ensureStore();
    return store.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase()
    );
  },

  getUserById(id: string): StoredUser | undefined {
    const store = ensureStore();
    return store.users.find((u) => u.id === id);
  },

  createUser(user: StoredUser): StoredUser {
    const store = ensureStore();
    const normalized = normalizeUser(user);
    store.users.push(normalized);
    writeStore(store);
    return normalized;
  },

  recordUsage(
    userId: string,
    modelKey: string,
    creditsSpent: number,
    addedTokens = 0
  ): StoredUser | undefined {
    const store = ensureStore();
    const idx = store.users.findIndex((u) => u.id === userId);
    if (idx < 0) return undefined;
    const user = normalizeUser(store.users[idx]);
    user.credits = Math.max(0, Number((user.credits - creditsSpent).toFixed(2)));
    user.windowCreditsRemaining = Math.max(
      0,
      Number((user.windowCreditsRemaining - creditsSpent).toFixed(2))
    );
    user.totalTokensUsed = (user.totalTokensUsed || 0) + addedTokens;
    const prevStat = user.usageByModel[modelKey] || {
      requests: 0,
      credits: 0,
      tokens: 0,
    };
    user.usageByModel[modelKey] = {
      requests: prevStat.requests + 1,
      credits: Number((prevStat.credits + creditsSpent).toFixed(2)),
      tokens: prevStat.tokens + addedTokens,
    };
    store.users[idx] = user;
    writeStore(store);
    return user;
  },

  updateUserPlan(
    userId: string,
    plan: PlanTier,
    billingCycle: BillingCycle = 'monthly'
  ): StoredUser | undefined {
    const store = ensureStore();
    const idx = store.users.findIndex((u) => u.id === userId);
    if (idx < 0) return undefined;
    const planMeta = PLAN_CATALOG.find((p) => p.id === plan) || PLAN_CATALOG[1];
    const user = normalizeUser(store.users[idx]);
    user.plan = planMeta.id;
    user.billingCycle = billingCycle;
    user.maxCredits = planMeta.creditsPerMonth;
    user.credits = planMeta.creditsPerMonth;
    user.windowCreditsMax = planMeta.windowCredits5h;
    user.windowCreditsRemaining = planMeta.windowCredits5h;
    user.windowResetAt = nextWindowResetIso();
    store.users[idx] = user;
    writeStore(store);
    return user;
  },

  getProjectsByUser(userId: string): Project[] {
    return ensureStore().projects.filter((p) => p.userId === userId);
  },

  getProjectById(projectId: string, userId: string): Project | undefined {
    return ensureStore().projects.find(
      (p) => p.id === projectId && p.userId === userId
    );
  },

  saveProject(project: Project): Project {
    const store = ensureStore();
    const idx = store.projects.findIndex((p) => p.id === project.id);
    if (idx >= 0) store.projects[idx] = project;
    else store.projects.push(project);
    writeStore(store);
    return project;
  },

  deleteProject(projectId: string, userId: string): boolean {
    const store = ensureStore();
    const before = store.projects.length;
    store.projects = store.projects.filter(
      (p) => !(p.id === projectId && p.userId === userId)
    );
    if (store.projects.length !== before) {
      writeStore(store);
      return true;
    }
    return false;
  },

  getBlueprints(userId: string): CustomModelBlueprint[] {
    return ensureStore().blueprints.filter(
      (b) => b.userId === 'system' || b.isPublic || b.userId === userId
    );
  },

  getBlueprintById(id: string): CustomModelBlueprint | undefined {
    return ensureStore().blueprints.find((b) => b.id === id);
  },

  saveBlueprint(bp: CustomModelBlueprint): CustomModelBlueprint {
    const store = ensureStore();
    const idx = store.blueprints.findIndex((b) => b.id === bp.id);
    if (idx >= 0) store.blueprints[idx] = bp;
    else store.blueprints.unshift(bp);
    writeStore(store);
    return bp;
  },

  deleteBlueprint(id: string, userId: string): boolean {
    const store = ensureStore();
    const before = store.blueprints.length;
    store.blueprints = store.blueprints.filter(
      (b) => !(b.id === id && b.userId === userId)
    );
    if (store.blueprints.length !== before) {
      writeStore(store);
      return true;
    }
    return false;
  },

  getPipelines(userId: string): PipelinePreset[] {
    return ensureStore().pipelines.filter(
      (p) => p.userId === 'system' || p.userId === userId
    );
  },

  savePipeline(pipeline: PipelinePreset): PipelinePreset {
    const store = ensureStore();
    const idx = store.pipelines.findIndex((p) => p.id === pipeline.id);
    if (idx >= 0) store.pipelines[idx] = pipeline;
    else store.pipelines.push(pipeline);
    writeStore(store);
    return pipeline;
  },

  deletePipeline(id: string, userId: string): boolean {
    const store = ensureStore();
    const before = store.pipelines.length;
    store.pipelines = store.pipelines.filter(
      (p) => !(p.id === id && p.userId === userId)
    );
    if (store.pipelines.length !== before) {
      writeStore(store);
      return true;
    }
    return false;
  },

  getAutomations(userId: string): AutomationJob[] {
    return ensureStore().automations.filter((a) => a.userId === userId);
  },

  saveAutomation(job: AutomationJob): AutomationJob {
    const store = ensureStore();
    const idx = store.automations.findIndex((a) => a.id === job.id);
    if (idx >= 0) store.automations[idx] = job;
    else store.automations.unshift(job);
    writeStore(store);
    return job;
  },

  deleteAutomation(id: string, userId: string): boolean {
    const store = ensureStore();
    const before = store.automations.length;
    store.automations = store.automations.filter(
      (a) => !(a.id === id && a.userId === userId)
    );
    if (store.automations.length !== before) {
      writeStore(store);
      return true;
    }
    return false;
  },
};
