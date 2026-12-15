import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4321);

function renderHtml() {
  const cards = (mode) => `
    <div class="readme ${mode}">
      <div class="badge">${mode.toUpperCase()} MODE · GitHub README width (896px)</div>
      <div class="row"><img src="/cards/header-${mode}.svg" style="width:100%" alt="Header" /></div>
      <div class="row"><img src="/cards/about-${mode}.svg" style="width:100%" alt="About" /></div>
      <div class="row"><img src="/cards/stack-${mode}.svg" style="width:100%" alt="Stack" /></div>
      <div class="row pair">
        <img src="/cards/stats-${mode}.svg" style="width:49%" alt="Stats" />
        <img src="/cards/languages-${mode}.svg" style="width:49%" alt="Languages" />
      </div>
      <div class="row"><img src="/cards/streak-${mode}.svg" style="width:100%" alt="Streak" /></div>
      <div class="row"><img src="/cards/projects-header-${mode}.svg" style="width:100%" alt="Projects" /></div>
      <div class="row pair">
        <img src="/cards/project-1-${mode}.svg" style="width:49%" alt="Project 1" />
        <img src="/cards/project-2-${mode}.svg" style="width:49%" alt="Project 2" />
      </div>
      <div class="row pair">
        <img src="/cards/project-3-${mode}.svg" style="width:49%" alt="Project 3" />
        <img src="/cards/project-4-${mode}.svg" style="width:49%" alt="Project 4" />
      </div>
      <div class="row links">
        <img src="/cards/link-1-${mode}.svg" style="width:23%" alt="Link 1" />
        <img src="/cards/link-2-${mode}.svg" style="width:23%" alt="Link 2" />
        <img src="/cards/link-3-${mode}.svg" style="width:23%" alt="Link 3" />
        <img src="/cards/link-4-${mode}.svg" style="width:23%" alt="Link 4" />
      </div>
      <div class="row"><img src="/cards/footer-${mode}.svg" style="width:100%" alt="Footer" /></div>
    </div>
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GitHub Profile Cards Preview</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #1e1e22; color: #eee; }
    .toolbar { position: sticky; top: 0; z-index: 10; display: flex; gap: 10px; align-items: center; padding: 12px 24px; background: #141417; border-bottom: 1px solid #30363d; }
    .toolbar button { padding: 7px 14px; border-radius: 6px; border: 1px solid #444; background: #222; color: #fff; cursor: pointer; font-weight: 600; }
    .toolbar button.active { background: #E1141A; border-color: #E1141A; }
    .wrap { display: flex; flex-direction: column; align-items: center; gap: 36px; padding: 28px 16px 64px; }
    .readme { width: 100%; max-width: 896px; padding: 32px; border-radius: 12px; box-sizing: border-box; }
    .readme.light { background: #ffffff; border: 1px solid #d0d7de; color: #1f2328; }
    .readme.dark { background: #0d1117; border: 1px solid #30363d; color: #e6edf3; }
    .badge { font-size: 12px; font-weight: 700; letter-spacing: 0.05em; opacity: 0.7; margin-bottom: 14px; }
    .row { margin-bottom: 10px; text-align: center; }
    .row.pair { display: flex; justify-content: space-between; align-items: center; }
    .row.links { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; margin-bottom: 14px; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="toolbar">
    <strong>Profile Cards Preview</strong>
    <button id="btn-both" class="active" onclick="setMode('both')">Light &amp; Dark</button>
    <button id="btn-light" onclick="setMode('light')">Light Only</button>
    <button id="btn-dark" onclick="setMode('dark')">Dark Only</button>
  </div>
  <div class="wrap">
    <div id="view-light">${cards('light')}</div>
    <div id="view-dark">${cards('dark')}</div>
  </div>
  <script>
    function setMode(m) {
      document.getElementById('view-light').classList.toggle('hidden', m === 'dark');
      document.getElementById('view-dark').classList.toggle('hidden', m === 'light');
      document.querySelectorAll('.toolbar button').forEach(b => b.classList.remove('active'));
      document.getElementById('btn-' + m).classList.add('active');
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/' || urlPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(renderHtml());
    return;
  }
  if (urlPath.startsWith('/cards/') && urlPath.endsWith('.svg')) {
    const fileName = path.basename(urlPath);
    try {
      const svg = await readFile(path.join(__dirname, 'cards', fileName));
      res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
      res.end(svg);
      return;
    } catch {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview server running at http://localhost:${PORT}`);
});
