import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createRequire } from 'node:module';
import { v4 as uuidv4 } from 'uuid';

const require = createRequire(import.meta.url);

interface NodePtyProcess {
  write: (data: string) => void;
  resize: (cols: number, rows: number) => void;
  kill: () => void;
  onData: (cb: (data: string) => void) => void;
  onExit: (cb: (ev: { exitCode: number }) => void) => void;
}

interface NodePtyModule {
  spawn: (
    file: string,
    args: string[],
    options: {
      name?: string;
      cols?: number;
      rows?: number;
      cwd?: string;
      env?: NodeJS.ProcessEnv;
    }
  ) => NodePtyProcess;
}

let nodePtyMod: NodePtyModule | null = null;
try {
  nodePtyMod = require('node-pty') as NodePtyModule;
} catch {
  nodePtyMod = null;
}

interface TerminalSession {
  id: string;
  cwd: string;
  kind: 'pty' | 'conshell';
  ptyProc?: NodePtyProcess;
  proc?: ChildProcessWithoutNullStreams;
  lineBuf: string;
  history: string[];
  historyIdx: number;
  onData: (id: string, chunk: string) => void;
}

export class TerminalManager {
  private sessions = new Map<string, TerminalSession>();

  create(
    cwd: string,
    onData: (id: string, chunk: string) => void,
    onExit: (id: string, code: number | null) => void
  ): { id: string; shell: string; cwd: string } {
    const id = `term-${uuidv4().slice(0, 8)}`;
    const isWin = process.platform === 'win32';
    const shell = isWin ? 'powershell.exe' : process.env.SHELL || '/bin/bash';
    const safeCwd = cwd || process.cwd();

    if (nodePtyMod) {
      try {
        const ptyProc = nodePtyMod.spawn(shell, isWin ? ['-NoLogo'] : [], {
          name: 'xterm-256color',
          cols: 100,
          rows: 24,
          cwd: safeCwd,
          env: process.env,
        });
        ptyProc.onData((data) => onData(id, data));
        ptyProc.onExit((ev) => {
          this.sessions.delete(id);
          onExit(id, ev.exitCode ?? 0);
        });
        this.sessions.set(id, {
          id,
          cwd: safeCwd,
          kind: 'pty',
          ptyProc,
          lineBuf: '',
          history: [],
          historyIdx: -1,
          onData,
        });
        return { id, shell: isWin ? 'powershell (pty)' : 'bash (pty)', cwd: safeCwd };
      } catch {
        // Fallback smoothly to Interactive ConShell below
      }
    }

    const args = isWin
      ? [
          '-NoLogo',
          '-NoExit',
          '-Command',
          '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; function prompt { "PS " + $(Get-Location) + "> " }',
        ]
      : [];

    const proc = spawn(shell, args, {
      cwd: safeCwd,
      env: { ...process.env, TERM: 'xterm-256color' },
      windowsHide: true,
    });

    proc.stdout.on('data', (buf: Buffer) => {
      onData(id, buf.toString('utf-8').replace(/\r?\n/g, '\r\n'));
    });

    proc.stderr.on('data', (buf: Buffer) => {
      onData(
        id,
        `\x1b[31m${buf.toString('utf-8').replace(/\r?\n/g, '\r\n')}\x1b[0m`
      );
    });

    proc.on('exit', (code) => {
      this.sessions.delete(id);
      onExit(id, code);
    });

    this.sessions.set(id, {
      id,
      cwd: safeCwd,
      kind: 'conshell',
      proc,
      lineBuf: '',
      history: [],
      historyIdx: -1,
      onData,
    });

    return { id, shell: isWin ? 'powershell' : 'bash', cwd: safeCwd };
  }

