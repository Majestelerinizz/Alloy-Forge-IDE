export type SymbolKind =
  | 'function'
  | 'class'
  | 'interface'
  | 'const'
  | 'heading'
  | 'key';

export interface DocumentSymbol {
  name: string;
  kind: SymbolKind;
  line: number;
}

export function parseDocumentSymbols(
  content: string,
  language: string
): DocumentSymbol[] {
  if (!content) return [];
  const lines = content.split(/\r?\n/);
  const symbols: DocumentSymbol[] = [];
  const lang = language.toLowerCase();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNo = i + 1;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('/*')) {
      continue;
    }

    if (lang === 'markdown') {
      const h = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (h) {
        symbols.push({ name: h[2].trim(), kind: 'heading', line: lineNo });
      }
      continue;
    }

    if (lang === 'json') {
      if (line.startsWith('  "') || line.startsWith('"')) {
        const k = line.match(/^\s{0,2}"([^"]+)"\s*:/);
        if (k) {
          symbols.push({ name: k[1], kind: 'key', line: lineNo });
        }
      }
      continue;
    }

    if (lang === 'python') {
      const cls = trimmed.match(/^class\s+([A-Za-z_][A-Za-z0-9_]*)/);
      if (cls) {
        symbols.push({ name: cls[1], kind: 'class', line: lineNo });
        continue;
      }
      const fn = trimmed.match(/^(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)/);
      if (fn) {
        symbols.push({ name: fn[1], kind: 'function', line: lineNo });
      }
      continue;
    }

    if (lang === 'css' || lang === 'scss') {
      const sel = trimmed.match(/^([.#][A-Za-z0-9_-]+|:[a-z-]+)\s*\{/);
      if (sel) {
        symbols.push({ name: sel[1], kind: 'key', line: lineNo });
      }
      continue;
    }

    // .env style keys
    if (lang === 'plaintext' || lang === 'ini') {
      const envMatch = trimmed.match(/^([A-Z0-9_]{2,})\s*=/);
      if (envMatch) {
        symbols.push({ name: envMatch[1], kind: 'key', line: lineNo });
      }
      continue;
    }

    // TypeScript / JavaScript
    const fnDecl = trimmed.match(
      /^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)/
    );
    if (fnDecl) {
      symbols.push({ name: fnDecl[1], kind: 'function', line: lineNo });
      continue;
    }

    const clsDecl = trimmed.match(
      /^(?:export\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][A-Za-z0-9_$]*)/
    );
    if (clsDecl) {
      symbols.push({ name: clsDecl[1], kind: 'class', line: lineNo });
      continue;
    }

    const ifaceDecl = trimmed.match(
      /^(?:export\s+)?(?:interface|type)\s+([A-Za-z_$][A-Za-z0-9_$]*)/
    );
    if (ifaceDecl) {
      symbols.push({ name: ifaceDecl[1], kind: 'interface', line: lineNo });
      continue;
    }

    const constDecl = trimmed.match(
      /^(?:export\s+)?const\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=/
    );
    if (constDecl) {
      symbols.push({ name: constDecl[1], kind: 'const', line: lineNo });
    }
  }

  return symbols.slice(0, 120);
}
