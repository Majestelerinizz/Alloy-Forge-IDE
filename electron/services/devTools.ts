import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type {
  GithubWorkflowInfo,
  PolyglotWorkspaceSummary,
  PythonEnvInfo,
} from '../../shared/types.js';

function execCapture(
  cmd: string,
  args: string[],
  cwd?: string,
  timeoutMs = 15000,
  extraEnv?: Record<string, string>
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd: cwd && fs.existsSync(cwd) ? cwd : process.cwd(),
      windowsHide: true,
      env: extraEnv ? { ...process.env, ...extraEnv } : process.env,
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
      resolve({ exitCode: 124, stdout, stderr: stderr + '\n[Zaman aşımı]' });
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

export async function detectPythonEnvs(cwd?: string): Promise<PythonEnvInfo[]> {
  const envs: PythonEnvInfo[] = [];
  const seen = new Set<string>();

  const candidates: Array<{ label: string; bin: string; kind: PythonEnvInfo['kind'] }> = [];
  if (cwd && fs.existsSync(cwd)) {
    const winVenvs = [
      { label: 'Workspace .venv', bin: path.join(cwd, '.venv', 'Scripts', 'python.exe') },
      { label: 'Workspace venv', bin: path.join(cwd, 'venv', 'Scripts', 'python.exe') },
      { label: 'Unix .venv', bin: path.join(cwd, '.venv', 'bin', 'python') },
      { label: 'Unix venv', bin: path.join(cwd, 'venv', 'bin', 'python') },
    ];
    for (const v of winVenvs) {
      if (fs.existsSync(v.bin)) {
        candidates.push({ label: v.label, bin: v.bin, kind: 'venv' });
      }
    }
  }

  candidates.push(
    { label: 'System python', bin: 'python', kind: 'system' },
    { label: 'System python3', bin: 'python3', kind: 'system' },
    { label: 'Windows py launcher', bin: 'py', kind: 'system' }
  );

  for (const cand of candidates) {
    const res = await execCapture(cand.bin, ['--version'], cwd, 4000);
    if (res.exitCode !== 0) continue;
    const version = (res.stdout || res.stderr).trim();
    const pathRes = await execCapture(
      cand.bin,
      ['-c', 'import sys; print(sys.executable)'],
      cwd,
      4000
    );
    const resolvedPath = pathRes.stdout.trim() || cand.bin;
    const key = resolvedPath.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    envs.push({
      label: cand.label,
      path: resolvedPath,
      version: version || 'Python',
      kind: cand.kind,
    });
  }

  return envs;
}

export async function runPythonCode(
  cwd: string,
  code: string,
  pythonPath?: string
): Promise<{ exitCode: number; stdout: string; stderr: string; durationMs: number }> {
  const started = Date.now();
  let bin = pythonPath?.trim() || '';
  if (!bin) {
    const detected = await detectPythonEnvs(cwd);
    bin = detected[0]?.path || 'python';
  }
  const res = await execCapture(
    bin,
    ['-u', '-c', code],
    cwd,
    25000,
    { PYTHONIOENCODING: 'utf-8' }
  );
  return {
    ...res,
    durationMs: Date.now() - started,
  };
}

export function scanGithubWorkflows(cwd: string): GithubWorkflowInfo[] {
  const wfDir = path.join(cwd, '.github', 'workflows');
  if (!fs.existsSync(wfDir)) return [];
  const entries = fs.readdirSync(wfDir, { withFileTypes: true });
  const workflows: GithubWorkflowInfo[] = [];

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!/\.(ya?ml)$/i.test(entry.name)) continue;
    const full = path.join(wfDir, entry.name);
    let raw = '';
    try {
      raw = fs.readFileSync(full, 'utf-8');
    } catch {
      continue;
    }
    const nameMatch = raw.match(/^name:\s*['"]?(.+?)['"]?\s*$/m);
    const triggers: string[] = [];
    const onInline = raw.match(/^on:\s*\[([^\]]+)\]/m);
    if (onInline) {
      for (const t of onInline[1].split(',')) {
        if (t.trim()) triggers.push(t.trim());
      }
    } else {
      const onSingle = raw.match(/^on:\s*([a-zA-Z0-9_-]+)\s*$/m);
      if (onSingle) {
        triggers.push(onSingle[1]);
      } else {
        const onBlock = raw.match(/^on:\s*\r?\n((?:\s+[a-zA-Z0-9_-]+:.*\r?\n?)+)/m);
        if (onBlock) {
          for (const line of onBlock[1].split(/\r?\n/)) {
            const m = line.match(/^\s{2}([a-zA-Z0-9_-]+):/);
            if (m) triggers.push(m[1]);
          }
        }
      }
    }

    const jobs: string[] = [];
    const jobsIdx = raw.search(/^jobs:\s*$/m);
    if (jobsIdx >= 0) {
      const afterJobs = raw.slice(jobsIdx).split(/\r?\n/).slice(1);
      for (const line of afterJobs) {
        if (/^[a-zA-Z0-9_-]+:/.test(line)) break;
        const jm = line.match(/^\s{2}([a-zA-Z0-9_-]+):/);
        if (jm) jobs.push(jm[1]);
      }
    }

    workflows.push({
      fileName: entry.name,
      relativePath: `.github/workflows/${entry.name}`,
      name: nameMatch?.[1]?.trim() || entry.name,
      triggers,
      jobs,
    });
  }

  return workflows;
}

