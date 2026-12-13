import fs from 'node:fs';
import path from 'node:path';
import { v4 as uuidv4 } from 'uuid';
import type { CheckpointRecord } from '../../shared/types.js';
import { resolveSafeWorkspacePath } from './filesystem.js';

const workspaceCheckpoints = new Map<string, CheckpointRecord[]>();

export function createCheckpoint(
  rootDir: string,
  label: string,
  targetPaths: string[]
): CheckpointRecord {
  const snapshots = targetPaths.map((relPath) => {
    const full = resolveSafeWorkspacePath(rootDir, relPath);
    const existed = fs.existsSync(full);
    const previousContent = existed ? fs.readFileSync(full, 'utf-8') : '';
    return { path: relPath, existed, previousContent };
  });

  const record: CheckpointRecord = {
    id: `chk-${uuidv4().slice(0, 8)}`,
    label,
    createdAt: new Date().toISOString(),
    files: snapshots,
  };

  const list = workspaceCheckpoints.get(rootDir) || [];
  workspaceCheckpoints.set(rootDir, [record, ...list].slice(0, 30));
  return record;
}

export function listCheckpoints(rootDir: string): CheckpointRecord[] {
  return workspaceCheckpoints.get(rootDir) || [];
}

export function rollbackCheckpoint(
  rootDir: string,
  checkpointId: string
): boolean {
  const list = workspaceCheckpoints.get(rootDir) || [];
  const record = list.find((c) => c.id === checkpointId);
  if (!record) return false;

  for (const snap of record.files) {
    const full = resolveSafeWorkspacePath(rootDir, snap.path);
    if (!snap.existed) {
      if (fs.existsSync(full)) {
        fs.rmSync(full, { force: true });
      }
    } else {
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, snap.previousContent, 'utf-8');
    }
  }
  return true;
}
