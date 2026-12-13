import * as monaco from 'monaco-editor';
import type { ExtensionRuntimePayload, LoadedExtensionSnippet } from '../../shared/types';
import { formatHtmlOrBlade } from './htmlTools';

let builtInDisposables: monaco.IDisposable[] = [];
let dynamicSnippetDisposables: monaco.IDisposable[] = [];
let dynamicLangMap: Record<string, string> = {};
let customLangsRegistered = false;

export function registerCustomLanguages(): void {
  if (customLangsRegistered) return;
  customLangsRegistered = true;

  const existing = new Set(monaco.languages.getLanguages().map((l) => l.id));

  if (!existing.has('dotenv')) {
    monaco.languages.register({ id: 'dotenv', extensions: ['.env'] });
    monaco.languages.setMonarchTokensProvider('dotenv', {
      tokenizer: {
        root: [
          [/#.*$/, 'comment'],
          [/^[A-Za-z_][A-Za-z0-9_.-]*(?=\s*=)/, 'keyword'],
          [/=/, 'delimiter'],
          [/\$\{[^}]+\}/, 'type'],
          [/"([^"\\]|\\.)*"/, 'string'],
          [/'([^'\\]|\\.)*'/, 'string'],
          [/[0-9]+(\.[0-9]+)?/, 'number'],
        ],
      },
    });
  }

  if (!existing.has('blade')) {
    monaco.languages.register({ id: 'blade', extensions: ['.blade.php'] });
    monaco.languages.setMonarchTokensProvider('blade', {
      tokenizer: {
        root: [
          [/\{\{--[\s\S]*?--\}\}/, 'comment'],
          [/\{\{[\s\S]*?\}\}/, 'type'],
          [/\{!![\s\S]*?!!\}/, 'type'],
          [/@[a-zA-Z_]+/, 'keyword'],
          [/<\/?[a-zA-Z][a-zA-Z0-9-]*/, 'keyword'],
          [/"([^"\\]|\\.)*"/, 'string'],
          [/'([^'\\]|\\.)*'/, 'string'],
        ],
      },
    });
  }

  if (!existing.has('icss')) {
    monaco.languages.register({ id: 'icss', extensions: ['.icss'] });
    monaco.languages.setMonarchTokensProvider('icss', {
      tokenizer: {
        root: [
          [/\/\/.*$/, 'comment'],
          [/\/\*[\s\S]*?\*\//, 'comment'],
          [/[.#]?[a-zA-Z_-][a-zA-Z0-9_-]*(?=\s*$)/, 'type'],
          [/[a-z-]+(?=\s*:)/, 'keyword'],
          [/#[0-9a-fA-F]{3,8}/, 'number'],
          [/"([^"\\]|\\.)*"/, 'string'],
        ],
      },
    });
  }

  if (!existing.has('csv')) {
    monaco.languages.register({ id: 'csv', extensions: ['.csv', '.tsv'] });
    monaco.languages.setMonarchTokensProvider('csv', {
      tokenizer: {
        root: [
          [/"([^"]|"")*"/, 'string'],
          [/[,\t]/, 'delimiter'],
          [/[0-9]+(\.[0-9]+)?/, 'number'],
        ],
      },
    });
  }
}

interface BuiltInSnippetDef {
  languages: string[];
  prefix: string;
  label: string;
  body: string;
  description: string;
}

const BUILT_IN_SNIPPETS: BuiltInSnippetDef[] = [
  {
    languages: ['typescript', 'javascript'],
    prefix: 'rafce',
    label: 'React Arrow Component Export',
    body: [
      'import React from \'react\';',
      '',
      'export const ${1:ComponentName}: React.FC = () => {',
      '  return (',
      '    <div>${2:ComponentName}</div>',
      '  );',
      '};',
    ].join('\n'),
    description: 'React Functional Component with Export',
  },
  {
    languages: ['typescript', 'javascript'],
    prefix: 'rfc',
    label: 'React Function Component',
    body: [
      'export function ${1:ComponentName}() {',
      '  return (',
      '    <div>${2:Content}</div>',
      '  );',
      '}',
    ].join('\n'),
    description: 'Standard React Function Component',
  },
  {
    languages: ['typescript', 'javascript'],
    prefix: 'usestate',
    label: 'React useState Hook',
    body: 'const [${1:state}, set${2:State}] = useState(${3:null});',
    description: 'React useState Hook',
  },
  {
    languages: ['typescript', 'javascript'],
    prefix: 'useeffect',
    label: 'React useEffect Hook',
    body: [
      'useEffect(() => {',
      '  ${1:// effect}',
      '  return () => {',
      '    ${2:// cleanup}',
      '  };',
      '}, [${3:deps}]);',
    ].join('\n'),
    description: 'React useEffect with Cleanup',
  },
  {
    languages: ['typescript', 'javascript'],
    prefix: 'clg',
    label: 'console.log()',
    body: 'console.log(${1:value});',
    description: 'Console log shortcut',
  },
  {
    languages: ['typescript', 'javascript'],
    prefix: 'tryc',
    label: 'Try / Catch Block',
    body: [
      'try {',
      '  ${1:// code}',
      '} catch (err) {',
      '  console.error(err);',
      '}',
    ].join('\n'),
    description: 'Error handling try/catch block',
  },
  {
    languages: ['typescript', 'javascript'],
    prefix: 'asyncfn',
    label: 'Async Arrow Function',
    body: [
      'export async function ${1:fetchData}(${2:id}: string) {',
      '  ${3:return null;}',
      '}',
    ].join('\n'),
    description: 'Async function template',
  },
  {
    languages: ['python'],
    prefix: 'pymain',
    label: 'Python __main__ guard',
    body: ['def main():', '    ${1:pass}', '', 'if __name__ == "__main__":', '    main()'].join(
      '\n'
    ),
    description: 'Python entrypoint',
  },
  {
    languages: ['python'],
    prefix: 'pyclass',
    label: 'Python Class',
    body: [
      'class ${1:ClassName}:',
      '    def __init__(self, ${2:value}):',
      '        self.${2:value} = ${2:value}',
    ].join('\n'),
    description: 'Python class constructor',
  },
  {
    languages: ['python'],
    prefix: 'fastapi',
    label: 'FastAPI Route',
    body: [
      '@app.get("/${1:items}")',
      'async def get_${1:items}():',
      '    return {"ok": True}',
    ].join('\n'),
    description: 'FastAPI GET endpoint',
  },
  {
    languages: ['dockerfile'],
    prefix: 'dockernode',
    label: 'Node.js Production Dockerfile',
    body: [
      'FROM node:20-alpine',
      'WORKDIR /app',
      'COPY package*.json ./',
      'RUN npm ci --only=production',
      'COPY . .',
      'EXPOSE ${1:3000}',
      'CMD ["node", "dist/index.js"]',
    ].join('\n'),
    description: 'Minimal Node.js container image',
  },
  {
    languages: ['dart'],
    prefix: 'stless',
    label: 'Flutter StatelessWidget',
    body: [
      'class ${1:MyWidget} extends StatelessWidget {',
      '  const ${1:MyWidget}({super.key});',
      '',
      '  @override',
      '  Widget build(BuildContext context) {',
      '    return const SizedBox();',
      '  }',
      '}',
    ].join('\n'),
    description: 'Flutter StatelessWidget şablonu',
  },
  {
    languages: ['php'],
    prefix: 'phproute',
    label: 'Laravel Route GET',
    body: "Route::get('/${1:items}', [${2:Controller}::class, '${3:index}'])->name('${1:items}.index');",
    description: 'Laravel Route tanımı',
  },
  {
    languages: ['blade'],
    prefix: 'bladefor',
    label: 'Laravel Blade @foreach',
    body: [
      '@foreach ($${1:items} as $${2:item})',
      '  <div>{{ $${2:item} }}</div>',
      '@endforeach',
    ].join('\n'),
    description: 'Blade @foreach döngüsü',
  },
  {
    languages: ['go'],
    prefix: 'gomain',
    label: 'Go package main',
    body: [
      'package main',
      '',
      'import "fmt"',
      '',
      'func main() {',
      '\tfmt.Println("${1:Alloy Go Ready}")',
      '}',
    ].join('\n'),
    description: 'Go giriş noktası',
  },
  {
    languages: ['yaml'],
    prefix: 'ghnode',
    label: 'GitHub Actions Node CI',
    body: [
      'name: CI',
      'on: [push, pull_request]',
      'jobs:',
      '  build:',
      '    runs-on: ubuntu-latest',
      '    steps:',
      '      - uses: actions/checkout@v4',
      '      - uses: actions/setup-node@v4',
      '        with:',
      '          node-version: 20',
      '      - run: npm ci && npm run build',
    ].join('\n'),
    description: 'GitHub Actions Workflow şablonu',
  },
];

function disposeList(list: monaco.IDisposable[]): void {
  for (const d of list) {
    try {
      d.dispose();
    } catch {
      // Ignore already-disposed providers
    }
  }
}

export function registerBuiltInSnippets(enabled: boolean): void {
  disposeList(builtInDisposables);
  builtInDisposables = [];
  if (!enabled) return;

  const byLang = new Map<string, BuiltInSnippetDef[]>();
  for (const snip of BUILT_IN_SNIPPETS) {
    for (const lang of snip.languages) {
      const arr = byLang.get(lang) || [];
      arr.push(snip);
      byLang.set(lang, arr);
    }
  }

  for (const [lang, list] of byLang.entries()) {
    const disposable = monaco.languages.registerCompletionItemProvider(lang, {
      provideCompletionItems(model, position) {
        const word = model.getWordUntilPosition(position);
        const range: monaco.IRange = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn,
        };
        return {
          suggestions: list.map((s) => ({
            label: s.prefix,
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: `${s.label} — ${s.description}`,
            detail: `Alloy Snippets · ${s.label}`,
            insertText: s.body,
            insertTextRules:
              monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range,
          })),
        };
      },
    });
    builtInDisposables.push(disposable);
  }
}