  write(id: string, input: string): boolean {
    const session = this.sessions.get(id);
    if (!session) return false;

    if (session.kind === 'pty' && session.ptyProc) {
      session.ptyProc.write(input);
      return true;
    }

    if (!session.proc) return false;

    // Programmatic multi-character command write ending with \r or \n
    if (input.length > 1 && (input.endsWith('\r') || input.endsWith('\n')) && !input.startsWith('\x1b')) {
      const cleanCmd = input.replace(/[\r\n]+$/, '');
      if (cleanCmd) {
        session.history.unshift(cleanCmd);
        if (session.history.length > 50) session.history.pop();
        session.historyIdx = -1;
        session.onData(id, cleanCmd + '\r\n');
      } else {
        session.onData(id, '\r\n');
      }
      session.lineBuf = '';
      session.proc.stdin.write(cleanCmd + '\n');
      return true;
    }

    // Handle Up/Down Arrow escape sequences for history
    if (input === '\x1b[A') {
      if (session.history.length > 0 && session.historyIdx + 1 < session.history.length) {
        session.historyIdx += 1;
        const target = session.history[session.historyIdx];
        const erase = '\b \b'.repeat(session.lineBuf.length);
        session.lineBuf = target;
        session.onData(id, erase + target);
      }
      return true;
    }

    if (input === '\x1b[B') {
      const erase = '\b \b'.repeat(session.lineBuf.length);
      if (session.historyIdx > 0) {
        session.historyIdx -= 1;
        const target = session.history[session.historyIdx];
        session.lineBuf = target;
        session.onData(id, erase + target);
      } else {
        session.historyIdx = -1;
        session.lineBuf = '';
        session.onData(id, erase);
      }
      return true;
    }

    // Interactive character-by-character processing for xterm
    for (let i = 0; i < input.length; i++) {
      const ch = input[i];
      if (ch === '\x03') {
        // Ctrl+C
        session.lineBuf = '';
        session.onData(id, '^C\r\n');
        session.proc.stdin.write('\n');
        continue;
      }
      if (ch === '\x0c') {
        // Ctrl+L clear screen
        session.onData(id, '\x1b[2J\x1b[H');
        session.proc.stdin.write('\n');
        continue;
      }
      if (ch === '\r' || ch === '\n') {
        const cmd = session.lineBuf;
        session.lineBuf = '';
        if (cmd.trim()) {
          session.history.unshift(cmd);
          if (session.history.length > 50) session.history.pop();
        }
        session.historyIdx = -1;
        session.onData(id, '\r\n');
        session.proc.stdin.write(cmd + '\n');
        continue;
      }
      if (ch === '\x7f' || ch === '\b') {
        if (session.lineBuf.length > 0) {
          session.lineBuf = session.lineBuf.slice(0, -1);
          session.onData(id, '\b \b');
        }
        continue;
      }
      if (ch >= ' ') {
        session.lineBuf += ch;
        session.onData(id, ch);
      }
    }

    return true;
  }

  resize(id: string, cols: number, rows: number): void {
    const session = this.sessions.get(id);
    if (!session) return;
    if (session.kind === 'pty' && session.ptyProc) {
      try {
        session.ptyProc.resize(Math.max(20, cols), Math.max(5, rows));
      } catch {
        // Ignore resize error
      }
    }
  }

  kill(id: string): void {
    const session = this.sessions.get(id);
    if (!session) return;
    try {
      session.ptyProc?.kill();
      session.proc?.kill();
    } catch {
      // Ignore already exited
    }
    this.sessions.delete(id);
  }

  killAll(): void {
    for (const id of Array.from(this.sessions.keys())) {
      this.kill(id);
    }
  }

  async runOneShot(
    cwd: string,
    command: string
  ): Promise<{ exitCode: number; output: string }> {
    return new Promise((resolve) => {
      const isWin = process.platform === 'win32';
      const shell = isWin ? 'powershell.exe' : '/bin/bash';
      const args = isWin
        ? [
            '-NoLogo',
            '-NonInteractive',
            '-Command',
            `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; ${command}`,
          ]
        : ['-lc', command];
      const child = spawn(shell, args, { cwd, windowsHide: true });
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
        resolve({ exitCode: 124, output: out + '\n[Zaman aşımı: 45s]' });
      }, 45000);
      child.on('close', (code) => {
        clearTimeout(timer);
        resolve({ exitCode: code ?? 0, output: out.slice(-12000) });
      });
    });
  }
}

export const terminalManager = new TerminalManager();
