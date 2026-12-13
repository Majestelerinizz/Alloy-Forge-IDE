import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AntigravityExtensionItem,
  CoreExtensionId,
  OpenVsxExtension,
} from '../../shared/types.js';
import { stripJsonc } from './extensionRuntime.js';

const ANTIGRAVITY_EXTENSIONS_ROOT = path.join(
  os.homedir(),
  '.antigravity-ide',
  'extensions'
);
const ALLOY_EXTENSIONS_ROOT = path.join(
  os.homedir(),
  '.alloy-ide',
  'extensions'
);

interface RawAntigravityPkg {
  name?: string;
  publisher?: string;
  displayName?: string;
  description?: string;
  version?: string;
  icon?: string;
  categories?: string[];
  repository?: string | { url?: string };
  license?: string;
  homepage?: string;
  extensionDependencies?: string[];
  contributes?: {
    themes?: Array<{ path?: string }>;
    snippets?: Array<{ path?: string }>;
    languages?: Array<{ configuration?: string }>;
    grammars?: Array<{ path?: string }>;
  };
}

function readJsonSafe<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, '');
    return JSON.parse(stripJsonc(raw)) as T;
  } catch {
    return null;
  }
}

function resolveNls(
  val: string | undefined,
  nls: Record<string, string> | null,
  fallback: string
): string {
  if (!val) return fallback;
  const trimmed = val.trim();
  if (trimmed.startsWith('%') && trimmed.endsWith('%') && nls) {
    const key = trimmed.slice(1, -1);
    if (nls[key]) return nls[key];
  }
  return trimmed;
}

