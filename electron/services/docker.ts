import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type {
  DockerContainerInfo,
  DockerImageInfo,
  DockerStatusResult,
} from '../../shared/types.js';

function execDocker(
  args: string[],
  cwd?: string,
  timeoutMs = 15000
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn('docker', args, {
      cwd: cwd && fs.existsSync(cwd) ? cwd : process.cwd(),
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => {
      stdout += d.toString('utf-8');
    });
    child.stderr.on('data', (d: Buffer) => {
      stderr += d.toString('utf-8');
    });
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // Ignore
      }
      resolve({
        exitCode: 124,
        stdout,
        stderr: stderr + '\n[Docker komutu zaman aşımına uğradı]',
      });
    }, timeoutMs);

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ exitCode: 127, stdout, stderr: err.message });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ exitCode: code ?? 0, stdout, stderr });
    });
  });
}

function parseJsonLines<T>(raw: string): T[] {
  const items: T[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      items.push(JSON.parse(trimmed) as T);
    } catch {
      // Ignore malformed line
    }
  }
  return items;
}

export async function getDockerStatus(cwd?: string): Promise<DockerStatusResult> {
  const hasDockerfile = Boolean(
    cwd && fs.existsSync(path.join(cwd, 'Dockerfile'))
  );
  const hasCompose = Boolean(
    cwd &&
      [
        'docker-compose.yml',
        'docker-compose.yaml',
        'compose.yml',
        'compose.yaml',
      ].some((f) => fs.existsSync(path.join(cwd, f)))
  );

  const psRes = await execDocker(['ps', '-a', '--format', '{{json .}}'], cwd);
  if (psRes.exitCode !== 0) {
    const errText = (psRes.stderr || psRes.stdout || '').trim();
    return {
      available: false,
      error:
        errText.includes('ENOENT') || psRes.exitCode === 127
          ? 'Docker CLI sistemde bulunamadı. Docker Desktop kurulu ise PATH ayarını kontrol edin.'
          : errText || 'Docker daemon çalışmıyor olabilir (Docker Desktop açık mı?).',
      containers: [],
      images: [],
      hasDockerfile,
      hasCompose,
    };
  }

  const rawContainers = parseJsonLines<{
    ID?: string;
    Names?: string;
    Image?: string;
    State?: string;
    Status?: string;
    Ports?: string;
  }>(psRes.stdout);

  const containers: DockerContainerInfo[] = rawContainers.map((c) => ({
    id: c.ID || '',
    name: (c.Names || '').replace(/^\//, ''),
    image: c.Image || '',
    state: c.State || '',
    status: c.Status || '',
    ports: c.Ports || '',
  }));

  const imgRes = await execDocker(['images', '--format', '{{json .}}'], cwd);
  const rawImages =
    imgRes.exitCode === 0
      ? parseJsonLines<{
          ID?: string;
          Repository?: string;
          Tag?: string;
          Size?: string;
          CreatedSince?: string;
        }>(imgRes.stdout)
      : [];

  const images: DockerImageInfo[] = rawImages.slice(0, 40).map((img) => ({
    id: img.ID || '',
    repository: img.Repository || '<none>',
    tag: img.Tag || 'latest',
    size: img.Size || '',
    createdSince: img.CreatedSince || '',
  }));

  return {
    available: true,
    containers,
    images,
    hasDockerfile,
    hasCompose,
  };
}

export async function runDockerAction(
  action: 'start' | 'stop' | 'restart' | 'remove' | 'logs',
  targetId: string
): Promise<{ exitCode: number; output: string }> {
  if (!/^[a-zA-Z0-9_.-]+$/.test(targetId)) {
    return { exitCode: 1, output: 'Geçersiz container kimliği.' };
  }
  const args =
    action === 'remove'
      ? ['rm', '-f', targetId]
      : action === 'logs'
        ? ['logs', '--tail', '120', targetId]
        : [action, targetId];

  const res = await execDocker(args);
  return {
    exitCode: res.exitCode,
    output: (res.stdout + (res.stderr ? '\n' + res.stderr : '')).trim(),
  };
}

export async function runDockerCompose(
  cwd: string,
  mode: 'up' | 'down' | 'build'
): Promise<{ exitCode: number; output: string }> {
  const args =
    mode === 'up'
      ? ['compose', 'up', '-d']
      : mode === 'down'
        ? ['compose', 'down']
        : ['build', '-t', 'alloy-workspace:latest', '.'];

  const res = await execDocker(args, cwd, 60000);
  return {
    exitCode: res.exitCode,
    output: (res.stdout + (res.stderr ? '\n' + res.stderr : '')).trim(),
  };
}
