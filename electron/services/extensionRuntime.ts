import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  ExtensionRuntimeCapabilities,
  ExtensionRuntimePayload,
  LoadedExtensionSnippet,
  LoadedExtensionTheme,
  OpenVsxExtension,
} from '../../shared/types.js';
import { matchKnownAlloyEngine } from './antigravitySync.js';

const DEFAULT_EXTENSIONS_ROOT = path.join(os.homedir(), '.alloy-ide', 'extensions');

export function stripJsonc(raw: string): string {
  let out = '';
  let inString = false;
  let escapeNext = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];

    if (inLineComment) {
      if (ch === '\n' || ch === '\r') {
        inLineComment = false;
        out += ch;
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }

    if (inString) {
      out += ch;
      if (escapeNext) {
        escapeNext = false;
      } else if (ch === '\\') {
        escapeNext = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i++;
      continue;
    }

    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i++;
      continue;
    }

    out += ch;
  }

  // Strip trailing commas before } or ] outside strings cleanly
  let cleaned = '';
  inString = false;
  escapeNext = false;
  for (let i = 0; i < out.length; i++) {
    const ch = out[i];
    if (inString) {
      cleaned += ch;
      if (escapeNext) escapeNext = false;
      else if (ch === '\\') escapeNext = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      cleaned += ch;
      continue;
    }
    if (ch === ',') {
      let j = i + 1;
      while (j < out.length && /\s/.test(out[j])) j++;
      if (out[j] === '}' || out[j] === ']') {
        continue;
      }
    }
    cleaned += ch;
  }

  return cleaned;
}

function parseJsoncFile<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
    return JSON.parse(stripJsonc(raw)) as T;
  } catch {
    return null;
  }
}

function isValidHexColor(val: unknown): val is string {
  return typeof val === 'string' && /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(val.trim());
}

interface RawVsCodeThemeJson {
  include?: string;
  colors?: Record<string, string>;
  tokenColors?: Array<{
    scope?: string | string[];
    settings?: { foreground?: string; fontStyle?: string };
  }>;
}

function loadThemeWithInclude(
  themeFile: string,
  depth = 0
): {
  colors: Record<string, string>;
  rules: Array<{ token: string; foreground?: string; fontStyle?: string }>;
} {
  const data = parseJsoncFile<RawVsCodeThemeJson>(themeFile);
  if (!data) return { colors: {}, rules: [] };

  let baseColors: Record<string, string> = {};
  let baseRules: Array<{ token: string; foreground?: string; fontStyle?: string }> = [];

  if (data.include && depth < 2) {
    const incPath = path.resolve(path.dirname(themeFile), data.include);
    const inc = loadThemeWithInclude(incPath, depth + 1);
    baseColors = inc.colors;
    baseRules = inc.rules;
  }

  const colors: Record<string, string> = { ...baseColors };
  if (data.colors && typeof data.colors === 'object') {
    for (const [k, v] of Object.entries(data.colors)) {
      if (isValidHexColor(v)) {
        colors[k] = v.trim();
      }
    }
  }

  const rules: Array<{ token: string; foreground?: string; fontStyle?: string }> = [
    ...baseRules,
  ];
  if (Array.isArray(data.tokenColors)) {
    for (const entry of data.tokenColors) {
      const fg = entry.settings?.foreground;
      const fsStyle = entry.settings?.fontStyle;
      if (!fg && !fsStyle) continue;
      const cleanFg = isValidHexColor(fg) ? fg.trim().slice(1) : undefined;
      const scopes = Array.isArray(entry.scope)
        ? entry.scope
        : typeof entry.scope === 'string'
          ? entry.scope.split(',')
          : [];
      for (const rawScope of scopes) {
        const token = rawScope.trim();
        if (!token) continue;
        rules.push({
          token,
          ...(cleanFg ? { foreground: cleanFg } : {}),
          ...(typeof fsStyle === 'string' && fsStyle.trim()
            ? { fontStyle: fsStyle.trim() }
            : {}),
        });
      }
    }
  }

  return { colors, rules };
}

interface RawExtensionManifest {
  main?: string;
  browser?: string;
  contributes?: {
    themes?: Array<{ id?: string; label?: string; uiTheme?: string; path?: string }>;
    snippets?: Array<{ language?: string; path?: string }>;
    languages?: Array<{ id?: string; extensions?: string[]; filenames?: string[] }>;
  };
}