export function matchKnownAlloyEngine(id: string): {
  category: string;
  nativeEngineId: CoreExtensionId | 'alloy.autonomous-agent';
  nativeEngineLabel: string;
} | null {
  const lower = id.toLowerCase();

  if (
    lower === 'ms-azuretools.vscode-docker' ||
    lower === 'ms-azuretools.vscode-containers'
  ) {
    return {
      category: 'Docker & Cloud',
      nativeEngineId: 'alloy.docker',
      nativeEngineLabel: 'Docker & Containers Canlı Panel (CLI)',
    };
  }

  if (
    lower === 'ms-python.python' ||
    lower === 'ms-python.debugpy' ||
    lower === 'ms-python.vscode-python-envs' ||
    lower === 'meta.pyrefly' ||
    lower === 'charliermarsh.ruff' ||
    lower === 'ms-python.vscode-pylance'
  ) {
    return {
      category: 'Python & Tooling',
      nativeEngineId: 'alloy.python-tools',
      nativeEngineLabel: 'Python Ortam & Pyrefly/Ruff LSP',
    };
  }

  if (
    lower === 'ms-toolsai.jupyter' ||
    lower === 'ms-toolsai.jupyter-keymap' ||
    lower === 'ms-toolsai.jupyter-renderers' ||
    lower === 'ms-toolsai.vscode-jupyter-cell-tags' ||
    lower === 'ms-toolsai.vscode-jupyter-slideshow'
  ) {
    return {
      category: 'Jupyter Notebook',
      nativeEngineId: 'alloy.jupyter',
      nativeEngineLabel: 'Jupyter .ipynb Editör, Tags, Slideshow & Hücre Çalıştırıcı',
    };
  }

  if (lower === 'tomoki1207.pdf') {
    return {
      category: 'Belgeler',
      nativeEngineId: 'alloy.pdf-viewer',
      nativeEngineLabel: 'Yerleşik PDF Görüntüleyici',
    };
  }

  if (lower === 'mechatroner.rainbow-csv') {
    return {
      category: 'Veri & CSV',
      nativeEngineId: 'alloy.rainbow-csv',
      nativeEngineLabel: 'Rainbow CSV Renkli Tablo, Sıralama & Filtre',
    };
  }

  if (
    lower === 'jasdeepkhalsa.html-md-converter-vscode' ||
    lower === 'html-validate.vscode-html-validate' ||
    lower === 'fenma.angular-team-html-formatter' ||
    lower === 'wumbl3.rainbow-html' ||
    lower === 'rahuldhole.untangled-html' ||
    lower === 'jgermade.icss-lang' ||
    lower === 'bradlc.vscode-tailwindcss' ||
    lower === 'formulahendry.auto-rename-tag'
  ) {
    return {
      category: 'HTML, MD & CSS',
      nativeEngineId: 'alloy.html-suite',
      nativeEngineLabel: 'HTML / Tailwind / MD Dönüştürücü, Validator & Formatter',
    };
  }

  if (lower === 'yumma-css.eclipsa') {
    return {
      category: 'Tema',
      nativeEngineId: 'alloy.formatter',
      nativeEngineLabel: 'Eclipsa Renk Teması (Canlı Monaco)',
    };
  }

  if (lower === 'esbenp.prettier-vscode') {
    return {
      category: 'Formatters',
      nativeEngineId: 'alloy.formatter',
      nativeEngineLabel: 'Prettier & Alloy Kod Biçimlendirici (CLI + Monaco)',
    };
  }

  if (lower === 'dbaeumer.vscode-eslint') {
    return {
      category: 'Linter',
      nativeEngineId: 'alloy.diagnostics',
      nativeEngineLabel: 'ESLint & TypeScript Canlı Linter (CLI + Problems)',
    };
  }

  if (lower === 'eamodio.gitlens') {
    return {
      category: 'Git',
      nativeEngineId: 'alloy.git-blame',
      nativeEngineLabel: 'Git Blame Lens & Kaynak Kontrolü',
    };
  }

  if (lower === 'usernamehw.errorlens') {
    return {
      category: 'Diagnostics',
      nativeEngineId: 'alloy.error-lens',
      nativeEngineLabel: 'Error Lens Satır İçi Hata Vurgulayıcı (Canlı Monaco)',
    };
  }

  if (lower === 'gruntfuggly.todo-tree') {
    return {
      category: 'Verimlilik',
      nativeEngineId: 'alloy.todo-tree',
      nativeEngineLabel: 'TODO / FIXME Ağaç Tarayıcı (Canlı Çalışma Alanı)',
    };
  }

  if (lower === 'github.vscode-github-actions') {
    return {
      category: 'CI/CD & DevOps',
      nativeEngineId: 'alloy.github-actions',
      nativeEngineLabel: 'GitHub Actions Workflow Paneli',
    };
  }

  if (
    lower.startsWith('devsense.') ||
    lower.startsWith('laravel.') ||
    lower === 'absszero.vscode-laravel-goto' ||
    lower === 'andndre.laravel-ide-helper-runner' ||
    lower === 'shufo.vscode-blade-formatter'
  ) {
    return {
      category: 'PHP & Laravel',
      nativeEngineId: 'alloy.polyglot-runners',
      nativeEngineLabel: 'PHP / Laravel / Blade Formatter & Artisan Runner',
    };
  }

  if (lower === 'dart-code.dart-code' || lower === 'dart-code.flutter') {
    return {
      category: 'Dart & Flutter',
      nativeEngineId: 'alloy.polyglot-runners',
      nativeEngineLabel: 'Dart Analyze & Flutter Runner',
    };
  }

  if (
    lower === 'golang.go' ||
    lower === 'llvm-vs-code-extensions.vscode-clangd' ||
    lower === 'ms-vscode.powershell' ||
    lower === 'shopify.ruby-lsp' ||
    lower === 'vscjava.vscode-gradle' ||
    lower === 'googlecloudtools.datacloud' ||
    lower === 'rust-lang.rust-analyzer' ||
    lower === 'prisma.prisma' ||
    lower === 'mtxr.sqltools' ||
    lower === 'redhat.vscode-yaml' ||
    lower === 'hashicorp.terraform' ||
    lower === 'ms-kubernetes-tools.vscode-kubernetes-tools'
  ) {
    return {
      category: 'Diller & Sistemler',
      nativeEngineId: 'alloy.polyglot-runners',
      nativeEngineLabel: 'Çoklu Dil LSP, Snippet & CLI Runner',
    };
  }

  if (lower === 'anthropic.claude-code') {
    return {
      category: 'AI Agents',
      nativeEngineId: 'alloy.autonomous-agent',
      nativeEngineLabel: 'Alloy Otonom AI Agent (Claude Fable/Opus/Sonnet)',
    };
  }

  return null;
}

export function mapNativeAlloyEngine(id: string): {
  category: string;
  nativeEngineId?: CoreExtensionId | 'alloy.autonomous-agent';
  nativeEngineLabel: string;
} {
  const matched = matchKnownAlloyEngine(id);
  if (matched) return matched;
  return {
    category: 'Diller & Sistemler',
    nativeEngineId: 'alloy.polyglot-runners',
    nativeEngineLabel: 'Çoklu Dil LSP, Snippet & CLI Runner',
  };
}

function getActiveFoldersList(antigravityRoot: string): string[] {
  const extsJsonPath = path.join(antigravityRoot, 'extensions.json');
  const parsed = readJsonSafe<Array<{ relativeLocation?: string }>>(extsJsonPath);
  if (Array.isArray(parsed) && parsed.length > 0) {
    const folders = parsed
      .map((item) => item.relativeLocation)
      .filter((loc): loc is string => Boolean(loc && typeof loc === 'string'));
    if (folders.length > 0) return folders;
  }

  if (!fs.existsSync(antigravityRoot)) return [];
  return fs
    .readdirSync(antigravityRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name);
}