export function syncExtensionRuntimeToMonaco(
  payload: ExtensionRuntimePayload
): void {
  disposeList(dynamicSnippetDisposables);
  dynamicSnippetDisposables = [];
  dynamicLangMap = { ...(payload.languageMap || {}) };

  // 1. Define color themes loaded from installed .vsix extensions
  for (const theme of payload.themes || []) {
    try {
      monaco.editor.defineTheme(theme.id, {
        base: theme.uiTheme,
        inherit: true,
        rules: theme.rules,
        colors: theme.colors,
      });
    } catch {
      // Skip malformed external theme cleanly
    }
  }

  // 2. Register snippet completion providers loaded from installed .vsix extensions
  const grouped = new Map<string, LoadedExtensionSnippet[]>();
  for (const snip of payload.snippets || []) {
    const normalizedLang =
      snip.language === 'typescriptreact'
        ? 'typescript'
        : snip.language === 'javascriptreact'
          ? 'javascript'
          : snip.language;
    const arr = grouped.get(normalizedLang) || [];
    arr.push(snip);
    grouped.set(normalizedLang, arr);
  }

  for (const [lang, list] of grouped.entries()) {
    const disposable = monaco.languages.registerCompletionItemProvider(lang, {
      provideCompletionItems(model, position) {
        const word = model.getWordUntilPosition(position);
        const range: monaco.IRange = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: word.startColumn,
          endColumn: word.endColumn,
        };
        return {
          suggestions: list.map((s) => ({
            label: s.prefix,
            kind: monaco.languages.CompletionItemKind.Snippet,
            documentation: s.description,
            detail: `${s.extensionId} · ${s.label}`,
            insertText: s.body,
            insertTextRules:
              monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range,
          })),
        };
      },
    });
    dynamicSnippetDisposables.push(disposable);
  }
}

