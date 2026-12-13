import React, { useState } from 'react';
import { Check, Copy, FileCode2, Terminal } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  theme?: 'light' | 'dark';
  compact?: boolean;
}

function renderInline(
  text: string,
  theme: 'light' | 'dark',
  keyPrefix: string
): React.ReactNode[] {
  const isLight = theme === 'light';
  // Match **bold**, *italic*, `code`, and [label](url)
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong
          key={key}
          className={`font-semibold ${isLight ? 'text-[#141413]' : 'text-[#F5F4F0]'}`}
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (
      part.startsWith('*') &&
      part.endsWith('*') &&
      !part.startsWith('**') &&
      part.length > 2
    ) {
      return (
        <em
          key={key}
          className={`italic ${isLight ? 'text-[#2B2927]' : 'text-[#E7E5DF]'}`}
        >
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className={`rounded px-1.5 py-0.5 font-mono text-[0.86em] ${
            isLight
              ? 'border border-[#E6E4DF] bg-[#F2F1EC] text-[#C2410C]'
              : 'border border-[#2A2825] bg-[#1C1B19] text-[#F59E0B]'
          }`}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const splitIdx = part.indexOf('](');
      const label = part.slice(1, splitIdx);
      const href = part.slice(splitIdx + 2, -1);
      const safeHref =
        href.startsWith('http://') || href.startsWith('https://') || href.startsWith('/')
          ? href
          : '#';
      return (
        <a
          key={key}
          href={safeHref}
          target={safeHref.startsWith('http') ? '_blank' : undefined}
          rel={safeHref.startsWith('http') ? 'noreferrer' : undefined}
          className={`underline decoration-1 underline-offset-2 transition ${
            isLight
              ? 'text-[#FF542E] hover:text-[#DC2626]'
              : 'text-[#FF7857] hover:text-[#F59E0B]'
          }`}
        >
          {label}
        </a>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function CodeBlock({
  lang,
  code,
  theme,
}: {
  lang: string;
  code: string;
  theme: 'light' | 'dark';
}) {
  const [copied, setCopied] = useState(false);
  const isLight = theme === 'light';

  if (lang.startsWith('alloy-file:')) {
    const filePath = lang.slice('alloy-file:'.length).trim();
    return (
      <div
        className={`my-2 flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
          isLight
            ? 'border-[#F59E0B]/35 bg-[#FFFBEB] text-[#92400E]'
            : 'border-[#F59E0B]/25 bg-[#F59E0B]/10 text-[#FCD34D]'
        }`}
      >
        <span className="flex items-center gap-2 font-mono">
          <FileCode2 className="h-3.5 w-3.5 shrink-0" />
          Önerilen Dosya Değişikliği: <strong className="font-semibold">{filePath}</strong>
        </span>
        <span className="text-[10px] opacity-80">Diff kartında hazır</span>
      </div>
    );
  }

  if (lang === 'alloy-cmd') {
    return (
      <div
        className={`my-2 flex items-center gap-2 rounded-xl border px-3 py-2 font-mono text-xs ${
          isLight
            ? 'border-[#E6E4DF] bg-[#F7F6F2] text-[#141413]'
            : 'border-[#2A2825] bg-[#161513] text-[#F5F4F0]'
        }`}
      >
        <Terminal className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
        <span className="truncate">$ {code.trim()}</span>
      </div>
    );
  }

  const handleCopy = () => {
    void navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={`my-2.5 overflow-hidden rounded-xl border ${
        isLight
          ? 'border-[#E6E4DF] bg-[#171614] text-[#F5F4F0]'
          : 'border-[#2A2825] bg-[#0D0C0B] text-[#F5F4F0]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-[#A8A49B]">
        <span className="font-mono uppercase tracking-wider">{lang || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-[#D1CEC6] transition hover:bg-white/10 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#10B981]" />
              Kopyalandı
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Kopyala
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-[12px] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  theme = 'dark',
  compact = false,
}) => {
  const isLight = theme === 'light';
  const normalized = (content || '').replace(/\r\n/g, '\n');

  // Split by fenced code blocks ```...```
  const segments: Array<{ type: 'text' | 'code'; lang?: string; body: string }> = [];
  const fenceRegex = /```([^\n]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        body: normalized.slice(lastIndex, match.index),
      });
    }
    segments.push({
      type: 'code',
      lang: match[1].trim(),
      body: match[2].replace(/\n$/, ''),
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < normalized.length) {
    segments.push({
      type: 'text',
      body: normalized.slice(lastIndex),
    });
  }

  const baseTextCls = isLight ? 'text-[#2B2927]' : 'text-[#E7E5DF]';
  const mutedTextCls = isLight ? 'text-[#57544F]' : 'text-[#A8A49B]';

  return (
    <div className={`space-y-2 ${compact ? 'text-[13px]' : 'text-[14px]'} leading-relaxed ${baseTextCls}`}>
      {segments.map((seg, sIdx) => {
        if (seg.type === 'code') {
          return (
            <CodeBlock
              key={`seg-${sIdx}`}
              lang={seg.lang || ''}
              code={seg.body}
              theme={theme}
            />
          );
        }

        const lines = seg.body.split('\n');
        const nodes: React.ReactNode[] = [];
        let listItems: Array<{ ordered: boolean; text: string }> = [];

        const flushList = (keySuffix: string) => {
          if (listItems.length === 0) return;
          const isOrdered = listItems[0].ordered;
          const Tag = isOrdered ? 'ol' : 'ul';
          nodes.push(
            <Tag
              key={`list-${sIdx}-${keySuffix}`}
              className={`my-1.5 space-y-1 pl-5 ${isOrdered ? 'list-decimal' : 'list-disc'}`}
            >
              {listItems.map((item, iIdx) => (
                <li key={`li-${iIdx}`} className="leading-relaxed">
                  {renderInline(item.text, theme, `li-${sIdx}-${keySuffix}-${iIdx}`)}
                </li>
              ))}
            </Tag>
          );
          listItems = [];
        };

        lines.forEach((rawLine, lIdx) => {
          const line = rawLine.trimEnd();
          const trimmed = line.trim();

          if (!trimmed) {
            flushList(`empty-${lIdx}`);
            return;
          }

          if (trimmed.startsWith('### ')) {
            flushList(`h3-${lIdx}`);
            nodes.push(
              <h4
                key={`h3-${sIdx}-${lIdx}`}
                className={`mt-2 text-[13.5px] font-bold tracking-tight ${
                  isLight ? 'text-[#141413]' : 'text-[#F5F4F0]'
                }`}
              >
                {renderInline(trimmed.slice(4), theme, `h3-${sIdx}-${lIdx}`)}
              </h4>
            );
            return;
          }

          if (trimmed.startsWith('## ')) {
            flushList(`h2-${lIdx}`);
            nodes.push(
              <h3
                key={`h2-${sIdx}-${lIdx}`}
                className={`mt-2.5 text-[15px] font-bold tracking-tight ${
                  isLight ? 'text-[#141413]' : 'text-[#F5F4F0]'
                }`}
              >
                {renderInline(trimmed.slice(3), theme, `h2-${sIdx}-${lIdx}`)}
              </h3>
            );
            return;
          }

          if (trimmed.startsWith('> ')) {
            flushList(`bq-${lIdx}`);
            nodes.push(
              <blockquote
                key={`bq-${sIdx}-${lIdx}`}
                className={`my-1.5 rounded-r-xl border-l-2 px-3 py-1.5 text-[13px] ${
                  isLight
                    ? 'border-[#FF542E] bg-[#F7F6F2] text-[#4B4944]'
                    : 'border-[#FF542E] bg-[#1C1B19] text-[#B8B4AC]'
                }`}
              >
                {renderInline(trimmed.slice(2), theme, `bq-${sIdx}-${lIdx}`)}
              </blockquote>
            );
            return;
          }

          const orderedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
          if (orderedMatch) {
            if (listItems.length > 0 && !listItems[0].ordered) {
              flushList(`switch-${lIdx}`);
            }
            listItems.push({ ordered: true, text: orderedMatch[2] });
            return;
          }

          if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            if (listItems.length > 0 && listItems[0].ordered) {
              flushList(`switch-${lIdx}`);
            }
            listItems.push({ ordered: false, text: trimmed.slice(2) });
            return;
          }

          flushList(`p-${lIdx}`);
          nodes.push(
            <p
              key={`p-${sIdx}-${lIdx}`}
              className={trimmed.startsWith('(') && trimmed.endsWith(')') ? mutedTextCls : ''}
            >
              {renderInline(trimmed, theme, `p-${sIdx}-${lIdx}`)}
            </p>
          );
        });

        flushList('end');
        return <React.Fragment key={`seg-${sIdx}`}>{nodes}</React.Fragment>;
      })}
    </div>
  );
};
