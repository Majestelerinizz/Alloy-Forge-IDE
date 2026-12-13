import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { EditorProblem, WorkspaceDiagnosticsResult } from '../../shared/types.js';

function runToolCapture(
  cwd: string,
  command: string,
  args: string[],
  timeoutMs = 25000
): Promise<{ exitCode: number; output: string }> {
  return new Promise((resolve) => {
    const isWin = process.platform === 'win32';
    const needsShell = isWin && !command.toLowerCase().endsWith('.exe');
    const child = needsShell
      ? spawn(`${command} ${args.join(' ')}`.trim(), {
          cwd,
          shell: true,
          windowsHide: true,
        })
      : spawn(command, args, {
          cwd,
          windowsHide: true,
        });
    let out = '';
    child.stdout.on('data', (d: Buffer) => {
      out += d.toString('utf-8');
    });
    child.stderr.on('data', (d: Buffer) => {
      out += d.toString('utf-8');
    });
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // Ignore
      }
      resolve({ exitCode: 124, output: out + '\n[LSP Tarama Zaman Aşımı]' });
    }, timeoutMs);

    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ exitCode: 127, output: err.message });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ exitCode: code ?? 0, output: out });
    });
  });
}

function normalizeRelPath(cwd: string, filePath: string): string {
  const cleaned = filePath.trim();
  const abs = path.isAbsolute(cleaned) ? cleaned : path.resolve(cwd, cleaned);
  return path.relative(cwd, abs).replace(/\\/g, '/');
}

