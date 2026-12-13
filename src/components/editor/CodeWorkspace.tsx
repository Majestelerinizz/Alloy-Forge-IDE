import React, { useEffect, useMemo, useRef, useState } from 'react';
import Editor, { DiffEditor } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Columns2,
  FileCode2,
  GitBranch,
  GitCompare,
  KeyRound,
  Loader2,
  Palette,
  Save,
  ShieldCheck,
  Sparkles,
  Table2,
  User,
  Wand2,
  WrapText,
  X,
  XCircle,
} from 'lucide-react';
import type { EditorProblem } from '../../../shared/types';
import { editorBridge } from '../../lib/editorBridge';
import {
  htmlToMarkdown,
  markdownToHtml,
  validateHtmlDocument,
} from '../../lib/htmlTools';
import { initMonacoEnvironment } from '../../lib/monaco';
import { registerWorkspaceLspProviders } from '../../lib/monacoLsp';
import { formatMonacoDocument } from '../../lib/monacoRuntime';
import { parseDocumentSymbols } from '../../lib/symbolParser';
import { detectLanguageFromPath, useIdeStore } from '../../store/useIdeStore';
import { MarkdownRenderer } from '../common/MarkdownRenderer';
import { ExtensionDetailTab } from '../desktop/ExtensionsPanel';
import { RestClientTab } from '../desktop/RestClientTab';
import { WelcomeView } from '../desktop/WelcomeView';
import { NotebookEditor } from './NotebookEditor';
import { PdfViewerTab } from './PdfViewerTab';
import { RainbowCsvEditor } from './RainbowCsvEditor';

initMonacoEnvironment();

