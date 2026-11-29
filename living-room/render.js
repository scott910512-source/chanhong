// usage: node render.js preview | node render.js video <frames>
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const root = __dirname;
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(+(process.env.PORT||8765));

(async () => {
  const mode = process.argv[2] || 'preview';
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', m => console.log('[page]', m.text()));
  page.on('pageerror', e => console.log('[err]', e.message));
  await page.goto('http://localhost:'+(process.env.PORT||8765)+'/' + (process.env.PAGE || 'index.html'));
  await page.waitForFunction(() => window.ready, null, { timeout: 300000 });
  if (mode === 'preview') {
    fs.mkdirSync(path.join(root, 'preview'), { recursive: true });
    for (const t of (process.env.TS || '0,0.3,0.55,0.8').split(',').map(Number)) {
      await page.evaluate(t => window.renderAt(t), t);
      await page.screenshot({ path: path.join(root, 'preview', `p${t}.jpg`), quality: 90 });
      console.log('preview', t);
    }
  } else {
    const n = +process.argv[3] || 300;
    fs.mkdirSync(path.join(root, 'frames'), { recursive: true });
    const t0 = Date.now();
    for (let i = +(process.env.START||0); i < +(process.env.END||n); i++) {
      await page.evaluate(t => window.renderAt(t), i / (n - 1));
      await page.screenshot({ path: path.join(root, 'frames', `f${String(i).padStart(4, '0')}.jpg`), quality: 92 });
      if (i % 30 === 0) console.log(`frame ${i}/${n} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
  }
  await browser.close(); server.close();
})();
