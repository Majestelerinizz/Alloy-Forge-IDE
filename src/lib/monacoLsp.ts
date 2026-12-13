import * as monaco from 'monaco-editor';
import type { ProjectFile } from '../../shared/types';

export interface WorkspaceLspContext {
  workspacePath: string | null;
  cloudFiles: ProjectFile[];
  onOpenFileAtLine: (path: string, line: number) => void;
}

let registeredDisposables: monaco.IDisposable[] = [];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isDefinitionLine(preview: string, word: string): boolean {
  const w = escapeRegex(word);
  const patterns = [
    new RegExp(`\\b(function|class|interface|type|enum)\\s+${w}\\b`),
    new RegExp(`\\b(const|let|var)\\s+${w}\\s*=`),
    new RegExp(`\\bdef\\s+${w}\\s*\\(`),
    new RegExp(`^\\s*class\\s+${w}\\b`),
    new RegExp(`\\bexport\\s+.*\\b${w}\\b`),
  ];
  return patterns.some((re) => re.test(preview));
}

async function findSymbolDefinition(
  word: string,
  ctx: WorkspaceLspContext
): Promise<{ path: string; line: number; preview: string } | null> {
  if (!word || word.length < 2) return null;

  if (ctx.workspacePath && window.alloy) {
    try {
      const hits = await window.alloy.fs.searchInFolder(ctx.workspacePath, word);
      const exactDef = hits.find((h) => isDefinitionLine(h.preview, word));
      if (exactDef) {
        return {
          path: exactDef.relativePath,
          line: exactDef.line,
          preview: exactDef.preview,
        };
      }
    } catch {
      // Ignore search failure
    }
    return null;
  }

  for (const f of ctx.cloudFiles) {
    const lines = f.content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (isDefinitionLine(lines[i], word)) {
        return { path: f.path, line: i + 1, preview: lines[i].trim() };
      }
    }
  }
  return null;
}

export function registerWorkspaceLspProviders(
  getContext: () => WorkspaceLspContext
): () => void {
  for (const d of registeredDisposables) {
    try {
      d.dispose();
    } catch {
      // Ignore
    }
  }
  registeredDisposables = [];

  const openerDisposable = monaco.editor.registerEditorOpener({
    openCodeEditor(_source, resource, selectionOrPosition) {
      const relPath = resource.path.replace(/^\/+/, '');
      if (!relPath) return false;
      const line =
        selectionOrPosition && 'lineNumber' in selectionOrPosition
          ? selectionOrPosition.lineNumber
          : selectionOrPosition && 'startLineNumber' in selectionOrPosition
            ? selectionOrPosition.startLineNumber
            : 1;
      getContext().onOpenFileAtLine(relPath, line);
      return true;
    },
  });
  registeredDisposables.push(openerDisposable);

  const langs = ['typescript', 'javascript', 'python'];
  for (const lang of langs) {
    const defDisp = monaco.languages.registerDefinitionProvider(lang, {
      async provideDefinition(model, position) {
        const wordInfo = model.getWordAtPosition(position);
        if (!wordInfo) return null;
        const match = await findSymbolDefinition(wordInfo.word, getContext());
        if (!match) return null;

        const targetUri = monaco.Uri.file(`/${match.path.replace(/^\/+/, '')}`);
        return {
          uri: targetUri,
          range: new monaco.Range(match.line, 1, match.line, 1),
        };
      },
    });

    const hoverDisp = monaco.languages.registerHoverProvider(lang, {
      async provideHover(model, position) {
        const wordInfo = model.getWordAtPosition(position);
        if (!wordInfo || wordInfo.word.length < 3) return null;
        const match = await findSymbolDefinition(wordInfo.word, getContext());
        if (!match) return null;

        return {
          contents: [
            { value: `**Alloy LSP Tanımı** (\`${match.path}:${match.line}\`)` },
            { value: `\`\`\`${lang}\n${match.preview}\n\`\`\`` },
          ],
        };
      },
    });

    registeredDisposables.push(defDisp, hoverDisp);
  }

  return () => {
    for (const d of registeredDisposables) {
      try {
        d.dispose();
      } catch {
        // Ignore
      }
    }
    registeredDisposables = [];
  };
}
