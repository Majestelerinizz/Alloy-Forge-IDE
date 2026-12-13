import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import type { Project, ProjectFile, ProjectTemplate } from '../../shared/types.js';
import { createTemplateFiles } from '../data/catalog.js';
import { requireAuth, type AuthRequest } from '../middleware/auth.js';
import { db } from '../storage/db.js';

const router = Router();
router.use(requireAuth);

function detectLanguage(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() || '';
  if (ext === 'ts' || ext === 'tsx') return 'typescript';
  if (ext === 'js' || ext === 'jsx') return 'javascript';
  if (ext === 'html' || ext === 'htm') return 'html';
  if (ext === 'css') return 'css';
  if (ext === 'json') return 'json';
  if (ext === 'md') return 'markdown';
  if (ext === 'py') return 'python';
  return 'plaintext';
}

router.get('/', (req: AuthRequest, res) => {
  const projects = db.getProjectsByUser(req.userId!);
  res.json({ projects });
});

router.post('/', (req: AuthRequest, res) => {
  const { name, template, description } = req.body as {
    name?: string;
    template?: ProjectTemplate;
    description?: string;
  };
  const chosenTemplate: ProjectTemplate =
    template === 'react-playground' ||
    template === 'api-starter' ||
    template === 'blank'
      ? template
      : 'saas-web';
  const now = new Date().toISOString();
  const project: Project = {
    id: uuidv4(),
    userId: req.userId!,
    name: name?.trim() || 'Yeni Alloy Projesi',
    template: chosenTemplate,
    description: description?.trim() || 'Bulut IDE çalışma alanı',
    files: createTemplateFiles(chosenTemplate),
    createdAt: now,
    updatedAt: now,
  };
  db.saveProject(project);
  res.status(201).json({ project });
});

router.put('/:id', (req: AuthRequest, res) => {
  const project = db.getProjectById(String(req.params.id), req.userId!);
  if (!project) {
    res.status(404).json({ error: 'Proje bulunamadı.' });
    return;
  }
  const { name, description } = req.body as { name?: string; description?: string };
  if (name?.trim()) project.name = name.trim();
  if (typeof description === 'string') project.description = description;
  project.updatedAt = new Date().toISOString();
  db.saveProject(project);
  res.json({ project });
});

router.delete('/:id', (req: AuthRequest, res) => {
  const ok = db.deleteProject(String(req.params.id), req.userId!);
  if (!ok) {
    res.status(404).json({ error: 'Proje bulunamadı.' });
    return;
  }
  res.json({ ok: true });
});

router.put('/:id/files', (req: AuthRequest, res) => {
  const project = db.getProjectById(String(req.params.id), req.userId!);
  if (!project) {
    res.status(404).json({ error: 'Proje bulunamadı.' });
    return;
  }
  const { files } = req.body as {
    files?: Array<{ path: string; content: string; action?: 'create' | 'update' | 'delete' }>;
  };
  if (!Array.isArray(files)) {
    res.status(400).json({ error: 'Geçersiz dosya listesi.' });
    return;
  }
  const now = new Date().toISOString();
  const map = new Map<string, ProjectFile>(project.files.map((f) => [f.path, f]));

  for (const item of files) {
    const cleanPath = item.path.replace(/^\/+/, '').trim();
    if (!cleanPath) continue;
    if (item.action === 'delete') {
      map.delete(cleanPath);
      continue;
    }
    map.set(cleanPath, {
      path: cleanPath,
      content: item.content ?? '',
      language: detectLanguage(cleanPath),
      updatedAt: now,
    });
  }

  project.files = Array.from(map.values()).sort((a, b) => a.path.localeCompare(b.path));
  project.updatedAt = now;
  db.saveProject(project);
  res.json({ project });
});

router.delete('/:id/files', (req: AuthRequest, res) => {
  const project = db.getProjectById(String(req.params.id), req.userId!);
  if (!project) {
    res.status(404).json({ error: 'Proje bulunamadı.' });
    return;
  }
  const targetPath = String(req.query.path || '').trim();
  if (!targetPath) {
    res.status(400).json({ error: 'Silinecek dosya yolu belirtilmedi.' });
    return;
  }
  project.files = project.files.filter((f) => f.path !== targetPath);
  project.updatedAt = new Date().toISOString();
  db.saveProject(project);
  res.json({ project });
});

export default router;
