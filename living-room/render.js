// usage: node render.js stills "0,5.5,9.5,15" [outDir] [--gpu]   |   node render.js video [startFrame] [endFrame] [--gpu]
// --gpu (or env GPU=1): render with this computer's graphics card instead of software GL.
// env: W, H (default 1920x1080), QS (extra query string), PORT, OUT (frames folder)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const GPU = process.env.GPU || process.argv.includes('--gpu'); process.argv = process.argv.filter(a => a !== '--gpu');
const root = __dirname, PORT = +(process.env.PORT || 8765), W = +(process.env.W || 1920), H = +(process.env.H || 1080), FPS = 30, TOTAL = 450;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(PORT);
(async () => {
  const mode = process.argv[2] || 'stills';
  const args = GPU ? ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=default'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ args, headless: !process.env.HEADED });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('console', m => { const t = m.text(); if (!/GL Driver Message|GPU stall/.test(t)) console.log('[page]', t.slice(0, 600)); });
  page.on('pageerror', e => console.log('[err]', e.message));
  const t00 = Date.now();
  await page.goto(`http://localhost:${PORT}/${process.env.PAGE || 'index.html'}?w=${W}&h=${H}&${process.env.QS || ''}`);
  await page.waitForFunction(() => window.ready, null, { timeout: 600000 });
  console.log('loaded', ((Date.now() - t00) / 1000).toFixed(1) + 's');
  if (mode === 'stills') {
    const out = path.join(root, process.argv[4] || 'stills'); fs.mkdirSync(out, { recursive: true });
    for (const t of (process.argv[3] || '0,5.5,7.5,9.5,12,15').split(',').map(Number)) {
      const t0 = Date.now(); await page.evaluate(t => window.renderAt(t), t);
      await page.screenshot({ path: path.join(out, `s${t}.jpg`), quality: 93 }); console.log('still', t, ((Date.now() - t0) / 1000).toFixed(1) + 's');
    }
  } else {
    const a = +(process.argv[3] || 0), b = +(process.argv[4] || TOTAL), out = path.join(root, process.env.OUT || 'frames'); fs.mkdirSync(out, { recursive: true });
    const t0 = Date.now();
    for (let i = a; i < b; i++) {
      await page.evaluate(t => window.renderAt(t), i / FPS);
      await page.screenshot({ path: path.join(out, `f${String(i).padStart(4, '0')}.jpg`), quality: 95 });
      if ((i - a) % 10 === 0) console.log(`frame ${i} (${a}-${b}) ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }
  await browser.close(); server.close();
})();
