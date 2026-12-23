// usage: node render.mjs <outdir> <frames: "a-b" or "1,2,3"> [step] [quality]
// env:
//   GPU=1   launch Chromium on the real GPU (ANGLE/D3D11 on Windows) instead of SwiftShader;
//           the WebGL renderer string is probed and logged, and if it still reports a
//           software rasteriser the browser is relaunched with the stock SwiftShader flags.
//   SS=2    supersample: viewport 2160x3840 and ss=2 is added to the page query so the
//           engine builds its pipeline at 2x; finish.sh downscales frames to 1080x1920.
//   Q="tex=2&aniso=16&env=1&mirror=1&ao=1&preset=golden"   polish config for the page
//           (see engine/polish.js). With no env set, behaviour is exactly the stock kit.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const [,, outdir, spec, step = '1', qual = '0.96'] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
let frames = [];
for (const part of spec.split(',')) { if (part.includes('-')) { const [a, b] = part.split('-').map(Number); for (let f = a; f <= b; f += +step) frames.push(f); } else frames.push(+part); }
const root = process.env.WEB || path.resolve('web');
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); fs.createReadStream(p).pipe(s); }).listen(0);
await new Promise(r => srv.on('listening', r));

const SS = Math.max(1, +(process.env.SS || 1));
let Q = process.env.Q || '';
if (SS > 1 && !/[?&]ss=/.test(Q)) Q += (Q && !Q.endsWith('?') && !Q.endsWith('&') ? '&' : '') + 'ss=' + SS;
if (Q && !Q.startsWith('?')) Q = '?' + Q;

const SW_ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
// ANGLE=vulkan engages the discrete RX 6550M on the Victus; default d3d11 lands
// on the integrated 760M (proven 22 Dec 2026). Default behaviour is unchanged.
const GPU_ARGS = [`--use-angle=${process.env.ANGLE || 'd3d11'}`, '--ignore-gpu-blocklist'];
function probeGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return 'NO WEBGL CONTEXT';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    const v = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR);
    return String(v) + ' | ' + String(r);
  } catch (e) { return 'ERR ' + e.message; }
}
const wantGPU = process.env.GPU === '1';
let b = await chromium.launch({ args: wantGPU ? GPU_ARGS : SW_ARGS });
let pg = await b.newPage({ viewport: { width: 1080 * SS, height: 1920 * SS } });
let rendererStr = await pg.evaluate(probeGL);
console.log('RENDERER', rendererStr);
if (wantGPU && /swiftshader|llvmpipe|software/i.test(rendererStr)) {
  console.log('GPU requested but a software rasteriser answered - falling back to SwiftShader flags');
  await b.close();
  b = await chromium.launch({ args: SW_ARGS });
  pg = await b.newPage({ viewport: { width: 1080 * SS, height: 1920 * SS } });
  rendererStr = await pg.evaluate(probeGL);
  console.log('RENDERER (fallback)', rendererStr);
}
pg.on('console', m => console.log('PAGE', m.text())); pg.on('pageerror', e => console.log('ERR', e.message));
await pg.goto(`http://localhost:${srv.address().port}/index.html${Q}${process.env.HASH || ''}`);
await pg.waitForFunction(() => window.ready || window.err, null, { timeout: 180000 });
if (await pg.evaluate(() => window.err)) { console.log('page error'); process.exit(1); }
const t0 = Date.now();
for (const f of frames) {
  if (process.env.RESUME && fs.existsSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`))) continue;
  const d = await pg.evaluate(([f, q]) => { if (window.location.hash === '#nd') window.DEBUG_ND = 1; if (window.location.hash === '#e') window.DEBUG_E = 1; window.renderFrame(f); return document.getElementById('c').toDataURL('image/jpeg', q); }, [f, +qual]);
  fs.writeFileSync(path.join(outdir, `f${String(f).padStart(4, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
}
console.log(`done ${frames.length} frames, ${((Date.now() - t0) / frames.length / 1000).toFixed(2)} s/frame`);
await b.close(); srv.close();
