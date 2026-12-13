import type { ProjectFile } from '../../shared/types';

const CONSOLE_BRIDGE_SCRIPT = `<script>
(function() {
  function send(level, args) {
    try {
      var text = Array.prototype.slice.call(args).map(function(a) {
        if (typeof a === 'object') {
          try { return JSON.stringify(a); } catch(e) { return String(a); }
        }
        return String(a);
      }).join(' ');
      window.parent.postMessage({ type: 'alloy-console', level: level, message: text }, '*');
    } catch(e) {}
  }
  ['log', 'warn', 'error', 'info'].forEach(function(lvl) {
    var orig = console[lvl];
    console[lvl] = function() {
      send(lvl, arguments);
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function(e) {
    send('error', [e.message + (e.lineno ? ' (Satir ' + e.lineno + ')' : '')]);
  });
})();
</script>`;

export function buildPreviewHtml(files: ProjectFile[]): string {
  const htmlFile = files.find((f) => f.path.toLowerCase() === 'index.html');
  const cssFiles = files.filter((f) => f.path.toLowerCase().endsWith('.css'));
  const jsFiles = files.filter(
    (f) =>
      f.path.toLowerCase().endsWith('.js') &&
      !f.path.toLowerCase().endsWith('.config.js')
  );
  const jsxFiles = files.filter(
    (f) =>
      f.path.toLowerCase().endsWith('.jsx') ||
      f.path.toLowerCase().endsWith('.tsx')
  );

  if (!htmlFile && jsxFiles.length === 0) {
    return `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8" />${CONSOLE_BRIDGE_SCRIPT}</head>
<body style="background:#090b10;color:#94a3b8;font-family:Inter,sans-serif;padding:32px;">
  <h3 style="color:#e2e8f0;margin-bottom:8px;">Canlı Önizleme Hazır</h3>
  <p style="font-size:14px;">Bu projede <code>index.html</code> dosyası yok. Web uygulaması önizlemesi için <code>index.html</code> ekleyin veya sağdaki AI'dan bir arayüz oluşturmasını isteyin.</p>
</body>
</html>`;
  }

  let html =
    htmlFile?.content ||
    `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8" /></head><body><div id="root"></div></body></html>`;

  // Strip local link/script refs that we will inline directly
  html = html.replace(/<link[^>]+href=["'][^"']+\.css["'][^>]*>/gi, '');
  html = html.replace(/<script[^>]+src=["'][^"']+\.(js|jsx|tsx)["'][^>]*><\/script>/gi, '');

  const combinedCss = cssFiles.map((f) => `/* ${f.path} */\n${f.content}`).join('\n\n');
  const styleTag = combinedCss ? `<style>\n${combinedCss}\n</style>` : '';

  const reactRuntimeTags =
    jsxFiles.length > 0
      ? `<script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
<script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>`
      : '';

  const inlineJsTags = jsFiles
    .map((f) => `<script>\n${f.content}\n</script>`)
    .join('\n');

  const inlineJsxTags = jsxFiles
    .map((f) => `<script type="text/babel">\n${f.content}\n</script>`)
    .join('\n');

  if (html.includes('</head>')) {
    html = html.replace(
      '</head>',
      `${CONSOLE_BRIDGE_SCRIPT}\n${styleTag}\n${reactRuntimeTags}\n</head>`
    );
  } else {
    html = `${CONSOLE_BRIDGE_SCRIPT}\n${styleTag}\n${reactRuntimeTags}\n${html}`;
  }

  if (html.includes('</body>')) {
    html = html.replace('</body>', `${inlineJsTags}\n${inlineJsxTags}\n</body>`);
  } else {
    html = `${html}\n${inlineJsTags}\n${inlineJsxTags}`;
  }

  return html;
}
