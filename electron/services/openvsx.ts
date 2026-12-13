import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import AdmZip from 'adm-zip';
import type { OpenVsxExtension } from '../../shared/types.js';
import { matchKnownAlloyEngine } from './antigravitySync.js';

const EXTENSIONS_ROOT = path.join(os.homedir(), '.alloy-ide', 'extensions');

interface OpenVsxSearchResponse {
  extensions?: Array<{
    namespace?: string;
    name?: string;
    displayName?: string;
    description?: string;
    version?: string;
    downloadCount?: number;
    averageRating?: number;
    categories?: string[];
    timestamp?: string;
    files?: {
      icon?: string;
      download?: string;
    };
  }>;
}

export function listInstalledExtensions(): OpenVsxExtension[] {
  if (!fs.existsSync(EXTENSIONS_ROOT)) return [];
  const entries = fs.readdirSync(EXTENSIONS_ROOT, { withFileTypes: true });
  const installed: OpenVsxExtension[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const metaPath = path.join(EXTENSIONS_ROOT, entry.name, 'alloy-ext.json');
    if (fs.existsSync(metaPath)) {
      try {
        const parsed = JSON.parse(
          fs.readFileSync(metaPath, 'utf-8')
        ) as OpenVsxExtension;
        const matched = matchKnownAlloyEngine(parsed.id);
        installed.push({
          ...parsed,
          installed: true,
          disabled: Boolean(parsed.disabled),
          autoUpdate: parsed.autoUpdate !== false,
          installedFolder: entry.name,
          nativeEngineId: parsed.nativeEngineId || matched?.nativeEngineId,
          nativeEngineLabel: parsed.nativeEngineLabel || matched?.nativeEngineLabel,
        });
      } catch {
        // Ignore corrupt manifest
      }
    }
  }
  return installed;
}

export async function searchOpenVsx(
  query: string,
  category?: string,
  sortBy: 'relevance' | 'downloadCount' = 'downloadCount'
): Promise<OpenVsxExtension[]> {
  const params = new URLSearchParams({
    size: '24',
    sortBy,
    sortOrder: 'desc',
  });
  const q = query.trim();
  if (q) params.set('query', q);
  if (category && category.trim()) params.set('category', category.trim());

  const url = `https://open-vsx.org/api/-/search?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`OpenVSX arama hatası (${res.status})`);
  }
  const data = (await res.json()) as OpenVsxSearchResponse;
  const installedList = listInstalledExtensions();
  const installedMap = new Map(installedList.map((e) => [e.id, e]));

  return (data.extensions || []).map((ext) => {
    const ns = ext.namespace || 'community';
    const name = ext.name || 'extension';
    const id = `${ns}.${name}`;
    const local = installedMap.get(id);
    return {
      namespace: ns,
      name,
      id,
      displayName: ext.displayName || name,
      description: ext.description || '',
      version: ext.version || '1.0.0',
      downloadCount: ext.downloadCount || 0,
      averageRating: ext.averageRating,
      iconUrl: ext.files?.icon,
      downloadUrl: ext.files?.download,
      publisher: ns,
      categories: ext.categories || [],
      timestamp: ext.timestamp,
      installed: Boolean(local),
      disabled: local?.disabled,
      autoUpdate: local?.autoUpdate,
      installedFolder: local?.installedFolder,
    };
  });
}

export async function getExtensionDetails(
  namespace: string,
  name: string
): Promise<OpenVsxExtension> {
  const url = `https://open-vsx.org/api/${encodeURIComponent(
    namespace
  )}/${encodeURIComponent(name)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`OpenVSX detay hatası (${res.status})`);
  }
  const meta = (await res.json()) as {
    namespace?: string;
    name?: string;
    displayName?: string;
    description?: string;
    version?: string;
    downloadCount?: number;
    averageRating?: number;
    categories?: string[];
    repository?: string;
    license?: string;
    homepage?: string;
    timestamp?: string;
    dependencies?: Array<{ namespace?: string; extension?: string }>;
    files?: {
      icon?: string;
      download?: string;
      readme?: string;
      changelog?: string;
    };
  };

  let readme = '';
  if (meta.files?.readme) {
    try {
      const rRes = await fetch(meta.files.readme);
      if (rRes.ok) readme = (await rRes.text()).slice(0, 14000);
    } catch {
      // Ignore README fetch error
    }
  }

  let changelog = '';
  if (meta.files?.changelog) {
    try {
      const cRes = await fetch(meta.files.changelog);
      if (cRes.ok) changelog = (await cRes.text()).slice(0, 8000);
    } catch {
      // Ignore changelog fetch error
    }
  }

  const id = `${namespace}.${name}`;
  const installed = listInstalledExtensions().find((e) => e.id === id);

  return {
    namespace,
    name,
    id,
    displayName: meta.displayName || name,
    description: meta.description || '',
    version: meta.version || '1.0.0',
    downloadCount: meta.downloadCount || 0,
    averageRating: meta.averageRating,
    iconUrl: meta.files?.icon,
    downloadUrl: meta.files?.download,
    publisher: namespace,
    categories: meta.categories || [],
    repository: meta.repository,
    license: meta.license,
    homepage: meta.homepage,
    timestamp: meta.timestamp,
    dependencies: (meta.dependencies || [])
      .map((d) =>
        d.namespace && d.extension ? `${d.namespace}.${d.extension}` : ''
      )
      .filter(Boolean),
    readme,
    changelog,
    installed: Boolean(installed),
    disabled: installed?.disabled,
    autoUpdate: installed?.autoUpdate,
    installedFolder: installed?.installedFolder,
  };
}