function getInstalledIdSet(alloyRoot: string): Set<string> {
  const set = new Set<string>();
  if (!fs.existsSync(alloyRoot)) return set;
  for (const dir of fs.readdirSync(alloyRoot, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const meta = readJsonSafe<OpenVsxExtension>(
      path.join(alloyRoot, dir.name, 'alloy-ext.json')
    );
    if (meta?.id) set.add(meta.id.toLowerCase());
  }
  return set;
}

export function scanAntigravityExtensions(
  antigravityRoot = ANTIGRAVITY_EXTENSIONS_ROOT,
  alloyRoot = ALLOY_EXTENSIONS_ROOT
): AntigravityExtensionItem[] {
  if (!fs.existsSync(antigravityRoot)) return [];
  const folders = getActiveFoldersList(antigravityRoot);
  const syncedIds = getInstalledIdSet(alloyRoot);
  const results: AntigravityExtensionItem[] = [];

  for (const folderName of folders) {
    const folderPath = path.join(antigravityRoot, folderName);
    if (!fs.existsSync(folderPath)) continue;
    const pkg = readJsonSafe<RawAntigravityPkg>(
      path.join(folderPath, 'package.json')
    );
    if (!pkg || !pkg.name) continue;

    const nls = readJsonSafe<Record<string, string>>(
      path.join(folderPath, 'package.nls.json')
    );
    const publisher = pkg.publisher || 'antigravity';
    const id = `${publisher}.${pkg.name}`;
    const displayName = resolveNls(pkg.displayName, nls, pkg.name);
    const description = resolveNls(pkg.description, nls, '');
    const mapping = mapNativeAlloyEngine(id);

    results.push({
      id,
      publisher,
      name: pkg.name,
      displayName,
      description,
      version: pkg.version || '1.0.0',
      folderName,
      category: mapping.category,
      hasThemes: pkg.contributes?.themes?.length || 0,
      hasSnippets: pkg.contributes?.snippets?.length || 0,
      hasLanguages: pkg.contributes?.languages?.length || 0,
      syncedToAlloy: syncedIds.has(id.toLowerCase()),
      nativeEngineId: mapping.nativeEngineId,
      nativeEngineLabel: mapping.nativeEngineLabel,
    });
  }

  return results.sort((a, b) => a.displayName.localeCompare(b.displayName));
}

function copySafeRelative(srcRoot: string, destRoot: string, relPath: string): void {
  if (!relPath) return;
  const srcFull = path.resolve(srcRoot, relPath);
  const destFull = path.resolve(destRoot, relPath);
  const normSrcRoot = path.resolve(srcRoot);
  const normDestRoot = path.resolve(destRoot);
  if (
    (!srcFull.startsWith(normSrcRoot + path.sep) && srcFull !== normSrcRoot) ||
    (!destFull.startsWith(normDestRoot + path.sep) && destFull !== normDestRoot)
  ) {
    return;
  }
  try {
    if (!fs.existsSync(srcFull) || fs.statSync(srcFull).isDirectory()) return;
    fs.mkdirSync(path.dirname(destFull), { recursive: true });
    // Read buffer + writeFileSync avoids copying Windows READONLY/ACL locks on repeated syncs
    const buf = fs.readFileSync(srcFull);
    fs.writeFileSync(destFull, buf);

    // If theme JSON includes a base theme file, copy it too
    if (relPath.toLowerCase().endsWith('.json')) {
      const parsed = readJsonSafe<{ include?: string }>(srcFull);
      if (parsed?.include) {
        const incRel = path.relative(
          normSrcRoot,
          path.resolve(path.dirname(srcFull), parsed.include)
        );
        copySafeRelative(srcRoot, destRoot, incRel);
      }
    }
  } catch {
    // Skip locked/unreadable declarative file cleanly
  }
}

function readIconDataUri(srcRoot: string, iconRel?: string): string | undefined {
  if (!iconRel) return undefined;
  const full = path.resolve(srcRoot, iconRel);
  if (!full.startsWith(path.resolve(srcRoot) + path.sep)) return undefined;
  if (!fs.existsSync(full)) return undefined;
  try {
    const stat = fs.statSync(full);
    if (stat.size > 128 * 1024) return undefined;
    const ext = path.extname(full).toLowerCase();
    const mime =
      ext === '.svg'
        ? 'image/svg+xml'
        : ext === '.jpg' || ext === '.jpeg'
          ? 'image/jpeg'
          : 'image/png';
    return `data:${mime};base64,${fs.readFileSync(full).toString('base64')}`;
  } catch {
    return undefined;
  }
}

export function syncAntigravityExtensions(
  filterIds?: string[],
  antigravityRoot = ANTIGRAVITY_EXTENSIONS_ROOT,
  alloyRoot = ALLOY_EXTENSIONS_ROOT
): { syncedCount: number; totalFound: number; items: AntigravityExtensionItem[] } {
  const discovered = scanAntigravityExtensions(antigravityRoot, alloyRoot);
  const filterSet =
    filterIds && filterIds.length > 0
      ? new Set(filterIds.map((f) => f.toLowerCase()))
      : null;

  fs.mkdirSync(alloyRoot, { recursive: true });
  let syncedCount = 0;

  for (const item of discovered) {
    if (filterSet && !filterSet.has(item.id.toLowerCase())) continue;

    const srcRoot = path.join(antigravityRoot, item.folderName);
    const pkg = readJsonSafe<RawAntigravityPkg>(
      path.join(srcRoot, 'package.json')
    );
    if (!pkg) continue;

    const targetFolder = `${item.publisher}.${item.name}-${item.version}`;
    const destRoot = path.join(alloyRoot, targetFolder);
    try {
      fs.rmSync(destRoot, { recursive: true, force: true });
    } catch {
      // Ignore if Windows holds handle
    }
    fs.mkdirSync(destRoot, { recursive: true });

    // Copy declarative assets only (strictly read-only on source)
    copySafeRelative(srcRoot, destRoot, 'package.json');
    copySafeRelative(srcRoot, destRoot, 'package.nls.json');

    let readme = '';
    for (const rName of ['README.md', 'readme.md', 'Readme.md']) {
      const rPath = path.join(srcRoot, rName);
      if (fs.existsSync(rPath)) {
        try {
          readme = fs.readFileSync(rPath, 'utf-8').slice(0, 14000);
        } catch {
          // Ignore
        }
        break;
      }
    }

    let changelog = '';
    for (const cName of ['CHANGELOG.md', 'changelog.md']) {
      const cPath = path.join(srcRoot, cName);
      if (fs.existsSync(cPath)) {
        try {
          changelog = fs.readFileSync(cPath, 'utf-8').slice(0, 8000);
        } catch {
          // Ignore
        }
        break;
      }
    }

    for (const t of pkg.contributes?.themes || []) {
      if (t.path) copySafeRelative(srcRoot, destRoot, t.path);
    }
    for (const s of pkg.contributes?.snippets || []) {
      if (s.path) copySafeRelative(srcRoot, destRoot, s.path);
    }
    for (const l of pkg.contributes?.languages || []) {
      if (l.configuration) copySafeRelative(srcRoot, destRoot, l.configuration);
    }
    for (const g of pkg.contributes?.grammars || []) {
      if (g.path) copySafeRelative(srcRoot, destRoot, g.path);
    }

    const repoUrl =
      typeof pkg.repository === 'string'
        ? pkg.repository
        : pkg.repository?.url;

    const extMeta: OpenVsxExtension = {
      namespace: item.publisher,
      name: item.name,
      id: item.id,
      displayName: item.displayName,
      description:
        item.description ||
        `${item.displayName} — Antigravity IDE eklentisinden Alloy Forge yerel motoruna senkronize edildi.`,
      version: item.version,
      downloadCount: 0,
      iconUrl: readIconDataUri(srcRoot, pkg.icon),
      publisher: item.publisher,
      readme:
        readme ||
        `# ${item.displayName}\n\nAntigravity IDE profilinizden aktarıldı.\n\n- **Alloy Motoru:** ${item.nativeEngineLabel}\n- **Kimlik:** \`${item.id}\`\n- **Sürüm:** \`v${item.version}\``,
      changelog,
      categories: pkg.categories || [item.category],
      repository: repoUrl,
      license: pkg.license,
      homepage: pkg.homepage,
      dependencies: pkg.extensionDependencies || [],
      installed: true,
      disabled: false,
      autoUpdate: false,
      installedFolder: targetFolder,
      source: 'antigravity-sync',
      nativeEngineId: item.nativeEngineId,
      nativeEngineLabel: item.nativeEngineLabel,
    };

    fs.writeFileSync(
      path.join(destRoot, 'alloy-ext.json'),
      JSON.stringify(extMeta, null, 2),
      'utf-8'
    );
    syncedCount += 1;
  }

  return {
    syncedCount,
    totalFound: discovered.length,
    items: scanAntigravityExtensions(antigravityRoot, alloyRoot),
  };
}
