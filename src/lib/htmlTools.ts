import type { EditorProblem } from '../../shared/types';

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

export function htmlToMarkdown(html: string): string {
  let md = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  // Preformatted code blocks
  md = md.replace(
    /<pre[^>]*>\s*<code(?:\s+class=["'][^"']*language-([a-z0-9_-]+)[^"']*["'])?[^>]*>([\s\S]*?)<\/code>\s*<\/pre>/gi,
    (_m, lang: string, code: string) =>
      `\n\`\`\`${lang || ''}\n${decodeBasicEntities(code.trim())}\n\`\`\`\n`
  );
  md = md.replace(
    /<pre[^>]*>([\s\S]*?)<\/pre>/gi,
    (_m, code: string) => `\n\`\`\`\n${decodeBasicEntities(code.trim())}\n\`\`\`\n`
  );

  // Headings h1-h6
  for (let level = 1; level <= 6; level++) {
    const re = new RegExp(`<h${level}[^>]*>([\\s\\S]*?)<\\/h${level}>`, 'gi');
    md = md.replace(
      re,
      (_m, inner: string) => `\n${'#'.repeat(level)} ${inner.replace(/<[^>]+>/g, '').trim()}\n`
    );
  }

  // Inline formatting
  md = md
    .replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
    .replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(
      /<a[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi,
      (_m, href: string, text: string) => `[${text.replace(/<[^>]+>/g, '').trim()}](${href})`
    )
    .replace(
      /<img[^>]*src=["']([^"']*)["'][^>]*alt=["']([^"']*)["'][^>]*\/?>/gi,
      '![$2]($1)'
    )
    .replace(
      /<img[^>]*alt=["']([^"']*)["'][^>]*src=["']([^"']*)["'][^>]*\/?>/gi,
      '![$1]($2)'
    )
    .replace(/<img[^>]*src=["']([^"']*)["'][^>]*\/?>/gi, '![]($1)')
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, q: string) => {
      const clean = q.replace(/<[^>]+>/g, '').trim();
      return `\n> ${clean.replace(/\n/g, '\n> ')}\n`;
    })
    .replace(/<hr\s*\/?>/gi, '\n---\n')
    .replace(/<br\s*\/?>/gi, '  \n')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, item: string) => `\n- ${item.replace(/<[^>]+>/g, '').trim()}`)
    .replace(/<\/(?:ul|ol|p|div|section|article)>/gi, '\n')
    .replace(/<(?:ul|ol|p|div|section|article|header|footer|main|nav)[^>]*>/gi, '\n');

  md = md.replace(/<[^>]+>/g, '');
  md = decodeBasicEntities(md);
  return md.replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export function markdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inCode = false;
  let codeLang = '';
  let codeBuf: string[] = [];
  let inList = false;

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const inline = (s: string) =>
    esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (inCode) {
        out.push(
          `<pre><code${codeLang ? ` class="language-${esc(codeLang)}"` : ''}>${esc(
            codeBuf.join('\n')
          )}</code></pre>`
        );
        inCode = false;
        codeLang = '';
        codeBuf = [];
      } else {
        if (inList) {
          out.push('</ul>');
          inList = false;
        }
        inCode = true;
        codeLang = line.trim().slice(3).trim();
      }
      continue;
    }

    if (inCode) {
      codeBuf.push(line);
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      if (inList) {
        out.push('</ul>');
        inList = false;
      }
      const lvl = heading[1].length;
      out.push(`<h${lvl}>${inline(heading[2])}</h${lvl}>`);
      continue;
    }

    const li = line.match(/^\s*[-*+]\s+(.*)$/);
    if (li) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`  <li>${inline(li[1])}</li>`);
      continue;
    }

    if (inList) {
      out.push('</ul>');
      inList = false;
    }

    if (/^\s*---+\s*$/.test(line)) {
      out.push('<hr />');
    } else if (line.trim().startsWith('> ')) {
      out.push(`<blockquote>${inline(line.trim().slice(2))}</blockquote>`);
    } else if (line.trim() === '') {
      out.push('');
    } else {
      out.push(`<p>${inline(line)}</p>`);
    }
  }

  if (inList) out.push('</ul>');

  return [
    '<!DOCTYPE html>',
    '<html lang="tr">',
    '<head>',
    '  <meta charset="UTF-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '  <title>Alloy Export</title>',
    '</head>',
    '<body>',
    ...out.filter((x) => x !== '').map((x) => `  ${x}`),
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const DEPRECATED_TAGS = new Set(['font', 'center', 'marquee', 'blink']);

export function validateHtmlDocument(
  html: string,
  resource = 'document.html'
): EditorProblem[] {
  const problems: EditorProblem[] = [];
  const lines = html.split(/\r?\n/);
  const stack: Array<{ tag: string; line: number; col: number }> = [];
  const idMap = new Map<string, number>();

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const lineText = lines[lineIdx];
    const lineNo = lineIdx + 1;

    // Duplicate id check
    const idRe = /\bid\s*=\s*["']([^"']+)["']/gi;
    let idMatch: RegExpExecArray | null;
    while ((idMatch = idRe.exec(lineText)) !== null) {
      const idVal = idMatch[1];
      if (idMap.has(idVal)) {
        problems.push({
          resource,
          line: lineNo,
          column: idMatch.index + 1,
          severity: 'error',
          message: `Yinelenen HTML id="${idVal}" (ilk tanım satır ${idMap.get(idVal)}).`,
        });
      } else {
        idMap.set(idVal, lineNo);
      }
    }

    // Tag balance, missing alt, lang, deprecated tags
    const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>/g;
    let m: RegExpExecArray | null;
    while ((m = tagRe.exec(lineText)) !== null) {
      const full = m[0];
      const tag = m[1].toLowerCase();
      const attrs = m[2] || '';
      const col = m.index + 1;
      const isClosing = full.startsWith('</');
      const isSelfClosing = full.endsWith('/>') || VOID_TAGS.has(tag);

      if (DEPRECATED_TAGS.has(tag) && !isClosing) {
        problems.push({
          resource,
          line: lineNo,
          column: col,
          severity: 'warning',
          message: `<${tag}> artık geçersiz (deprecated) bir HTML etiketidir.`,
        });
      }

      if (!isClosing && tag === 'img' && !/\balt\s*=/.test(attrs)) {
        problems.push({
          resource,
          line: lineNo,
          column: col,
          severity: 'warning',
          message: '<img> etiketinde erişilebilirlik için "alt" niteliği eksik.',
        });
      }

      if (!isClosing && tag === 'html' && !/\blang\s*=/.test(attrs)) {
        problems.push({
          resource,
          line: lineNo,
          column: col,
          severity: 'warning',
          message: '<html> etiketinde "lang" niteliği belirtilmesi önerilir.',
        });
      }

      if (isClosing) {
        if (VOID_TAGS.has(tag)) continue;
        const last = stack[stack.length - 1];
        if (!last) {
          problems.push({
            resource,
            line: lineNo,
            column: col,
            severity: 'error',
            message: `Açılışı olmayan kapanış etiketi: </${tag}>.`,
          });
        } else if (last.tag !== tag) {
          const foundIdx = [...stack].reverse().findIndex((s) => s.tag === tag);
          if (foundIdx >= 0) {
            const actualIdx = stack.length - 1 - foundIdx;
            const unclosed = stack.splice(actualIdx + 1);
            for (const u of unclosed) {
              problems.push({
                resource,
                line: u.line,
                column: u.col,
                severity: 'error',
                message: `<${u.tag}> etiketi kapatılmamış.`,
              });
            }
            stack.pop();
          } else {
            problems.push({
              resource,
              line: lineNo,
              column: col,
              severity: 'error',
              message: `Eşleşmeyen kapanış etiketi </${tag}> (beklenen </${last.tag}>).`,
            });
          }
        } else {
          stack.pop();
        }
      } else if (!isSelfClosing) {
        stack.push({ tag, line: lineNo, col });
      }
    }
  }

  for (const unclosed of stack) {
    problems.push({
      resource,
      line: unclosed.line,
      column: unclosed.col,
      severity: 'error',
      message: `<${unclosed.tag}> etiketi dosya sonuna kadar kapatılmamış.`,
    });
  }

  return problems.slice(0, 60);
}

