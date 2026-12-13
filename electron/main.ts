import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import {
  scanAntigravityExtensions,
  syncAntigravityExtensions,
} from './services/antigravitySync.js';
import {
  createCheckpoint,
  listCheckpoints,
  rollbackCheckpoint,
} from './services/checkpoints.js';
import {
  formatWithPrettier,
  getPolyglotWorkspaceSummary,
  runPythonCode,
} from './services/devTools.js';
import {
  getDockerStatus,
  runDockerAction,
  runDockerCompose,
} from './services/docker.js';
import {
  createFolderOnDisk,
  deleteOnDisk,
  readDirectoryTree,
  readFileBase64,
  readFileText,
  renameOnDisk,
  searchInFolder,
  watchWorkspace,
  writeFileText,
} from './services/filesystem.js';
import {
  cloneRepository,
  commitChanges,
  createWorktree,
  getFileBlameSummary,
  getGitDiff,
  getGitStatus,
  listWorktrees,
  removeWorktree,
  stageFile,
  unstageFile,
} from './services/git.js';
import { loadActiveExtensionRuntime } from './services/extensionRuntime.js';
import {
  getExtensionDetails,
  installExtension,
  installVsixFromFile,
  listInstalledExtensions,
  searchOpenVsx,
  toggleExtensionAutoUpdate,
  toggleExtensionEnabled,
  uninstallExtension,
} from './services/openvsx.js';
import { runWorkspaceDiagnostics } from './services/lspBridge.js';
import { terminalManager } from './services/terminal.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface DesktopConfig {
  recentProjects: string[];
}

function getConfigPath(): string {
  return path.join(app.getPath('userData'), 'alloy-desktop.json');
}

function loadDesktopConfig(): DesktopConfig {
  try {
    const p = getConfigPath();
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf-8')) as DesktopConfig;
    }
  } catch {
    // Ignore parse error
  }
  return { recentProjects: [] };
}

function saveDesktopConfig(cfg: DesktopConfig): void {
  const p = getConfigPath();
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(cfg, null, 2), 'utf-8');
}

let mainWindow: BrowserWindow | null = null;