export function loadActiveExtensionRuntime(
  extensionsRoot = DEFAULT_EXTENSIONS_ROOT
): ExtensionRuntimePayload {
  const payload: ExtensionRuntimePayload = {
    themes: [],
    snippets: [],
    languageMap: {},
    capabilitiesByExtId: {},
  };

  if (!fs.existsSync(extensionsRoot)) return payload;
  const dirs = fs.readdirSync(extensionsRoot, { withFileTypes: true });

  for (const dir of dirs) {
    if (!dir.isDirectory()) continue;
    const extFolder = path.join(extensionsRoot, dir.name);
    const metaPath = path.join(extFolder, 'alloy-ext.json');
    if (!fs.existsSync(metaPath)) continue;

    let meta: OpenVsxExtension;
    try {
      meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8')) as OpenVsxExtension;
    } catch {
      continue;
    }

    if (meta.disabled) continue;

    const nestedPkg = path.join(extFolder, 'extension', 'package.json');
    const rootPkg = path.join(extFolder, 'package.json');
    const extContentRoot = fs.existsSync(nestedPkg)
      ? path.join(extFolder, 'extension')
      : extFolder;
    const pkgPath = fs.existsSync(nestedPkg) ? nestedPkg : rootPkg;
    const pkg = parseJsoncFile<RawExtensionManifest>(pkgPath);
    const knownMatch = matchKnownAlloyEngine(meta.id);
    const hasNativeEngine = Boolean(meta.nativeEngineLabel || knownMatch);
    if (!pkg) {
      payload.capabilitiesByExtId[meta.id] = {
        hasThemes: 0,
        hasSnippets: 0,
        hasLanguages: 0,
        hasJsEntry: false,
        status: hasNativeEngine ? 'active' : 'manifest-only',
      };
      continue;
    }

    let hasThemes = 0;
    let hasSnippets = 0;
    let hasLanguages = 0;
    const hasJsEntry = Boolean(pkg.main || pkg.browser);

    // 1. Themes
    for (const t of pkg.contributes?.themes || []) {
      if (!t.path) continue;
      const themePath = path.resolve(extContentRoot, t.path);
      const loaded = loadThemeWithInclude(themePath);
      if (Object.keys(loaded.colors).length === 0 && loaded.rules.length === 0) {
        continue;
      }
      const rawLabel = t.label || t.id || meta.displayName;
      const safeId = `ext-${meta.id}-${rawLabel}`
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-');
      const uiTheme: 'vs-dark' | 'vs' =
        t.uiTheme === 'vs' || t.uiTheme === 'hc-light' ? 'vs' : 'vs-dark';

      const themeObj: LoadedExtensionTheme = {
        id: safeId,
        label: rawLabel,
        uiTheme,
        extensionId: meta.id,
        colors: loaded.colors,
        rules: loaded.rules.slice(0, 300),
      };
      payload.themes.push(themeObj);
      hasThemes += 1;
    }

    // 2. Snippets
    let extSnippetCount = 0;
    for (const s of pkg.contributes?.snippets || []) {
      if (!s.path || !s.language) continue;
      const snippetFile = path.resolve(extContentRoot, s.path);
      const parsed = parseJsoncFile<
        Record<
          string,
          {
            prefix?: string | string[];
            body?: string | string[];
            description?: string;
          }
        >
      >(snippetFile);
      if (!parsed || typeof parsed !== 'object') continue;

      for (const [label, item] of Object.entries(parsed)) {
        if (extSnippetCount >= 250) break;
        const prefixes = Array.isArray(item.prefix)
          ? item.prefix
          : typeof item.prefix === 'string'
            ? [item.prefix]
            : [];
        const body = Array.isArray(item.body)
          ? item.body.join('\n')
          : typeof item.body === 'string'
            ? item.body
            : '';
        if (!body || prefixes.length === 0) continue;

        for (const pfx of prefixes.slice(0, 2)) {
          const snip: LoadedExtensionSnippet = {
            extensionId: meta.id,
            language: s.language,
            prefix: pfx,
            label,
            body,
            description: item.description || `${meta.displayName} snippet`,
          };
          payload.snippets.push(snip);
          extSnippetCount += 1;
          hasSnippets += 1;
        }
      }
    }

    // 3. Language file extension & filename mappings
    for (const lang of pkg.contributes?.languages || []) {
      if (!lang.id) continue;
      if (Array.isArray(lang.extensions)) {
        for (const extName of lang.extensions) {
          const cleanExt = extName.trim().toLowerCase();
          if (cleanExt.startsWith('.')) {
            payload.languageMap[cleanExt] = lang.id;
            hasLanguages += 1;
          }
        }
      }
      if (Array.isArray(lang.filenames)) {
        for (const fname of lang.filenames) {
          const cleanName = fname.trim().toLowerCase();
          if (cleanName) {
            payload.languageMap[cleanName] = lang.id;
            hasLanguages += 1;
          }
        }
      }
    }

    const totalDeclarative = hasThemes + hasSnippets + hasLanguages;
    const status: ExtensionRuntimeCapabilities['status'] =
      hasNativeEngine || totalDeclarative > 0
        ? hasJsEntry && !hasNativeEngine
          ? 'partial'
          : 'active'
        : 'manifest-only';

    payload.capabilitiesByExtId[meta.id] = {
      hasThemes,
      hasSnippets,
      hasLanguages,
      hasJsEntry,
      status,
    };
  }

  return payload;
}