export function getDynamicLanguageForPath(filePath: string): string | null {
  const lower = filePath.toLowerCase();
  const dotIdx = lower.lastIndexOf('.');
  if (dotIdx < 0) return null;
  const ext = lower.slice(dotIdx);
  return dynamicLangMap[ext] || null;
}

export async function formatMonacoDocument(
  editor: monaco.editor.IStandaloneCodeEditor | null,
  language: string
): Promise<boolean> {
  if (!editor) return false;
  const model = editor.getModel();
  if (!model) return false;

  if (language === 'json') {
    try {
      const formatted = JSON.stringify(JSON.parse(model.getValue()), null, 2) + '\n';
      editor.executeEdits('alloy-formatter', [
        { range: model.getFullModelRange(), text: formatted },
      ]);
      return true;
    } catch {
      return false;
    }
  }

  if (language === 'html' || language === 'blade') {
    const formatted = formatHtmlOrBlade(model.getValue());
    editor.executeEdits('alloy-formatter', [
      { range: model.getFullModelRange(), text: formatted },
    ]);
    return true;
  }

  const formatAction = editor.getAction('editor.action.formatDocument');
  if (formatAction && formatAction.isSupported()) {
    await formatAction.run();
    return true;
  }

  // Fallback clean whitespace trim
  const lines = model.getLinesContent().map((l) => l.replace(/[ \t]+$/g, ''));
  editor.executeEdits('alloy-formatter', [
    { range: model.getFullModelRange(), text: lines.join('\n') },
  ]);
  return true;
}
