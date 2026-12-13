import type {
  AntigravityExtensionItem,
  CheckpointRecord,
  DockerStatusResult,
  ExtensionRuntimePayload,
  GitFileStatus,
  GitWorktreeInfo,
  LocalFileNode,
  OpenVsxExtension,
  PolyglotWorkspaceSummary,
  WorkspaceDiagnosticsResult,
} from '../../shared/types';

export interface AlloyElectronBridge {
  isElectron: boolean;
  platform: string;
  window: {
    minimize: () => Promise<void>;
    maximize: () => Promise<boolean>;
    close: () => Promise<void>;
    isMaximized: () => Promise<boolean>;
    newWindow: () => Promise<boolean>;
    toggleDevTools: () => Promise<void>;
  };
  fs: {
    openFolderDialog: () => Promise<string | null>;
    openFileDialog: () => Promise<{
      fullPath: string;
      dirPath: string;
      fileName: string;
      content: string;
    } | null>;
    saveFileDialog: (defaultName: string, content: string) => Promise<string | null>;
    readTree: (rootDir: string) => Promise<LocalFileNode[]>;
    readFile: (rootDir: string, relPath: string) => Promise<string>;
    readFileBase64: (
      rootDir: string,
      relPath: string
    ) => Promise<{ mime: string; base64: string; size: number }>;
    writeFile: (rootDir: string, relPath: string, content: string) => Promise<void>;
    createFolder: (rootDir: string, relPath: string) => Promise<void>;
    renamePath: (rootDir: string, fromPath: string, toPath: string) => Promise<void>;
    deletePath: (rootDir: string, relPath: string) => Promise<void>;
    searchInFolder: (
      rootDir: string,
      query: string
    ) => Promise<Array<{ relativePath: string; fullPath: string; line: number; preview: string }>>;
    onFsChange: (cb: () => void) => () => void;
  };
  terminal: {
    create: (cwd: string) => Promise<{ id: string; shell: string; cwd: string }>;
    write: (id: string, data: string) => Promise<boolean>;
    resize: (id: string, cols: number, rows: number) => Promise<void>;
    kill: (id: string) => Promise<void>;
    runOneShot: (cwd: string, command: string) => Promise<{ exitCode: number; output: string }>;
    onData: (cb: (payload: { id: string; data: string }) => void) => () => void;
    onExit: (cb: (payload: { id: string; code: number | null }) => void) => () => void;
  };
  git: {
    status: (cwd: string) => Promise<{ isRepo: boolean; branch: string; files: GitFileStatus[] }>;
    diff: (cwd: string, filePath?: string) => Promise<string>;
    stage: (cwd: string, filePath: string) => Promise<void>;
    unstage: (cwd: string, filePath: string) => Promise<void>;
    commit: (cwd: string, message: string) => Promise<string>;
    clone: (repoUrl: string, parentDir?: string) => Promise<string | null>;
    listWorktrees: (cwd: string) => Promise<GitWorktreeInfo[]>;
    createWorktree: (cwd: string, branchName: string) => Promise<string>;
    removeWorktree: (cwd: string, worktreePath: string) => Promise<void>;
    blameFile: (
      cwd: string,
      filePath: string
    ) => Promise<{ author: string; relativeTime: string; message: string } | null>;
  };
  checkpoints: {
    create: (rootDir: string, label: string, targetPaths: string[]) => Promise<CheckpointRecord>;
    list: (rootDir: string) => Promise<CheckpointRecord[]>;
    rollback: (rootDir: string, checkpointId: string) => Promise<boolean>;
  };
  openvsx: {
    search: (
      query: string,
      category?: string,
      sortBy?: 'relevance' | 'downloadCount'
    ) => Promise<OpenVsxExtension[]>;
    details: (namespace: string, name: string) => Promise<OpenVsxExtension>;
    install: (namespace: string, name: string) => Promise<OpenVsxExtension>;
    uninstall: (folderName: string) => Promise<boolean>;
    toggleEnabled: (
      folderName: string,
      disabled: boolean
    ) => Promise<OpenVsxExtension | null>;
    toggleAutoUpdate: (
      folderName: string,
      autoUpdate: boolean
    ) => Promise<OpenVsxExtension | null>;
    installVsixDialog: () => Promise<OpenVsxExtension | null>;
    listInstalled: () => Promise<OpenVsxExtension[]>;
    loadRuntime: () => Promise<ExtensionRuntimePayload>;
  };
  lsp: {
    diagnostics: (cwd: string) => Promise<WorkspaceDiagnosticsResult>;
  };
  antigravity: {
    scan: () => Promise<AntigravityExtensionItem[]>;
    sync: (filterIds?: string[]) => Promise<{
      syncedCount: number;
      totalFound: number;
      items: AntigravityExtensionItem[];
    }>;
  };
  docker: {
    status: (cwd?: string) => Promise<DockerStatusResult>;
    action: (
      action: 'start' | 'stop' | 'restart' | 'remove' | 'logs',
      targetId: string
    ) => Promise<{ exitCode: number; output: string }>;
    compose: (
      cwd: string,
      mode: 'up' | 'down' | 'build'
    ) => Promise<{ exitCode: number; output: string }>;
  };
  devtools: {
    summary: (cwd: string) => Promise<PolyglotWorkspaceSummary>;
    runPython: (
      cwd: string,
      code: string,
      pythonPath?: string
    ) => Promise<{ exitCode: number; stdout: string; stderr: string; durationMs: number }>;
    prettierFormat: (
      cwd: string,
      filePath: string,
      content: string
    ) => Promise<{ formatted: string; usedPrettier: boolean }>;
  };
  config: {
    getRecentProjects: () => Promise<string[]>;
    addRecentProject: (dirPath: string) => Promise<string[]>;
  };
}

declare global {
  interface Window {
    alloy?: AlloyElectronBridge;
  }
}
export {};