function workspaceHasExtension(cwd: string, ext: string): boolean {
  try {
    const entries = fs.readdirSync(cwd, { withFileTypes: true });
    return entries.some(
      (e) => e.isFile() && e.name.toLowerCase().endsWith(ext)
    );
  } catch {
    return false;
  }
}

export async function getPolyglotWorkspaceSummary(
  cwd: string
): Promise<PolyglotWorkspaceSummary> {
  const exists = Boolean(cwd && fs.existsSync(cwd));
  const pythonEnvs = await detectPythonEnvs(exists ? cwd : undefined);
  const workflows = exists ? scanGithubWorkflows(cwd) : [];
  const detectedStacks: PolyglotWorkspaceSummary['detectedStacks'] = [];

  if (!exists) {
    return { pythonEnvs, workflows, detectedStacks };
  }

  if (fs.existsSync(path.join(cwd, 'package.json'))) {
    detectedStacks.push({
      id: 'node',
      label: 'Node.js / TypeScript',
      manifest: 'package.json',
      commands: [
        { label: 'Build', command: 'npm run build' },
        { label: 'TypeScript Check', command: 'npx tsc --noEmit' },
        { label: 'Test', command: 'npm test' },
      ],
    });
  }

  if (
    fs.existsSync(path.join(cwd, 'pyproject.toml')) ||
    fs.existsSync(path.join(cwd, 'requirements.txt')) ||
    workspaceHasExtension(cwd, '.py')
  ) {
    detectedStacks.push({
      id: 'python',
      label: 'Python / Pyrefly',
      manifest: fs.existsSync(path.join(cwd, 'pyproject.toml'))
        ? 'pyproject.toml'
        : '*.py',
      commands: [
        { label: 'Pytest', command: 'python -m pytest' },
        { label: 'Ruff Check', command: 'ruff check .' },
        { label: 'Pyrefly', command: 'pyrefly check' },
      ],
    });
  }

  if (
    fs.existsSync(path.join(cwd, 'composer.json')) ||
    fs.existsSync(path.join(cwd, 'artisan'))
  ) {
    const isLaravel = fs.existsSync(path.join(cwd, 'artisan'));
    detectedStacks.push({
      id: 'php-laravel',
      label: isLaravel ? 'Laravel & PHP' : 'PHP / Composer',
      manifest: isLaravel ? 'artisan' : 'composer.json',
      commands: isLaravel
        ? [
            { label: 'Artisan Test', command: 'php artisan test' },
            { label: 'Route List', command: 'php artisan route:list' },
            { label: 'IDE Helper', command: 'php artisan ide-helper:generate' },
          ]
        : [
            { label: 'Composer Install', command: 'composer install' },
            { label: 'PHP Version', command: 'php -v' },
          ],
    });
  }

  if (fs.existsSync(path.join(cwd, 'pubspec.yaml'))) {
    detectedStacks.push({
      id: 'flutter',
      label: 'Dart & Flutter',
      manifest: 'pubspec.yaml',
      commands: [
        { label: 'Flutter Analyze', command: 'flutter analyze' },
        { label: 'Flutter Test', command: 'flutter test' },
        { label: 'Pub Get', command: 'flutter pub get' },
      ],
    });
  }

  if (fs.existsSync(path.join(cwd, 'go.mod'))) {
    detectedStacks.push({
      id: 'go',
      label: 'Go',
      manifest: 'go.mod',
      commands: [
        { label: 'Go Test', command: 'go test ./...' },
        { label: 'Go Vet', command: 'go vet ./...' },
      ],
    });
  }

  if (fs.existsSync(path.join(cwd, 'Gemfile'))) {
    detectedStacks.push({
      id: 'ruby',
      label: 'Ruby / LSP',
      manifest: 'Gemfile',
      commands: [
        { label: 'Bundle Check', command: 'bundle check' },
        { label: 'Rake Test', command: 'bundle exec rake test' },
      ],
    });
  }

  if (
    fs.existsSync(path.join(cwd, 'build.gradle')) ||
    fs.existsSync(path.join(cwd, 'build.gradle.kts'))
  ) {
    detectedStacks.push({
      id: 'gradle',
      label: 'Gradle / Java',
      manifest: 'build.gradle',
      commands: [
        { label: 'Gradle Build', command: './gradlew build' },
        { label: 'Gradle Test', command: './gradlew test' },
      ],
    });
  }

  if (workspaceHasExtension(cwd, '.ps1')) {
    detectedStacks.push({
      id: 'powershell',
      label: 'PowerShell',
      manifest: '*.ps1',
      commands: [{ label: 'PS Version', command: '$PSVersionTable.PSVersion' }],
    });
  }

  if (
    fs.existsSync(path.join(cwd, 'CMakeLists.txt')) ||
    workspaceHasExtension(cwd, '.cpp') ||
    workspaceHasExtension(cwd, '.c')
  ) {
    detectedStacks.push({
      id: 'clangd',
      label: 'C / C++ (clangd)',
      manifest: fs.existsSync(path.join(cwd, 'CMakeLists.txt'))
        ? 'CMakeLists.txt'
        : '*.c/*.cpp',
      commands: [{ label: 'Clang Version', command: 'clang --version' }],
    });
  }

  return { pythonEnvs, workflows, detectedStacks };
}