export async function installExtension(
  namespace: string,
  name: string
): Promise<OpenVsxExtension> {
  const detail = await getExtensionDetails(namespace, name);
  if (!detail.downloadUrl) {
    throw new Error('Bu eklenti için .vsix indirme bağlantısı bulunamadı.');
  }
  const res = await fetch(detail.downloadUrl);
  if (!res.ok) {
    throw new Error(`VSIX indirilemedi (${res.status})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(EXTENSIONS_ROOT, { recursive: true });

  const folderName = `${namespace}.${name}-${detail.version}`;
  const targetDir = path.join(EXTENSIONS_ROOT, folderName);
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });

  const zip = new AdmZip(buf);
  zip.extractAllTo(targetDir, true);

  const matched = matchKnownAlloyEngine(detail.id);
  const saved: OpenVsxExtension = {
    ...detail,
    readme: undefined,
    changelog: undefined,
    installed: true,
    disabled: false,
    autoUpdate: true,
    installedFolder: folderName,
    source: 'openvsx',
    nativeEngineId: matched?.nativeEngineId,
    nativeEngineLabel: matched?.nativeEngineLabel,
  };
  fs.writeFileSync(
    path.join(targetDir, 'alloy-ext.json'),
    JSON.stringify(saved, null, 2),
    'utf-8'
  );
  return saved;
}

export function installVsixFromFile(vsixFilePath: string): OpenVsxExtension {
  if (!fs.existsSync(vsixFilePath)) {
    throw new Error('Seçilen .vsix dosyası bulunamadı.');
  }
  const zip = new AdmZip(vsixFilePath);
  const pkgEntry = zip.getEntry('extension/package.json');
  let publisher = 'local';
  let name = path.basename(vsixFilePath, '.vsix');
  let displayName = name;
  let description = 'Yerel .vsix paketinden kuruldu';
  let version = '1.0.0';
  let categories: string[] = [];

  if (pkgEntry) {
    try {
      const pkg = JSON.parse(pkgEntry.getData().toString('utf-8')) as {
        publisher?: string;
        name?: string;
        displayName?: string;
        description?: string;
        version?: string;
        categories?: string[];
      };
      if (pkg.publisher) publisher = pkg.publisher;
      if (pkg.name) name = pkg.name;
      if (pkg.displayName && !pkg.displayName.startsWith('%')) {
        displayName = pkg.displayName;
      } else {
        displayName = name;
      }
      if (pkg.description && !pkg.description.startsWith('%')) {
        description = pkg.description;
      }
      if (pkg.version) version = pkg.version;
      if (Array.isArray(pkg.categories)) categories = pkg.categories;
    } catch {
      // Fallback to filename metadata
    }
  }

  fs.mkdirSync(EXTENSIONS_ROOT, { recursive: true });
  const folderName = `${publisher}.${name}-${version}`;
  const targetDir = path.join(EXTENSIONS_ROOT, folderName);
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });
  zip.extractAllTo(targetDir, true);

  const extId = `${publisher}.${name}`;
  const matched = matchKnownAlloyEngine(extId);
  const saved: OpenVsxExtension = {
    namespace: publisher,
    name,
    id: extId,
    displayName,
    description,
    version,
    downloadCount: 0,
    publisher,
    categories,
    installed: true,
    disabled: false,
    autoUpdate: false,
    installedFolder: folderName,
    source: 'vsix',
    nativeEngineId: matched?.nativeEngineId,
    nativeEngineLabel: matched?.nativeEngineLabel,
  };
  fs.writeFileSync(
    path.join(targetDir, 'alloy-ext.json'),
    JSON.stringify(saved, null, 2),
    'utf-8'
  );
  return saved;
}

export function toggleExtensionEnabled(
  folderName: string,
  disabled: boolean
): OpenVsxExtension | null {
  const metaPath = path.join(
    EXTENSIONS_ROOT,
    path.basename(folderName),
    'alloy-ext.json'
  );
  if (!fs.existsSync(metaPath)) return null;
  const parsed = JSON.parse(
    fs.readFileSync(metaPath, 'utf-8')
  ) as OpenVsxExtension;
  const updated: OpenVsxExtension = {
    ...parsed,
    installed: true,
    disabled,
    installedFolder: path.basename(folderName),
  };
  fs.writeFileSync(metaPath, JSON.stringify(updated, null, 2), 'utf-8');
  return updated;
}

export function toggleExtensionAutoUpdate(
  folderName: string,
  autoUpdate: boolean
): OpenVsxExtension | null {
  const metaPath = path.join(
    EXTENSIONS_ROOT,
    path.basename(folderName),
    'alloy-ext.json'
  );
  if (!fs.existsSync(metaPath)) return null;
  const parsed = JSON.parse(
    fs.readFileSync(metaPath, 'utf-8')
  ) as OpenVsxExtension;
  const updated: OpenVsxExtension = {
    ...parsed,
    installed: true,
    autoUpdate,
    installedFolder: path.basename(folderName),
  };
  fs.writeFileSync(metaPath, JSON.stringify(updated, null, 2), 'utf-8');
  return updated;
}

export function uninstallExtension(folderName: string): boolean {
  const targetDir = path.join(EXTENSIONS_ROOT, path.basename(folderName));
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
    return true;
  }
  return false;
}
