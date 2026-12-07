// Shoot THE LAST LIGHTKEEPER screenshots with headless Chromium.
// Serves lightkeeper/game/ statically, drives the ?shot= director,
// waits for window.__shotReady, captures the 1280x800 page as JPG.
import { createRequire } from 'node:module';
const require = createRequire('/home/hatch/workspace/space-game/tools/node_modules/');
const { chromium } = require('playwright-core');
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const GAME_DIR = process.env.GAME_DIR || join(process.env.HOME, 'workspace/point-and-click/lightkeeper/game');
const OUT_DIR = process.env.OUT_DIR || join(process.env.HOME, 'workspace/point-and-click/lightkeeper/screenshots');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg' };

const server = createServer(async (req, res) => {
  try {
    const path = normalize(join(GAME_DIR, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!path.startsWith(GAME_DIR)) { res.writeHead(403); return res.end(); }
    const body = await readFile(path);
    res.writeHead(200, { 'Content-Type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('nf'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const exe = join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--force-color-profile=srgb'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[console]', m.type(), m.text()); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));

const SHOTS = [
  ['nights', '1-title.jpg'],
  ['cottage', '2-cottage.jpg'],
  ['lensstorm', '3-storm.jpg'],
  ['finale', '4-finale.jpg'],
];
const QUALITY = Number.parseInt(process.env.QUALITY || '88', 10);
for (const [name, file] of SHOTS) {
  await page.goto(`http://127.0.0.1:${port}/index.html?shot=${name}&seed=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 60000 });
  const state = await page.evaluate(() => window.__shotState);
  console.log(name, JSON.stringify(state));
  await page.screenshot({ path: join(OUT_DIR, file), type: 'jpeg', quality: QUALITY });
  console.log('saved', file);
}
await browser.close();
server.close();