export async function formatWithPrettier(
  cwd: string,
  filePath: string,
  content: string
): Promise<{ formatted: string; usedPrettier: boolean }> {
  if (!cwd || !fs.existsSync(cwd)) {
    return { formatted: content, usedPrettier: false };
  }
  const isWin = process.platform === 'win32';
  const localPrettier = path.join(
    cwd,
    'node_modules',
    '.bin',
    isWin ? 'prettier.cmd' : 'prettier'
  );
  if (!fs.existsSync(localPrettier)) {
    return { formatted: content, usedPrettier: false };
  }

  return new Promise((resolve) => {
    const child = isWin
      ? spawn(`"${localPrettier}" --stdin-filepath "${filePath}"`, {
          cwd,
          shell: true,
          windowsHide: true,
        })
      : spawn(localPrettier, ['--stdin-filepath', filePath], {
          cwd,
          windowsHide: true,
        });

    let stdout = '';
    child.stdout.on('data', (d: Buffer) => {
      stdout += d.toString('utf-8');
    });

    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // Ignore
      }
      resolve({ formatted: content, usedPrettier: false });
    }, 8000);

    child.on('error', () => {
      clearTimeout(timer);
      resolve({ formatted: content, usedPrettier: false });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0 && stdout.length > 0) {
        resolve({ formatted: stdout, usedPrettier: true });
      } else {
        resolve({ formatted: content, usedPrettier: false });
      }
    });

    child.stdin.write(content);
    child.stdin.end();
  });
}