export function formatHtmlOrBlade(source: string): string {
  const tokenized = source
    .replace(/\r\n/g, '\n')
    .replace(/>\s+</g, '>\n<')
    .split('\n');

  let indent = 0;
  const lines: string[] = [];

  for (const rawLine of tokenized) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const isBladeEnd = /^@(?:endif|endforeach|endfor|endwhile|endsection|endpush|endcomponent|else|elseif)\b/i.test(
      trimmed
    );
    const isClosingTag = /^<\/[a-zA-Z0-9-]+/.test(trimmed);

    if (isClosingTag || isBladeEnd) {
      indent = Math.max(0, indent - 1);
    }

    lines.push(`${'  '.repeat(indent)}${trimmed}`);

    const openTagMatch = trimmed.match(/^<([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>$/);
    const inlineClosed = /<\/[a-zA-Z0-9-]+>\s*$/.test(trimmed) || /\/>\s*$/.test(trimmed);
    const isBladeStart = /^@(?:if|foreach|for|while|section|push|component|else|elseif)\b/i.test(
      trimmed
    );

    if (
      (openTagMatch &&
        !VOID_TAGS.has(openTagMatch[1].toLowerCase()) &&
        !inlineClosed) ||
      isBladeStart
    ) {
      indent += 1;
    }
  }

  return lines.join('\n') + '\n';
}
