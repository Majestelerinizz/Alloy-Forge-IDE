import { contextBridge, ipcRenderer } from 'electron';

const alloyBridge = {
  isElectron: true,
  platform: process.platform,
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    newWindow: () => ipcRenderer.invoke('window:newWindow'),
    toggleDevTools: () => ipcRenderer.invoke('window:toggleDevTools'),
  },
  fs: {
    openFolderDialog: () => ipcRenderer.invoke('fs:openFolderDialog'),
    openFileDialog: () => ipcRenderer.invoke('fs:openFileDialog'),
    saveFileDialog: (defaultName: string, content: string) =>
      ipcRenderer.invoke('fs:saveFileDialog', defaultName, content),
    readTree: (rootDir: string) => ipcRenderer.invoke('fs:readTree', rootDir),
    readFile: (rootDir: string, relPath: string) =>
      ipcRenderer.invoke('fs:readFile', rootDir, relPath),
    readFileBase64: (rootDir: string, relPath: string) =>
      ipcRenderer.invoke('fs:readFileBase64', rootDir, relPath),
    writeFile: (rootDir: string, relPath: string, content: string) =>
      ipcRenderer.invoke('fs:writeFile', rootDir, relPath, content),
    createFolder: (rootDir: string, relPath: string) =>
      ipcRenderer.invoke('fs:createFolder', rootDir, relPath),
    renamePath: (rootDir: string, fromPath: string, toPath: string) =>
      ipcRenderer.invoke('fs:renamePath', rootDir, fromPath, toPath),
    deletePath: (rootDir: string, relPath: string) =>
      ipcRenderer.invoke('fs:deletePath', rootDir, relPath),
    searchInFolder: (rootDir: string, query: string) =>
      ipcRenderer.invoke('fs:searchInFolder', rootDir, query),
    onFsChange: (cb: () => void) => {
      const listener = () => cb();
      ipcRenderer.on('fs:changed', listener);
      return () => ipcRenderer.removeListener('fs:changed', listener);
    },
  },
  terminal: {
    create: (cwd: string) => ipcRenderer.invoke('terminal:create', cwd),
    write: (id: string, data: string) =>
      ipcRenderer.invoke('terminal:write', id, data),
    resize: (id: string, cols: number, rows: number) =>
      ipcRenderer.invoke('terminal:resize', id, cols, rows),
    kill: (id: string) => ipcRenderer.invoke('terminal:kill', id),
    runOneShot: (cwd: string, command: string) =>
      ipcRenderer.invoke('terminal:runOneShot', cwd, command),
    onData: (cb: (payload: { id: string; data: string }) => void) => {
      const listener = (_: unknown, payload: { id: string; data: string }) =>
        cb(payload);
      ipcRenderer.on('terminal:data', listener);
      return () => ipcRenderer.removeListener('terminal:data', listener);
    },
    onExit: (cb: (payload: { id: string; code: number | null }) => void) => {
      const listener = (_: unknown, payload: { id: string; code: number | null }) =>
        cb(payload);
      ipcRenderer.on('terminal:exit', listener);
      return () => ipcRenderer.removeListener('terminal:exit', listener);
    },
  },
  git: {
    status: (cwd: string) => ipcRenderer.invoke('git:status', cwd),
    diff: (cwd: string, filePath?: string) =>
      ipcRenderer.invoke('git:diff', cwd, filePath),
    stage: (cwd: string, filePath: string) =>
      ipcRenderer.invoke('git:stage', cwd, filePath),
    unstage: (cwd: string, filePath: string) =>
      ipcRenderer.invoke('git:unstage', cwd, filePath),
    commit: (cwd: string, message: string) =>
      ipcRenderer.invoke('git:commit', cwd, message),
    clone: (repoUrl: string, parentDir?: string) =>
      ipcRenderer.invoke('git:clone', repoUrl, parentDir),
    listWorktrees: (cwd: string) =>
      ipcRenderer.invoke('git:listWorktrees', cwd),
    createWorktree: (cwd: string, branchName: string) =>
      ipcRenderer.invoke('git:createWorktree', cwd, branchName),
    removeWorktree: (cwd: string, worktreePath: string) =>
      ipcRenderer.invoke('git:removeWorktree', cwd, worktreePath),
    blameFile: (cwd: string, filePath: string) =>
      ipcRenderer.invoke('git:blameFile', cwd, filePath),
  },
  checkpoints: {
    create: (rootDir: string, label: string, targetPaths: string[]) =>
      ipcRenderer.invoke('checkpoints:create', rootDir, label, targetPaths),
    list: (rootDir: string) => ipcRenderer.invoke('checkpoints:list', rootDir),
    rollback: (rootDir: string, checkpointId: string) =>
      ipcRenderer.invoke('checkpoints:rollback', rootDir, checkpointId),
  },
  openvsx: {
    search: (
      query: string,
      category?: string,
      sortBy?: 'relevance' | 'downloadCount'
    ) => ipcRenderer.invoke('openvsx:search', query, category, sortBy),
    details: (namespace: string, name: string) =>
      ipcRenderer.invoke('openvsx:details', namespace, name),
    install: (namespace: string, name: string) =>
      ipcRenderer.invoke('openvsx:install', namespace, name),
    uninstall: (folderName: string) =>
      ipcRenderer.invoke('openvsx:uninstall', folderName),
    toggleEnabled: (folderName: string, disabled: boolean) =>
      ipcRenderer.invoke('openvsx:toggleEnabled', folderName, disabled),
    toggleAutoUpdate: (folderName: string, autoUpdate: boolean) =>
      ipcRenderer.invoke('openvsx:toggleAutoUpdate', folderName, autoUpdate),
    installVsixDialog: () => ipcRenderer.invoke('openvsx:installVsixDialog'),
    listInstalled: () => ipcRenderer.invoke('openvsx:listInstalled'),
    loadRuntime: () => ipcRenderer.invoke('openvsx:loadRuntime'),
  },
  lsp: {
    diagnostics: (cwd: string) => ipcRenderer.invoke('lsp:diagnostics', cwd),
  },
  antigravity: {
    scan: () => ipcRenderer.invoke('antigravity:scan'),
    sync: (filterIds?: string[]) =>
      ipcRenderer.invoke('antigravity:sync', filterIds),
  },
  docker: {
    status: (cwd?: string) => ipcRenderer.invoke('docker:status', cwd),
    action: (
      action: 'start' | 'stop' | 'restart' | 'remove' | 'logs',
      targetId: string
    ) => ipcRenderer.invoke('docker:action', action, targetId),
    compose: (cwd: string, mode: 'up' | 'down' | 'build') =>
      ipcRenderer.invoke('docker:compose', cwd, mode),
  },
  devtools: {
    summary: (cwd: string) => ipcRenderer.invoke('devtools:summary', cwd),
    runPython: (cwd: string, code: string, pythonPath?: string) =>
      ipcRenderer.invoke('devtools:runPython', cwd, code, pythonPath),
    prettierFormat: (cwd: string, filePath: string, content: string) =>
      ipcRenderer.invoke('devtools:prettierFormat', cwd, filePath, content),
  },
  config: {
    getRecentProjects: () => ipcRenderer.invoke('config:getRecentProjects'),
    addRecentProject: (dirPath: string) =>
      ipcRenderer.invoke('config:addRecentProject', dirPath),
  },
};

contextBridge.exposeInMainWorld('alloy', alloyBridge);