export async function runWorkspaceDiagnostics(
  cwd: string
): Promise<WorkspaceDiagnosticsResult> {
  const started = Date.now();
  if (!cwd || !fs.existsSync(cwd)) {
    return { tool: 'none', problems: [], durationMs: 0, rawSummary: 'Klasör yok.' };
  }

  const isWin = process.platform === 'win32';

  // 1. TypeScript / JavaScript workspace
  if (fs.existsSync(path.join(cwd, 'tsconfig.json'))) {
    const localTsc = path.join(
      cwd,
      'node_modules',
      '.bin',
      isWin ? 'tsc.cmd' : 'tsc'
    );
    const cmd = fs.existsSync(localTsc)
      ? `"${localTsc}"`
      : isWin
        ? 'npx.cmd'
        : 'npx';
    const args = fs.existsSync(localTsc)
      ? ['--noEmit', '--pretty', 'false']
      : ['--no-install', 'tsc', '--noEmit', '--pretty', 'false'];

    const res = await runToolCapture(cwd, cmd, args);
    const problems: EditorProblem[] = [];
    const tsRegex = /^(.+?)\((\d+),(\d+)\):\s+(error|warning)\s+(TS\d+:\s+.*)$/;

    for (const line of res.output.split(/\r?\n/)) {
      const m = line.match(tsRegex);
      if (m) {
        problems.push({
          resource: normalizeRelPath(cwd, m[1]),
          line: Number(m[2]),
          column: Number(m[3]),
          severity: m[4] === 'warning' ? 'warning' : 'error',
          message: m[5].trim(),
        });
      }
      if (problems.length >= 100) break;
    }

    // Optional local ESLint pass when installed & configured in workspace
    let toolLabel = 'tsc';
    const localEslint = path.join(
      cwd,
      'node_modules',
      '.bin',
      isWin ? 'eslint.cmd' : 'eslint'
    );
    const hasEslintConfig = [
      '.eslintrc',
      '.eslintrc.js',
      '.eslintrc.json',
      '.eslintrc.cjs',
      'eslint.config.js',
      'eslint.config.mjs',
      'eslint.config.ts',
    ].some((cfg) => fs.existsSync(path.join(cwd, cfg)));

    if (fs.existsSync(localEslint) && hasEslintConfig && problems.length < 100) {
      toolLabel = 'tsc + eslint';
      const eslintRes = await runToolCapture(
        cwd,
        `"${localEslint}"`,
        ['.', '--format', 'json', '--quiet'],
        15000
      );
      try {
        const parsed = JSON.parse(eslintRes.output) as Array<{
          filePath?: string;
          messages?: Array<{
            line?: number;
            column?: number;
            severity?: number;
            message?: string;
            ruleId?: string;
          }>;
        }>;
        if (Array.isArray(parsed)) {
          for (const fileEntry of parsed) {
            if (!fileEntry.filePath || !Array.isArray(fileEntry.messages)) continue;
            const rel = normalizeRelPath(cwd, fileEntry.filePath);
            for (const msg of fileEntry.messages) {
              if (!msg.message) continue;
              problems.push({
                resource: rel,
                line: msg.line || 1,
                column: msg.column || 1,
                severity: msg.severity === 2 ? 'error' : 'warning',
                message: msg.ruleId ? `${msg.message} (${msg.ruleId})` : msg.message,
              });
              if (problems.length >= 100) break;
            }
            if (problems.length >= 100) break;
          }
        }
      } catch {
        // Ignore malformed ESLint stdout
      }
    }

    return {
      tool: toolLabel,
      problems,
      durationMs: Date.now() - started,
      rawSummary:
        problems.length === 0 && res.exitCode !== 0 && res.output.trim()
          ? res.output.trim().slice(0, 300)
          : undefined,
    };
  }

  // 2. Python workspace (pyrefly -> ruff -> py_compile)
  const hasPyFiles =
    fs.existsSync(path.join(cwd, 'pyproject.toml')) ||
    fs.existsSync(path.join(cwd, 'requirements.txt')) ||
    fs.readdirSync(cwd).some((n) => n.endsWith('.py'));
  if (hasPyFiles) {
    const pyreflyRes = await runToolCapture(cwd, 'pyrefly', ['check']);
    if (pyreflyRes.exitCode !== 127 && !/is not recognized/i.test(pyreflyRes.output)) {
      const problems: EditorProblem[] = [];
      const pyRegex = /^(?:ERROR\s+)?(.+?):(\d+):(\d+)(?:-(\d+))?:\s+(.*)$/;
      for (const line of pyreflyRes.output.split(/\r?\n/)) {
        const m = line.match(pyRegex);
        if (m) {
          problems.push({
            resource: normalizeRelPath(cwd, m[1]),
            line: Number(m[2]),
            column: Number(m[3]),
            severity: 'error',
            message: m[5].trim(),
          });
        }
        if (problems.length >= 100) break;
      }
      return {
        tool: 'pyrefly',
        problems,
        durationMs: Date.now() - started,
      };
    }

    const res = await runToolCapture(cwd, 'ruff', [
      'check',
      '--output-format=concise',
      '.',
    ]);
    const problems: EditorProblem[] = [];
    const pyRegex = /^(.+?):(\d+):(\d+):\s+(.*)$/;
    for (const line of res.output.split(/\r?\n/)) {
      const m = line.match(pyRegex);
      if (m) {
        problems.push({
          resource: normalizeRelPath(cwd, m[1]),
          line: Number(m[2]),
          column: Number(m[3]),
          severity: 'warning',
          message: m[4].trim(),
        });
      }
      if (problems.length >= 100) break;
    }
    return {
      tool: 'ruff',
      problems,
      durationMs: Date.now() - started,
    };
  }

  // 2b. Dart / Flutter workspace (dart analyze)
  if (fs.existsSync(path.join(cwd, 'pubspec.yaml'))) {
    const res = await runToolCapture(cwd, 'dart', ['analyze', '--format=machine']);
    const problems: EditorProblem[] = [];
    for (const line of res.output.split(/\r?\n/)) {
      const parts = line.split('|');
      if (parts.length >= 8 && (parts[0] === 'ERROR' || parts[0] === 'WARNING')) {
        problems.push({
          resource: normalizeRelPath(cwd, parts[3]),
          line: Number(parts[4]) || 1,
          column: Number(parts[5]) || 1,
          severity: parts[0] === 'ERROR' ? 'error' : 'warning',
          message: parts.slice(7).join('|').trim(),
        });
      }
      if (problems.length >= 100) break;
    }
    return {
      tool: 'dart analyze',
      problems,
      durationMs: Date.now() - started,
    };
  }

  // 2c. PHP / Laravel workspace (php -l on top-level/app PHP files)
  if (
    fs.existsSync(path.join(cwd, 'composer.json')) ||
    fs.existsSync(path.join(cwd, 'artisan'))
  ) {
    const res = await runToolCapture(cwd, 'php', ['-v']);
    const firstPhp = fs.readdirSync(cwd).find((f) => f.endsWith('.php'));
    const problems: EditorProblem[] = [];
    if (firstPhp && res.exitCode === 0) {
      const lint = await runToolCapture(cwd, 'php', ['-l', firstPhp]);
      if (lint.exitCode !== 0) {
        problems.push({
          resource: firstPhp,
          line: 1,
          column: 1,
          severity: 'error',
          message: lint.output.trim().slice(0, 220),
        });
      }
    }
    return {
      tool: 'php',
      problems,
      durationMs: Date.now() - started,
      rawSummary: res.exitCode !== 0 ? 'PHP CLI bulunamadı.' : undefined,
    };
  }

  // 3. Rust workspace (cargo check)
  if (fs.existsSync(path.join(cwd, 'Cargo.toml'))) {
    const res = await runToolCapture(cwd, 'cargo', [
      'check',
      '--message-format=short',
    ]);
    const problems: EditorProblem[] = [];
    const rsRegex = /^(.+?):(\d+):(\d+):\s+(error|warning):\s+(.*)$/;
    for (const line of res.output.split(/\r?\n/)) {
      const m = line.match(rsRegex);
      if (m) {
        problems.push({
          resource: normalizeRelPath(cwd, m[1]),
          line: Number(m[2]),
          column: Number(m[3]),
          severity: m[4] === 'warning' ? 'warning' : 'error',
          message: m[5].trim(),
        });
      }
      if (problems.length >= 100) break;
    }
    return {
      tool: 'cargo check',
      problems,
      durationMs: Date.now() - started,
    };
  }

  // 4. Go workspace (go vet)
  if (fs.existsSync(path.join(cwd, 'go.mod'))) {
    const res = await runToolCapture(cwd, 'go', ['vet', './...']);
    const problems: EditorProblem[] = [];
    const goRegex = /^(.+?):(\d+):(\d+):\s+(.*)$/;
    for (const line of res.output.split(/\r?\n/)) {
      const m = line.match(goRegex);
      if (m) {
        problems.push({
          resource: normalizeRelPath(cwd, m[1]),
          line: Number(m[2]),
          column: Number(m[3]),
          severity: 'error',
          message: m[4].trim(),
        });
      }
      if (problems.length >= 100) break;
    }
    return {
      tool: 'go vet',
      problems,
      durationMs: Date.now() - started,
    };
  }

  return {
    tool: 'none',
    problems: [],
    durationMs: Date.now() - started,
    rawSummary: 'Desteklenen proje manifesti bulunamadı (tsconfig.json, pyproject.toml, Cargo.toml, go.mod).',
  };
}
