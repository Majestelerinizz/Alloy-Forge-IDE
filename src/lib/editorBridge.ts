import type * as monaco from 'monaco-editor';

export interface NavLocation {
  path: string;
  line: number;
}

class EditorBridge {
  private editor: monaco.editor.IStandaloneCodeEditor | null = null;
  private terminalRunner: ((cmd: string) => void) | null = null;
  private inlineAiOpener: (() => void) | null = null;
  private navHistory: NavLocation[] = [];
  private navIndex = -1;
  private lastEditLocation: NavLocation | null = null;
  private suppressRecord = false;

  setEditor(instance: monaco.editor.IStandaloneCodeEditor | null): void {
    this.editor = instance;
  }

  getEditor(): monaco.editor.IStandaloneCodeEditor | null {
    return this.editor;
  }

  registerTerminalRunner(fn: ((cmd: string) => void) | null): void {
    this.terminalRunner = fn;
  }

  sendToTerminal(cmd: string): void {
    this.terminalRunner?.(cmd);
  }

  registerInlineAiOpener(fn: (() => void) | null): void {
    this.inlineAiOpener = fn;
  }

  openInlineAi(): void {
    this.inlineAiOpener?.();
  }

  recordNav(path: string, line: number): void {
    if (this.suppressRecord || !path) return;
    const current = this.navHistory[this.navIndex];
    if (current && current.path === path && Math.abs(current.line - line) <= 3) {
      return;
    }
    this.navHistory = this.navHistory.slice(0, this.navIndex + 1);
    this.navHistory.push({ path, line: Math.max(1, line) });
    if (this.navHistory.length > 50) {
      this.navHistory.shift();
    }
    this.navIndex = this.navHistory.length - 1;
  }

  recordEdit(path: string, line: number): void {
    if (!path) return;
    this.lastEditLocation = { path, line: Math.max(1, line) };
  }

  getLastEdit(): NavLocation | null {
    return this.lastEditLocation;
  }

  canGoBack(): boolean {
    return this.navIndex > 0;
  }

  canGoForward(): boolean {
    return this.navIndex >= 0 && this.navIndex < this.navHistory.length - 1;
  }

  goBack(): NavLocation | null {
    if (!this.canGoBack()) return null;
    this.navIndex -= 1;
    return this.navHistory[this.navIndex] || null;
  }

  goForward(): NavLocation | null {
    if (!this.canGoForward()) return null;
    this.navIndex += 1;
    return this.navHistory[this.navIndex] || null;
  }

  withSuppressedNav(fn: () => void): void {
    this.suppressRecord = true;
    try {
      fn();
    } finally {
      this.suppressRecord = false;
    }
  }

  runAction(actionId: string): boolean {
    const ed = this.editor;
    if (!ed) return false;
    ed.focus();
    if (actionId === 'undo' || actionId === 'redo') {
      ed.trigger('alloy-menu', actionId, null);
      return true;
    }
    const action = ed.getAction(actionId);
    if (action) {
      void action.run();
      return true;
    }
    ed.trigger('alloy-menu', actionId, null);
    return true;
  }

  revealLine(line: number, column = 1): void {
    const ed = this.editor;
    if (!ed) return;
    const safeLine = Math.max(1, line);
    ed.focus();
    ed.revealLineInCenter(safeLine);
    ed.setPosition({ lineNumber: safeLine, column: Math.max(1, column) });
  }

  getSelectedText(): string {
    const ed = this.editor;
    if (!ed) return '';
    const model = ed.getModel();
    const sel = ed.getSelection();
    if (!model || !sel || sel.isEmpty()) return '';
    return model.getValueInRange(sel);
  }

  async execClipboard(op: 'cut' | 'copy' | 'paste'): Promise<void> {
    const ed = this.editor;
    if (!ed) return;
    ed.focus();
    if (op === 'copy') {
      const txt = this.getSelectedText();
      if (txt) await navigator.clipboard.writeText(txt);
      return;
    }
    if (op === 'cut') {
      const sel = ed.getSelection();
      const txt = this.getSelectedText();
      if (txt && sel) {
        await navigator.clipboard.writeText(txt);
        ed.executeEdits('alloy-cut', [{ range: sel, text: '' }]);
      }
      return;
    }
    if (op === 'paste') {
      try {
        const clip = await navigator.clipboard.readText();
        const sel = ed.getSelection();
        if (sel && clip) {
          ed.executeEdits('alloy-paste', [{ range: sel, text: clip }]);
        }
      } catch {
        // Browser may block programmatic paste without focus permission
      }
    }
  }
}

export const editorBridge = new EditorBridge();
