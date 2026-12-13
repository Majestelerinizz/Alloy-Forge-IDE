import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker';
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';

let initialized = false;

const FORGE_DARK_THEME: monaco.editor.IStandaloneThemeData = {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '78756E', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'FF7857' },
    { token: 'string', foreground: '34D399' },
    { token: 'number', foreground: 'F59E0B' },
    { token: 'type', foreground: 'FBBF24' },
    { token: 'identifier.function', foreground: 'F5F4F0' },
  ],
  colors: {
    'editor.background': '#111110',
    'editor.foreground': '#E7E5DF',
    'editorLineNumber.foreground': '#57544F',
    'editorLineNumber.activeForeground': '#FF542E',
    'editor.selectionBackground': '#33241E',
    'editor.lineHighlightBackground': '#1A1917',
    'editorCursor.foreground': '#FF542E',
    'editorWidget.background': '#161513',
    'editorWidget.border': '#2A2926',
    'editorSuggestWidget.background': '#161513',
    'editorSuggestWidget.border': '#2A2926',
    'editorSuggestWidget.selectedBackground': '#2B211C',
  },
};

const FORGE_LIGHT_THEME: monaco.editor.IStandaloneThemeData = {
  base: 'vs',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '8C8A82', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'DC3A16' },
    { token: 'string', foreground: '059669' },
    { token: 'number', foreground: 'D97706' },
    { token: 'type', foreground: 'B45309' },
    { token: 'identifier.function', foreground: '141413' },
  ],
  colors: {
    'editor.background': '#FAFAF7',
    'editor.foreground': '#141413',
    'editorLineNumber.foreground': '#A8A49B',
    'editorLineNumber.activeForeground': '#FF542E',
    'editor.selectionBackground': '#FDE6D8',
    'editor.lineHighlightBackground': '#F2F0EA',
    'editorCursor.foreground': '#FF542E',
    'editorWidget.background': '#FFFFFF',
    'editorWidget.border': '#E6E4DD',
  },
};

export function initMonacoEnvironment(): void {
  if (initialized) return;
  initialized = true;

  (self as unknown as { MonacoEnvironment: unknown }).MonacoEnvironment = {
    getWorker(_: unknown, label: string) {
      if (label === 'json') return new jsonWorker();
      if (label === 'css' || label === 'scss' || label === 'less') {
        return new cssWorker();
      }
      if (label === 'html' || label === 'handlebars' || label === 'razor') {
        return new htmlWorker();
      }
      if (label === 'typescript' || label === 'javascript') {
        return new tsWorker();
      }
      return new editorWorker();
    },
  };

  monaco.editor.defineTheme('alloy-forge-dark', FORGE_DARK_THEME);
  monaco.editor.defineTheme('alloy-dark', FORGE_DARK_THEME);
  monaco.editor.defineTheme('alloy-forge-light', FORGE_LIGHT_THEME);

  loader.config({ monaco });
}
