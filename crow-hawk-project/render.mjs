// Compatible with whydot-render-test GitHub Actions workflow!
// usage: node render.mjs <outdir> <frames: "0-2992" or "1,2,3" or "preview"> [step] [quality]
import http from 'http';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
}
const { chromium } = playwright;

const [,, outdir, spec, step = '1', qual = '0.94'] = process.argv;
if (!outdir || !spec) {
  console.error('Usage: node render.mjs <outdir> <frames|preview> [step] [quality]');
  process.exit(1);
}
fs.mkdirSync(outdir, { recursive: true });

const root = process.env.WEB || path.resolve('web');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, s) => {
  const rel = decodeURIComponent(q.url.split('?')[0]);
  const p = path.join(root, rel === '/' ? 'index.html' : rel);
  if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': mime[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(s);
}).listen(0);
await new Promise(r => srv.on('listening', r));

const launchOpts = {
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
};
if (fs.existsSync('/usr/bin/google-chrome') && !process.env.GITHUB_ACTIONS) {
  launchOpts.executablePath = '/usr/bin/google-chrome';
}

const b = await chromium.launch(launchOpts);
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('console', m => console.log('PAGE', m.text()));
pg.on('pageerror', e => console.log('ERR', e.message));

await pg.goto(`http://localhost:${srv.address().port}/index.html`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 120000 });
if (await pg.evaluate(() => window.err)) { console.error('Page error'); process.exit(1); }

let frames = [];
if (spec === 'preview') {
  frames = await pg.evaluate(() => window.SHOTS.map(s => Math.round(((s.start + s.end) / 2) * 30)));
} else {
  for (const part of spec.split(',')) {
    if (part.includes('-')) {
      const [a, e] = part.split('-').map(Number);
      for (let f = a; f <= e; f += +step) frames.push(f);
    } else {
      frames.push(+part);
    }
  }
}

const t0 = Date.now();
for (let i = 0; i < frames.length; i++) {
  const f = frames[i];
  const fname = spec === 'preview' ? `shot_${String(i + 1).padStart(2, '0')}.jpg` : `f${String(f).padStart(4, '0')}.jpg`;
  const outp = path.join(outdir, fname);
  if (process.env.RESUME && fs.existsSync(outp)) continue;
  const d = await pg.evaluate(([f, q]) => {
    window.renderFrame(f);
    return document.getElementById('c').toDataURL('image/jpeg', q);
  }, [f, +qual]);
  fs.writeFileSync(outp, Buffer.from(d.split(',')[1], 'base64'));
}
console.log(`done ${frames.length} frames, ${((Date.now() - t0) / Math.max(1, frames.length) / 1000).toFixed(2)} s/frame`);
await b.close();
srv.close();