export function CodeWorkspace() {
  const isDesktop = useIdeStore((s) => s.isDesktop);
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const activeMonacoTheme = useIdeStore((s) => s.activeMonacoTheme);
  const extensionRuntime = useIdeStore((s) => s.extensionRuntime);
  const coreExtensions = useIdeStore((s) => s.coreExtensions);
  const problems = useIdeStore((s) => s.problems);
  const showRestClient = useIdeStore((s) => s.showRestClient);
  const showMarkdownPreview = useIdeStore((s) => s.showMarkdownPreview);
  const autoSave = useIdeStore((s) => s.autoSave);
  const wordWrap = useIdeStore((s) => s.wordWrap);
  const showMinimap = useIdeStore((s) => s.showMinimap);
  const splitFilePath = useIdeStore((s) => s.splitFilePath);
  const cursorPos = useIdeStore((s) => s.cursorPos);
  const workspacePath = useIdeStore((s) => s.workspacePath);
  const localFilesCache = useIdeStore((s) => s.localFilesCache);
  const projects = useIdeStore((s) => s.projects);
  const activeProjectId = useIdeStore((s) => s.activeProjectId);
  const openTabs = useIdeStore((s) => s.openTabs);
  const activeFilePath = useIdeStore((s) => s.activeFilePath);
  const dirtyFiles = useIdeStore((s) => s.dirtyFiles);
  const pendingDiff = useIdeStore((s) => s.pendingDiff);
  const activeExtensionDetail = useIdeStore((s) => s.activeExtensionDetail);
  const gitStatus = useIdeStore((s) => s.gitStatus);
  const checkpoints = useIdeStore((s) => s.checkpoints);
  const selectedModel = useIdeStore((s) => s.selectedModel);
  const aiStreaming = useIdeStore((s) => s.aiStreaming);
  const hasOpenRouterEnv = useIdeStore((s) => s.hasOpenRouterEnv);
  const apiKeys = useIdeStore((s) => s.apiKeys);

  const openFile = useIdeStore((s) => s.openFile);
  const createFile = useIdeStore((s) => s.createFile);
  const closeTab = useIdeStore((s) => s.closeTab);
  const updateFileContentLocal = useIdeStore((s) => s.updateFileContentLocal);
  const saveFile = useIdeStore((s) => s.saveFile);
  const setPendingDiff = useIdeStore((s) => s.setPendingDiff);
  const applyProposals = useIdeStore((s) => s.applyProposals);
  const setSplitFilePath = useIdeStore((s) => s.setSplitFilePath);
  const setCursorPos = useIdeStore((s) => s.setCursorPos);
  const setUiFlags = useIdeStore((s) => s.setUiFlags);
  const setActiveMonacoTheme = useIdeStore((s) => s.setActiveMonacoTheme);
  const setProblems = useIdeStore((s) => s.setProblems);
  const sendChat = useIdeStore((s) => s.sendChat);
  const showToast = useIdeStore((s) => s.showToast);

  const [inlineAiOpen, setInlineAiOpen] = useState(false);
  const [inlinePrompt, setInlinePrompt] = useState('');
  const [inlineSelection, setInlineSelection] = useState('');
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [rawModePaths, setRawModePaths] = useState<Record<string, boolean>>({});
  const [blameInfo, setBlameInfo] = useState<{
    author: string;
    relativeTime: string;
    message: string;
  } | null>(null);

  const activePathRef = useRef<string | null>(activeFilePath);
  activePathRef.current = activeFilePath;
  const errorLensRef = useRef<monaco.editor.IEditorDecorationsCollection | null>(
    null
  );

  const isDark = ideTheme === 'dark';
  const monacoTheme =
    activeMonacoTheme || (isDark ? 'alloy-forge-dark' : 'alloy-forge-light');

  const cloudProject = projects.find((p) => p.id === activeProjectId);
  const isLocal = Boolean(workspacePath);

  const getFileContent = (filePath: string | null): string | undefined => {
    if (!filePath) return undefined;
    return isLocal
      ? localFilesCache[filePath]
      : cloudProject?.files.find((f) => f.path === filePath)?.content;
  };

  const activeContent = getFileContent(activeFilePath);
  const splitContent = getFileContent(splitFilePath);

  const activeLanguage = activeFilePath
    ? detectLanguageFromPath(activeFilePath)
    : 'plaintext';

  const splitLanguage = splitFilePath
    ? detectLanguageFromPath(splitFilePath)
    : 'plaintext';

  const isMarkdown = activeLanguage === 'markdown';
  const isHtmlFile =
    Boolean(activeFilePath) &&
    (activeFilePath!.toLowerCase().endsWith('.html') ||
      activeFilePath!.toLowerCase().endsWith('.htm'));
  const isPdfFile = Boolean(activeFilePath?.toLowerCase().endsWith('.pdf'));
  const isNotebookFile = Boolean(activeFilePath?.toLowerCase().endsWith('.ipynb'));
  const isCsvFile = Boolean(
    activeFilePath &&
      (activeFilePath.toLowerCase().endsWith('.csv') ||
        activeFilePath.toLowerCase().endsWith('.tsv'))
  );
  const useRawMode = Boolean(activeFilePath && rawModePaths[activeFilePath]);
  const showRichPdf = isPdfFile && coreExtensions['alloy.pdf-viewer'];
  const showRichNotebook =
    isNotebookFile && coreExtensions['alloy.jupyter'] && !useRawMode;
  const showRichCsv =
    isCsvFile && coreExtensions['alloy.rainbow-csv'] && !useRawMode;

  const symbols = useMemo(
    () => parseDocumentSymbols(activeContent || '', activeLanguage),
    [activeContent, activeLanguage]
  );

  const currentSymbol = useMemo(() => {
    let found: string | null = null;
    for (const s of symbols) {
      if (s.line <= cursorPos.line) {
        found = s.name;
      } else {
        break;
      }
    }
    return found;
  }, [symbols, cursorPos.line]);

  useEffect(() => {
    editorBridge.registerInlineAiOpener(() => {
      setInlineSelection(editorBridge.getSelectedText());
      setInlineAiOpen(true);
    });
    const disposeLsp = registerWorkspaceLspProviders(() => {
      const s = useIdeStore.getState();
      const proj = s.projects.find((p) => p.id === s.activeProjectId);
      return {
        workspacePath: s.workspacePath,
        cloudFiles: proj?.files || [],
        onOpenFileAtLine: (targetPath, line) => {
          void s.openFile(targetPath).then(() => {
            setTimeout(() => editorBridge.revealLine(line), 60);
          });
        },
      };
    });
    return () => {
      editorBridge.registerInlineAiOpener(null);
      disposeLsp();
    };
  }, []);

  // Git Blame Lens on active file
  useEffect(() => {
    if (
      !coreExtensions['alloy.git-blame'] ||
      !workspacePath ||
      !activeFilePath ||
      !window.alloy?.git.blameFile
    ) {
      setBlameInfo(null);
      return;
    }
    let cancelled = false;
    void window.alloy.git
      .blameFile(workspacePath, activeFilePath)
      .then((res) => {
        if (!cancelled) setBlameInfo(res);
      })
      .catch(() => {
        if (!cancelled) setBlameInfo(null);
      });
    return () => {
      cancelled = true;
    };
  }, [coreExtensions, workspacePath, activeFilePath]);

  // Live Monaco Diagnostics -> Problems store
  useEffect(() => {
    if (!coreExtensions['alloy.diagnostics']) {
      setProblems([]);
      return;
    }
    const collectMarkers = () => {
      const markers = monaco.editor.getModelMarkers({});
      const mapped: EditorProblem[] = markers
        .filter(
          (m) =>
            m.severity === monaco.MarkerSeverity.Error ||
            m.severity === monaco.MarkerSeverity.Warning
        )
        .slice(0, 80)
        .map((m) => ({
          resource: m.resource.path.replace(/^\/+/, ''),
          message: m.message,
          severity:
            m.severity === monaco.MarkerSeverity.Error ? 'error' : 'warning',
          line: m.startLineNumber,
          column: m.startColumn,
        }));
      setProblems(mapped);
    };

    collectMarkers();
    const sub = monaco.editor.onDidChangeMarkers(() => {
      collectMarkers();
    });
    return () => sub.dispose();
  }, [coreExtensions, setProblems]);

  // Live HTML Validator markers (html-validate suite)
  useEffect(() => {
    const models = monaco.editor.getModels();
    if (!coreExtensions['alloy.html-suite'] || !isHtmlFile || !activeFilePath) {
      for (const m of models) {
        monaco.editor.setModelMarkers(m, 'alloy-html-validate', []);
      }
      return;
    }
    const timer = setTimeout(() => {
      const targetModel =
        monaco.editor
          .getModels()
          .find((m) => m.uri.path.replace(/^\/+/, '') === activeFilePath) ||
        editorBridge.getEditor()?.getModel();
      if (!targetModel || activeContent === undefined) return;
      const issues = validateHtmlDocument(activeContent, activeFilePath);
      monaco.editor.setModelMarkers(
        targetModel,
        'alloy-html-validate',
        issues.map((iss) => ({
          severity:
            iss.severity === 'error'
              ? monaco.MarkerSeverity.Error
              : monaco.MarkerSeverity.Warning,
          message: iss.message,
          startLineNumber: iss.line,
          startColumn: iss.column,
          endLineNumber: iss.line,
          endColumn: iss.column + 8,
        }))
      );
    }, 320);
    return () => clearTimeout(timer);
  }, [coreExtensions, isHtmlFile, activeFilePath, activeContent]);

  // Native Error Lens inline line decorations
  useEffect(() => {
    const editor = editorBridge.getEditor();
    if (!editor) return;
    if (!errorLensRef.current) {
      errorLensRef.current = editor.createDecorationsCollection([]);
    }
    if (!coreExtensions['alloy.error-lens'] || !activeFilePath) {
      errorLensRef.current.set([]);
      return;
    }

    const activeIssues = problems.filter(
      (p) =>
        p.resource === activeFilePath ||
        p.resource.endsWith(`/${activeFilePath}`) ||
        activeFilePath.endsWith(`/${p.resource}`)
    );

    const byLine = new Map<number, EditorProblem>();
    for (const iss of activeIssues) {
      const existing = byLine.get(iss.line);
      if (!existing || (existing.severity === 'warning' && iss.severity === 'error')) {
        byLine.set(iss.line, iss);
      }
    }

    const decos: monaco.editor.IModelDeltaDecoration[] = [];
    for (const [line, iss] of byLine.entries()) {
      const isErr = iss.severity === 'error';
      const shortMsg = iss.message.replace(/\s+/g, ' ').slice(0, 96);
      decos.push({
        range: new monaco.Range(line, 1, line, 1),
        options: {
          isWholeLine: true,
          className: isErr
            ? 'alloy-error-lens-line-err'
            : 'alloy-error-lens-line-warn',
          after: {
            content: `  ${isErr ? '✕' : '⚠'} ${shortMsg}`,
            inlineClassName: isErr
              ? 'alloy-error-lens-after-err'
              : 'alloy-error-lens-after-warn',
          },
        },
      });
    }

    errorLensRef.current.set(decos);
  }, [problems, activeFilePath, activeContent, coreExtensions]);

  // Debounced Auto Save
  useEffect(() => {
    if (!autoSave || !activeFilePath || !dirtyFiles[activeFilePath]) return;
    const timer = setTimeout(() => {
      void saveFile(activeFilePath);
    }, 1200);
    return () => clearTimeout(timer);
  }, [autoSave, activeFilePath, activeContent, dirtyFiles, saveFile]);

  const handleConvertHtmlMd = async () => {
    if (!activeFilePath || activeContent === undefined) return;
    if (isHtmlFile) {
      const target = activeFilePath.replace(/\.html?$/i, '.md');
      await createFile(target, htmlToMarkdown(activeContent));
      showToast(`HTML → Markdown oluşturuldu: ${target}`);
    } else if (isMarkdown) {
      const target = activeFilePath.replace(/\.md$/i, '.html');
      await createFile(target, markdownToHtml(activeContent));
      showToast(`Markdown → HTML oluşturuldu: ${target}`);
    }
  };

  const handleMountPrimary = (editor: monaco.editor.IStandaloneCodeEditor) => {
    editorBridge.setEditor(editor);
    editor.onDidChangeCursorPosition((ev) => {
      setCursorPos(ev.position.lineNumber, ev.position.column);
      if (activePathRef.current) {
        editorBridge.recordNav(activePathRef.current, ev.position.lineNumber);
      }
    });
    editor.onDidChangeModelContent(() => {
      const pos = editor.getPosition();
      if (activePathRef.current && pos) {
        editorBridge.recordEdit(activePathRef.current, pos.lineNumber);
      }
    });
  };

  const handleFormatActive = async () => {
    if (
      isDesktop &&
      workspacePath &&
      activeFilePath &&
      activeContent !== undefined &&
      window.alloy?.devtools.prettierFormat
    ) {
      const res = await window.alloy.devtools.prettierFormat(
        workspacePath,
        activeFilePath,
        activeContent
      );
      if (res.usedPrettier) {
        if (res.formatted !== activeContent) {
          updateFileContentLocal(activeFilePath, res.formatted);
        }
        showToast('Prettier CLI ile biçimlendirildi.');
        return;
      }
    }
    const ok = await formatMonacoDocument(editorBridge.getEditor(), activeLanguage);
    showToast(ok ? 'Doküman biçimlendirildi.' : 'Biçimlendirme uygulanamadı.');
  };

  const handleHistoryNav = async (dir: 'back' | 'forward') => {
    const target =
      dir === 'back' ? editorBridge.goBack() : editorBridge.goForward();
    if (!target) return;
    editorBridge.withSuppressedNav(() => {
      void openFile(target.path).then(() => {
        setTimeout(() => editorBridge.revealLine(target.line), 50);
      });
    });
  };

  const handleInlineSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlinePrompt.trim() || aiStreaming) return;
    const fullPrompt = inlineSelection
      ? `${inlinePrompt.trim()}\n\nSeçili kod:\n\`\`\`\n${inlineSelection.slice(0, 1200)}\n\`\`\``
      : inlinePrompt.trim();
    setInlinePrompt('');
    setInlineAiOpen(false);
    setUiFlags({ showAiPanel: true, aiTab: 'chat' });
    await sendChat(fullPrompt, activeFilePath ? [activeFilePath] : [], true);
  };

  const hasAnyLiveKey =
    hasOpenRouterEnv ||
    Object.values(apiKeys || {}).some((k) => Boolean(k && k.trim()));

  const errorCount = problems.filter((p) => p.severity === 'error').length;
  const warningCount = problems.filter((p) => p.severity === 'warning').length;

  const shellBg = isDark
    ? 'bg-[#111110] text-[#E7E5DF]'
    : 'bg-[#FAFAF7] text-[#141413]';
  const tabBarBg = isDark
    ? 'border-[#262522] bg-[#161513]'
    : 'border-[#E6E4DD] bg-[#F3F2EC]';
  const crumbBg = isDark
    ? 'border-[#22211E] bg-[#121210] text-[#9C9990]'
    : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#57544F]';
  const statusBg = isDark
    ? 'border-[#262522] bg-[#161513] text-[#A8A49B]'
    : 'border-[#E6E4DD] bg-[#F3F2EC] text-[#57544F]';

  if (showRestClient && coreExtensions['alloy.rest-client']) {
    return <RestClientTab />;
  }

  if (activeExtensionDetail) {
    return <ExtensionDetailTab />;
  }

  if (pendingDiff) {
    const originalContent = getFileContent(pendingDiff.path) ?? '';
    return (
      <div className={`flex min-h-0 flex-1 flex-col ${shellBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 text-[#FBBF24]">
            <GitCompare className="h-4 w-4 text-[#F59E0B]" />
            <span>
              <strong>AI Diff Review:</strong>{' '}
              <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono">
                {pendingDiff.path}
              </code>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => void applyProposals([pendingDiff])}
              className="flex items-center gap-1 rounded-lg bg-[#10B981] px-3 py-1 font-bold text-[#111110] hover:bg-[#34D399]"
            >
              <Check className="h-3.5 w-3.5" />
              Kabul Et &amp; Diske Yaz
            </button>
            <button
              onClick={() => setPendingDiff(null)}
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 ${
                isDark
                  ? 'border-[#2E2D2A] bg-[#1A1917] text-[#E7E5DF]'
                  : 'border-[#D9D7CE] bg-white text-[#141413]'
              }`}
            >
              <X className="h-3.5 w-3.5" />
              Reddet
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1">
          <DiffEditor
            height="100%"
            theme={monacoTheme}
            language={detectLanguageFromPath(pendingDiff.path)}
            original={originalContent}
            modified={pendingDiff.content}
            options={{
              readOnly: true,
              renderSideBySide: true,
              minimap: { enabled: false },
              fontSize: 13,
            }}
          />
        </div>
      </div>
    );
  }

  if (isDesktop && !workspacePath) {
    return <WelcomeView />;
  }

  return (
    <div className={`relative flex min-h-0 flex-1 flex-col ${shellBg}`}>
      {/* Tab Bar + Right Editor Actions */}
      {openTabs.length > 0 && (
        <div className={`flex items-center justify-between border-b ${tabBarBg}`}>
          <div className="flex flex-1 items-center overflow-x-auto">
            {openTabs.map((tabPath) => {
              const isActive = tabPath === activeFilePath;
              const isDirty = Boolean(dirtyFiles[tabPath]);
              const fileName = tabPath.split('/').pop() || tabPath;
              return (
                <div
                  key={tabPath}
                  className={`flex shrink-0 items-center gap-2 border-r px-3 py-2 text-xs transition ${
                    isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'
                  } ${
                    isActive
                      ? isDark
                        ? 'border-t-2 border-t-[#FF542E] bg-[#111110] font-semibold text-white'
                        : 'border-t-2 border-t-[#FF542E] bg-[#FAFAF7] font-semibold text-[#141413]'
                      : isDark
                        ? 'text-[#9C9990] hover:bg-white/5 hover:text-white'
                        : 'text-[#57544F] hover:bg-black/5 hover:text-black'
                  }`}
                >
                  <button
                    onClick={() => void openFile(tabPath)}
                    className="flex items-center gap-1.5"
                  >
                    <span>{fileName}</span>
                    {isDirty && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F59E0B]" />
                    )}
                  </button>
                  <button
                    onClick={() => closeTab(tabPath)}
                    className="rounded p-0.5 opacity-60 hover:bg-white/10 hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-1 px-2">
            {activeFilePath && dirtyFiles[activeFilePath] && (
              <button
                onClick={() => void saveFile(activeFilePath)}
                className="mr-1 flex items-center gap-1 rounded-md bg-[#FF542E]/15 px-2.5 py-1 text-[11px] font-semibold text-[#FF542E] hover:bg-[#FF542E]/25"
              >
                <Save className="h-3 w-3" />
                Kaydet
              </button>
            )}

            {activeFilePath && coreExtensions['alloy.formatter'] && (
              <button
                onClick={() => void handleFormatActive()}
                title="Kodu Biçimlendir (Format)"
                className="rounded p-1 text-[#F59E0B] hover:bg-white/10"
              >
                <Wand2 className="h-3.5 w-3.5" />
              </button>
            )}

            {isMarkdown && coreExtensions['alloy.markdown-preview'] && (
              <button
                onClick={() =>
                  setUiFlags({ showMarkdownPreview: !showMarkdownPreview })
                }
                title="Canlı Markdown Önizleme"
                className={`rounded p-1 hover:bg-white/10 ${
                  showMarkdownPreview ? 'text-[#10B981]' : 'opacity-75'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
              </button>
            )}

            {(isHtmlFile || isMarkdown) && coreExtensions['alloy.html-suite'] && (
              <button
                onClick={() => void handleConvertHtmlMd()}
                title={isHtmlFile ? 'HTML -> Markdown Çevir' : 'Markdown -> HTML Çevir'}
                className="flex items-center gap-1 rounded-md border border-[#10B981]/35 bg-[#10B981]/10 px-2 py-0.5 text-[10px] font-bold text-[#10B981] hover:bg-[#10B981]/20"
              >
                <FileCode2 className="h-3 w-3" />
                {isHtmlFile ? 'HTML→MD' : 'MD→HTML'}
              </button>
            )}

            {(isNotebookFile || isCsvFile) && activeFilePath && (
              <button
                onClick={() =>
                  setRawModePaths((prev) => ({
                    ...prev,
                    [activeFilePath]: !prev[activeFilePath],
                  }))
                }
                title="Görsel Editör / Ham Kaynak Değiştir"
                className="flex items-center gap-1 rounded-md border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-2 py-0.5 text-[10px] font-bold text-[#F59E0B] hover:bg-[#F59E0B]/20"
              >
                <Table2 className="h-3 w-3" />
                {useRawMode ? 'Görsel Mod' : 'Ham Kod'}
              </button>
            )}

            <button
              onClick={() => {
                setInlineSelection(editorBridge.getSelectedText());
                setInlineAiOpen((v) => !v);
              }}
              title="Inline AI Düzenle (Ctrl+K)"
              className="flex items-center gap-1 rounded-md border border-[#FF542E]/35 bg-[#FF542E]/10 px-2 py-1 text-[10px] font-bold text-[#FF542E] hover:bg-[#FF542E]/20"
            >
              <Sparkles className="h-3 w-3" />
              Ctrl+K
            </button>

            <button
              onClick={() => void handleHistoryNav('back')}
              disabled={!editorBridge.canGoBack()}
              title="Geri (Alt+Left)"
              className="rounded p-1 opacity-75 hover:bg-white/10 disabled:opacity-30"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => void handleHistoryNav('forward')}
              disabled={!editorBridge.canGoForward()}
              title="İleri (Alt+Right)"
              className="rounded p-1 opacity-75 hover:bg-white/10 disabled:opacity-30"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() =>
                setSplitFilePath(splitFilePath ? null : activeFilePath || null)
              }
              title="Sağa Böl (Split Editor)"
              className={`rounded p-1 hover:bg-white/10 ${
                splitFilePath ? 'text-[#F59E0B]' : 'opacity-75'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setUiFlags({ wordWrap: !wordWrap })}
              title="Word Wrap (Alt+Z)"
              className={`rounded p-1 hover:bg-white/10 ${
                wordWrap ? 'text-[#10B981]' : 'opacity-60'
              }`}
            >
              <WrapText className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Breadcrumbs Bar */}
      {activeFilePath && (
        <div
          className={`flex h-6 shrink-0 items-center justify-between gap-2 border-b px-3 text-[11px] ${crumbBg}`}
        >
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate font-medium">
              {workspacePath?.split(/[/\\]/).pop() || cloudProject?.name || 'Proje'}
            </span>
            {activeFilePath.split('/').map((seg, i, arr) => (
              <React.Fragment key={`${seg}-${i}`}>
                <ChevronRight className="h-3 w-3 shrink-0 opacity-50" />
                <span
                  className={
                    i === arr.length - 1 ? 'font-semibold text-[#FF542E]' : 'truncate'
                  }
                >
                  {seg}
                </span>
              </React.Fragment>
            ))}
            {currentSymbol && (
              <>
                <ChevronRight className="h-3 w-3 shrink-0 opacity-50" />
                <button
                  onClick={() => editorBridge.runAction('editor.action.quickOutline')}
                  className="truncate font-mono text-[10px] font-semibold text-[#F59E0B] hover:underline"
                >
                  {currentSymbol}()
                </button>
              </>
            )}
          </div>

          {blameInfo && (
            <span
              title={blameInfo.message}
              className="hidden shrink-0 items-center gap-1 text-[10px] opacity-75 md:flex"
            >
              <User className="h-2.5 w-2.5 text-[#10B981]" />
              {blameInfo.author} · {blameInfo.relativeTime}
            </span>
          )}
        </div>
      )}

      {/* Inline AI Floating Bar (Ctrl+K) */}
      {inlineAiOpen && activeFilePath && (
        <div className="absolute left-1/2 top-20 z-30 w-full max-w-lg -translate-x-1/2 px-4">
          <form
            onSubmit={handleInlineSubmit}
            className={`rounded-2xl border p-3 shadow-2xl ${
              isDark
                ? 'border-[#FF542E]/50 bg-[#1A1917] text-white'
                : 'border-[#FF542E]/50 bg-white text-[#141413]'
            }`}
          >
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5 font-bold text-[#FF542E]">
                <Sparkles className="h-3.5 w-3.5" />
                Alloy Inline AI · {selectedModel}
              </span>
              <button
                type="button"
                onClick={() => setInlineAiOpen(false)}
                className="rounded p-0.5 opacity-60 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {inlineSelection && (
              <div className="mb-2 truncate rounded-lg bg-black/20 px-2 py-1 font-mono text-[10px] opacity-80">
                Seçim: {inlineSelection.slice(0, 90)}
              </div>
            )}
            <div className="flex gap-2">
              <input
                autoFocus
                value={inlinePrompt}
                onChange={(e) => setInlinePrompt(e.target.value)}
                placeholder="Ne değiştirmemi istersin? (örn: hata kontrolü ekle)"
                className={`flex-1 rounded-xl border px-3 py-1.5 text-xs outline-none ${
                  isDark
                    ? 'border-[#2E2D2A] bg-[#111110] text-white focus:border-[#FF542E]'
                    : 'border-[#E6E4DD] bg-[#FAFAF7] text-[#141413] focus:border-[#FF542E]'
                }`}
              />
              <button
                type="submit"
                disabled={!inlinePrompt.trim() || aiStreaming}
                className="flex items-center gap-1 rounded-xl bg-[#FF542E] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40"
              >
                {aiStreaming && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Uygula
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Primary + Optional Split / Markdown Preview */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="min-w-0 flex-1">
          {activeFilePath && showRichPdf ? (
            <PdfViewerTab filePath={activeFilePath} />
          ) : activeFilePath && activeContent !== undefined && showRichNotebook ? (
            <NotebookEditor
              filePath={activeFilePath}
              rawJson={activeContent}
              onSwitchToRaw={() =>
                setRawModePaths((p) => ({ ...p, [activeFilePath]: true }))
              }
            />
          ) : activeFilePath && activeContent !== undefined && showRichCsv ? (
            <RainbowCsvEditor
              filePath={activeFilePath}
              content={activeContent}
              onSwitchToRaw={() =>
                setRawModePaths((p) => ({ ...p, [activeFilePath]: true }))
              }
            />
          ) : activeFilePath && activeContent !== undefined ? (
            <Editor
              height="100%"
              theme={monacoTheme}
              path={activeFilePath}
              language={activeLanguage}
              value={activeContent}
              onMount={handleMountPrimary}
              onChange={(val) => updateFileContentLocal(activeFilePath, val ?? '')}
              options={{
                fontSize: 13.5,
                lineHeight: 22,
                minimap: { enabled: showMinimap },
                smoothScrolling: true,
                cursorSmoothCaretAnimation: 'on',
                padding: { top: 10 },
                tabSize: 2,
                wordWrap: wordWrap ? 'on' : 'off',
                automaticLayout: true,
              }}
            />
          ) : (
            <WelcomeView />
          )}
        </div>

        {isMarkdown &&
          showMarkdownPreview &&
          coreExtensions['alloy.markdown-preview'] &&
          activeContent !== undefined && (
            <div
              className={`min-w-0 flex-1 overflow-y-auto border-l p-6 ${
                isDark
                  ? 'border-[#262522] bg-[#141311]'
                  : 'border-[#E6E4DD] bg-white'
              }`}
            >
              <div className="mb-3 flex items-center justify-between border-b border-inherit pb-2 text-[11px] font-bold uppercase tracking-wider text-[#10B981]">
                <span>Canlı Markdown Önizleme</span>
                <button
                  onClick={() => setUiFlags({ showMarkdownPreview: false })}
                  className="opacity-65 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <MarkdownRenderer
                content={activeContent}
                theme={isDark ? 'dark' : 'light'}
              />
            </div>
          )}

        {splitFilePath && splitContent !== undefined && (
          <div
            className={`flex min-w-0 flex-1 flex-col border-l ${
              isDark ? 'border-[#262522]' : 'border-[#E6E4DD]'
            }`}
          >
            <div
              className={`flex items-center justify-between border-b px-2.5 py-1 text-[11px] ${tabBarBg}`}
            >
              <select
                value={splitFilePath}
                onChange={(e) => {
                  const chosen = e.target.value;
                  void openFile(chosen).then(() => setSplitFilePath(chosen));
                }}
                className="max-w-[220px] truncate bg-transparent font-semibold outline-none"
              >
                {openTabs.map((t) => (
                  <option key={t} value={t} className="bg-[#161513] text-white">
                    {t}
                  </option>
                ))}
              </select>
              <button
                onClick={() => setSplitFilePath(null)}
                title="Bölünmüş Görünümü Kapat"
                className="rounded p-0.5 opacity-60 hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <Editor
                height="100%"
                theme={monacoTheme}
                path={`split::${splitFilePath}`}
                language={splitLanguage}
                value={splitContent}
                onChange={(val) => updateFileContentLocal(splitFilePath, val ?? '')}
                options={{
                  fontSize: 13,
                  lineHeight: 21,
                  minimap: { enabled: false },
                  tabSize: 2,
                  wordWrap: wordWrap ? 'on' : 'off',
                  automaticLayout: true,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Rich Workbench Status Bar */}
      <div
        className={`relative flex h-6 shrink-0 items-center justify-between border-t px-3 text-[11px] transition-colors ${statusBg}`}
      >
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 font-semibold text-[#FF542E]">
            <GitBranch className="h-3 w-3" />
            {gitStatus.isRepo ? gitStatus.branch || 'main' : 'no-git'}
          </span>

          <button
            onClick={() => setUiFlags({ showTerminal: true, bottomTab: 'problems' })}
            className="flex items-center gap-1.5 hover:underline"
            title="Live Diagnostics (Problems)"
          >
            <span className="flex items-center gap-0.5">
              <XCircle
                className={`h-3 w-3 ${
                  errorCount > 0 ? 'text-rose-400' : 'opacity-60'
                }`}
              />
              {errorCount}
            </span>
            <span className="flex items-center gap-0.5">
              <AlertTriangle
                className={`h-3 w-3 ${
                  warningCount > 0 ? 'text-[#F59E0B]' : 'opacity-60'
                }`}
              />
              {warningCount}
            </span>
          </button>

          <span className="hidden items-center gap-1 sm:flex">
            <ShieldCheck className="h-3 w-3 text-[#10B981]" />
            {checkpoints.length} Shadow
          </span>

          <button
            onClick={() => setUiFlags({ autoSave: !autoSave })}
            className="hidden hover:underline sm:inline"
          >
            Auto Save: {autoSave ? 'Açık' : 'Kapalı'}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span>
            Ln {cursorPos.line}, Col {cursorPos.column}
          </span>
          <span className="hidden sm:inline">Spaces: 2</span>
          <span className="hidden sm:inline">UTF-8</span>
          <span className="uppercase">{activeLanguage}</span>

          <button
            onClick={() => setUiFlags({ showGatewayModal: true })}
            className={`flex items-center gap-1 font-semibold ${
              hasAnyLiveKey ? 'text-[#10B981]' : 'text-[#F59E0B]'
            }`}
          >
            <KeyRound className="h-3 w-3" />
            {hasAnyLiveKey ? 'Canlı API' : 'Sandbox'}
          </button>

          {/* Theme Picker (Built-in + Loaded .vsix Extension Themes) */}
          <div className="relative">
            <button
              onClick={() => setThemeMenuOpen((v) => !v)}
              className="flex items-center gap-1 font-semibold hover:underline"
            >
              <Palette className="h-3 w-3 text-[#F59E0B]" />
              {extensionRuntime.themes.find((t) => t.id === monacoTheme)?.label ||
                (isDark ? 'Forge Dark' : 'Forge Light')}
            </button>

            {themeMenuOpen && (
              <div
                onMouseLeave={() => setThemeMenuOpen(false)}
                className={`absolute bottom-6 right-0 z-50 w-56 rounded-xl border p-1.5 shadow-2xl ${
                  isDark
                    ? 'border-[#2E2D2A] bg-[#161513] text-[#E7E5DF]'
                    : 'border-[#D9D7CE] bg-white text-[#141413]'
                }`}
              >
                <div className="px-2 py-1 text-[10px] font-bold uppercase opacity-60">
                  Yerleşik Temalar
                </div>
                {[
                  { id: 'alloy-forge-dark', label: 'Alloy Forge Dark' },
                  { id: 'alloy-forge-light', label: 'Alloy Forge Light' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setActiveMonacoTheme(t.id);
                      setThemeMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1 text-left text-[11px] ${
                      monacoTheme === t.id
                        ? 'bg-[#FF542E]/15 font-bold text-[#FF542E]'
                        : isDark
                          ? 'hover:bg-white/5'
                          : 'hover:bg-black/5'
                    }`}
                  >
                    <span>{t.label}</span>
                    {monacoTheme === t.id && <Check className="h-3 w-3" />}
                  </button>
                ))}

                {extensionRuntime.themes.length > 0 && (
                  <>
                    <div className="mt-1 border-t border-inherit px-2 pb-1 pt-1.5 text-[10px] font-bold uppercase text-[#10B981]">
                      Kurulu .vsix Temaları
                    </div>
                    {extensionRuntime.themes.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setActiveMonacoTheme(t.id);
                          setThemeMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1 text-left text-[11px] ${
                          monacoTheme === t.id
                            ? 'bg-[#FF542E]/15 font-bold text-[#FF542E]'
                            : isDark
                              ? 'hover:bg-white/5'
                              : 'hover:bg-black/5'
                        }`}
                      >
                        <span className="truncate">{t.label}</span>
                        {monacoTheme === t.id && <Check className="h-3 w-3 shrink-0" />}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