function resolveAppIcon(): string | undefined {
  const fileName = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  const candidates = [
    path.resolve(__dirname, '..', '..', 'assets', fileName),
    path.resolve(app.getAppPath(), 'assets', fileName),
    path.resolve(process.cwd(), 'assets', fileName),
    path.resolve(process.resourcesPath || '', 'assets', fileName),
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function createWindow(): BrowserWindow {
  const iconPath = resolveAppIcon();
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 680,
    frame: false,
    title: 'Alloy IDE',
    ...(iconPath ? { icon: iconPath } : {}),
    backgroundColor: '#111110',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow = win;

  if (iconPath) {
    try {
      win.setIcon(iconPath);
    } catch {
      // Ignore on platforms where setIcon is unsupported
    }
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
  const prodHtml = path.resolve(__dirname, '..', '..', 'dist', 'index.html');
  if (!app.isPackaged && process.env.NODE_ENV !== 'production') {
    void win.loadURL(devUrl);
  } else if (fs.existsSync(prodHtml)) {
    void win.loadFile(prodHtml);
  } else {
    void win.loadURL(devUrl);
  }

  return win;
}

function registerIpc(): void {
  ipcMain.handle('window:minimize', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender) || mainWindow;
    win?.minimize();
  });
  ipcMain.handle('window:maximize', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender) || mainWindow;
    if (!win) return false;
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
    return win.isMaximized();
  });
  ipcMain.handle('window:close', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender) || mainWindow;
    win?.close();
  });
  ipcMain.handle('window:isMaximized', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender) || mainWindow;
    return win?.isMaximized() ?? false;
  });
  ipcMain.handle('window:newWindow', () => {
    createWindow();
    return true;
  });
  ipcMain.handle('window:toggleDevTools', (e) => {
    const win = BrowserWindow.fromWebContents(e.sender) || mainWindow;
    win?.webContents.toggleDevTools();
  });

  ipcMain.handle('fs:openFileDialog', async () => {
    const res = await dialog.showOpenDialog({
      properties: ['openFile'],
      title: 'Alloy IDE — Dosya Aç',
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const fullPath = res.filePaths[0];
    const dirPath = path.dirname(fullPath);
    const fileName = path.basename(fullPath);
    const content = fs.readFileSync(fullPath, 'utf-8');
    return { fullPath, dirPath, fileName, content };
  });

  ipcMain.handle(
    'fs:saveFileDialog',
    async (_e, defaultName: string, content: string) => {
      const res = await dialog.showSaveDialog({
        defaultPath: defaultName,
        title: 'Alloy IDE — Farklı Kaydet',
      });
      if (res.canceled || !res.filePath) return null;
      fs.writeFileSync(res.filePath, content, 'utf-8');
      return res.filePath;
    }
  );

  ipcMain.handle('fs:openFolderDialog', async () => {
    const res = await dialog.showOpenDialog({
      properties: ['openDirectory'],
      title: 'Alloy IDE — Proje Klasörü Aç',
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const chosen = res.filePaths[0];
    const cfg = loadDesktopConfig();
    cfg.recentProjects = [
      chosen,
      ...cfg.recentProjects.filter((p) => p !== chosen),
    ].slice(0, 12);
    saveDesktopConfig(cfg);
    await watchWorkspace(chosen, () => {
      mainWindow?.webContents.send('fs:changed');
    });
    return chosen;
  });

  ipcMain.handle('fs:readTree', async (_e, rootDir: string) => {
    await watchWorkspace(rootDir, () => {
      mainWindow?.webContents.send('fs:changed');
    });
    return readDirectoryTree(rootDir);
  });
  ipcMain.handle('fs:readFile', (_e, rootDir: string, relPath: string) =>
    readFileText(rootDir, relPath)
  );
  ipcMain.handle('fs:readFileBase64', (_e, rootDir: string, relPath: string) =>
    readFileBase64(rootDir, relPath)
  );
  ipcMain.handle(
    'fs:writeFile',
    (_e, rootDir: string, relPath: string, content: string) =>
      writeFileText(rootDir, relPath, content)
  );
  ipcMain.handle('fs:createFolder', (_e, rootDir: string, relPath: string) =>
    createFolderOnDisk(rootDir, relPath)
  );
  ipcMain.handle(
    'fs:renamePath',
    (_e, rootDir: string, fromPath: string, toPath: string) =>
      renameOnDisk(rootDir, fromPath, toPath)
  );
  ipcMain.handle('fs:deletePath', (_e, rootDir: string, relPath: string) =>
    deleteOnDisk(rootDir, relPath)
  );
  ipcMain.handle('fs:searchInFolder', (_e, rootDir: string, query: string) =>
    searchInFolder(rootDir, query)
  );

  ipcMain.handle('terminal:create', (_e, cwd: string) =>
    terminalManager.create(
      cwd || process.cwd(),
      (id, data) => mainWindow?.webContents.send('terminal:data', { id, data }),
      (id, code) => mainWindow?.webContents.send('terminal:exit', { id, code })
    )
  );
  ipcMain.handle('terminal:write', (_e, id: string, data: string) =>
    terminalManager.write(id, data)
  );
  ipcMain.handle(
    'terminal:resize',
    (_e, id: string, cols: number, rows: number) =>
      terminalManager.resize(id, cols, rows)
  );
  ipcMain.handle('terminal:kill', (_e, id: string) => terminalManager.kill(id));
  ipcMain.handle('terminal:runOneShot', (_e, cwd: string, command: string) =>
    terminalManager.runOneShot(cwd, command)
  );
  ipcMain.handle('lsp:diagnostics', (_e, cwd: string) =>
    runWorkspaceDiagnostics(cwd)
  );

  ipcMain.handle('git:status', (_e, cwd: string) => getGitStatus(cwd));
  ipcMain.handle('git:diff', (_e, cwd: string, filePath?: string) =>
    getGitDiff(cwd, filePath)
  );
  ipcMain.handle('git:stage', (_e, cwd: string, filePath: string) =>
    stageFile(cwd, filePath)
  );
  ipcMain.handle('git:unstage', (_e, cwd: string, filePath: string) =>
    unstageFile(cwd, filePath)
  );
  ipcMain.handle('git:commit', (_e, cwd: string, message: string) =>
    commitChanges(cwd, message)
  );
  ipcMain.handle(
    'git:clone',
    async (_e, repoUrl: string, parentDir?: string) => {
      let targetParent = parentDir;
      if (!targetParent) {
        const res = await dialog.showOpenDialog({
          properties: ['openDirectory'],
          title: 'Repo Klonlanacak Klasörü Seçin',
        });
        if (res.canceled || res.filePaths.length === 0) return null;
        targetParent = res.filePaths[0];
      }
      return cloneRepository(repoUrl, targetParent);
    }
  );
  ipcMain.handle('git:listWorktrees', (_e, cwd: string) => listWorktrees(cwd));
  ipcMain.handle(
    'git:createWorktree',
    (_e, cwd: string, branchName: string) => createWorktree(cwd, branchName)
  );
  ipcMain.handle(
    'git:removeWorktree',
    (_e, cwd: string, worktreePath: string) => removeWorktree(cwd, worktreePath)
  );
  ipcMain.handle(
    'git:blameFile',
    (_e, cwd: string, filePath: string) => getFileBlameSummary(cwd, filePath)
  );

  ipcMain.handle(
    'checkpoints:create',
    (_e, rootDir: string, label: string, targetPaths: string[]) =>
      createCheckpoint(rootDir, label, targetPaths)
  );
  ipcMain.handle('checkpoints:list', (_e, rootDir: string) =>
    listCheckpoints(rootDir)
  );
  ipcMain.handle(
    'checkpoints:rollback',
    (_e, rootDir: string, checkpointId: string) =>
      rollbackCheckpoint(rootDir, checkpointId)
  );

  ipcMain.handle(
    'openvsx:search',
    (
      _e,
      query: string,
      category?: string,
      sortBy?: 'relevance' | 'downloadCount'
    ) => searchOpenVsx(query, category, sortBy)
  );
  ipcMain.handle('openvsx:details', (_e, namespace: string, name: string) =>
    getExtensionDetails(namespace, name)
  );
  ipcMain.handle('openvsx:install', (_e, namespace: string, name: string) =>
    installExtension(namespace, name)
  );
  ipcMain.handle('openvsx:uninstall', (_e, folderName: string) =>
    uninstallExtension(folderName)
  );
  ipcMain.handle(
    'openvsx:toggleEnabled',
    (_e, folderName: string, disabled: boolean) =>
      toggleExtensionEnabled(folderName, disabled)
  );
  ipcMain.handle(
    'openvsx:toggleAutoUpdate',
    (_e, folderName: string, autoUpdate: boolean) =>
      toggleExtensionAutoUpdate(folderName, autoUpdate)
  );
  ipcMain.handle('openvsx:installVsixDialog', async () => {
    const res = await dialog.showOpenDialog({
      properties: ['openFile'],
      title: 'Alloy IDE — .vsix Eklenti Paketi Kur',
      filters: [{ name: 'VS Code Extension (.vsix)', extensions: ['vsix'] }],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    return installVsixFromFile(res.filePaths[0]);
  });
  ipcMain.handle('openvsx:listInstalled', () => listInstalledExtensions());
  ipcMain.handle('openvsx:loadRuntime', () => loadActiveExtensionRuntime());

  ipcMain.handle('antigravity:scan', () => scanAntigravityExtensions());
  ipcMain.handle('antigravity:sync', (_e, filterIds?: string[]) =>
    syncAntigravityExtensions(filterIds)
  );

  ipcMain.handle('docker:status', (_e, cwd?: string) => getDockerStatus(cwd));
  ipcMain.handle(
    'docker:action',
    (
      _e,
      action: 'start' | 'stop' | 'restart' | 'remove' | 'logs',
      targetId: string
    ) => runDockerAction(action, targetId)
  );
  ipcMain.handle(
    'docker:compose',
    (_e, cwd: string, mode: 'up' | 'down' | 'build') =>
      runDockerCompose(cwd, mode)
  );

  ipcMain.handle('devtools:summary', (_e, cwd: string) =>
    getPolyglotWorkspaceSummary(cwd)
  );
  ipcMain.handle(
    'devtools:runPython',
    (_e, cwd: string, code: string, pythonPath?: string) =>
      runPythonCode(cwd, code, pythonPath)
  );
  ipcMain.handle(
    'devtools:prettierFormat',
    (_e, cwd: string, filePath: string, content: string) =>
      formatWithPrettier(cwd, filePath, content)
  );

  ipcMain.handle(
    'config:getRecentProjects',
    () => loadDesktopConfig().recentProjects
  );
  ipcMain.handle('config:addRecentProject', (_e, dirPath: string) => {
    const cfg = loadDesktopConfig();
    cfg.recentProjects = [
      dirPath,
      ...cfg.recentProjects.filter((p) => p !== dirPath),
    ].slice(0, 12);
    saveDesktopConfig(cfg);
    return cfg.recentProjects;
  });
}

if (process.platform === 'win32') {
  app.setAppUserModelId('com.alloy.ide');
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  terminalManager.killAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
