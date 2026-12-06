// End-to-end playtest of THE LAST LIGHTKEEPER with real mouse clicks:
// title -> logbook -> locked hatch -> cold lamp -> feed the gull -> fetch the key ->
// unlock the hatch -> take the oil -> relight the lamp -> ending screen.
import { createRequire } from 'node:module';
const require = createRequire('/home/hatch/workspace/space-game/tools/node_modules/');
const { chromium } = require('playwright-core');
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const GAME_DIR = join(process.env.HOME, 'workspace/point-and-click/lightkeeper/game');
const MIME = { '.html': 'text/html', '.js': 'text/javascript' };

const server = createServer(async (req, res) => {
  try {
    const path = normalize(join(GAME_DIR, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!path.startsWith(GAME_DIR)) { res.writeHead(403); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(await readFile(path));
  } catch { res.writeHead(404); res.end('nf'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const exe = join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--force-color-profile=srgb'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 480 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const state = () => page.evaluate(() => {
  const s = window.__lightkeeper.getState();
  return { screen: s.screen, moves: s.moves, fedGull: s.fedGull, keyOnRail: s.keyOnRail, keyTaken: s.keyTaken, hatchOpen: s.hatchOpen, lampLit: s.lampLit, logRead: s.logRead, dialogue: s.dialogue.map((d) => d.text), inventory: s.inventory.items.slice() };
});
const waitState = (fn, label) => page.waitForFunction(fn, null, { timeout: 15000 }).catch(() => { throw new Error(`timeout waiting for ${label}: ${JSON.stringify(state())}`); });
async function click(x, y) { await page.mouse.click(x, y); await page.waitForTimeout(150); }
async function advanceUntil(cond, label, maxClicks = 8) {
  for (let i = 0; i < maxClicks; i += 1) {
    const s = await state();
    if (cond(s)) return s;
    await click(640, 240);
    await page.waitForTimeout(200);
  }
  throw new Error(`dialogue did not clear: ${label}`);
}

await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__lightkeeper, null, { timeout: 10000 });
console.log('title:', JSON.stringify(await state()));

// Begin with the keyboard, as a player might.
await page.keyboard.press('Space');
await waitState(() => window.__lightkeeper.getState().screen === 'play', 'play screen');
console.log('began, opening lines:', JSON.stringify((await state()).dialogue));
await advanceUntil((s) => s.dialogue.length === 0, 'opening lines');

// Locked hatch first: the keeper must be told the key is missing.
await click(1120, 395);
await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'locked hatch dialogue');
console.log('hatch locked:', JSON.stringify((await state()).dialogue));
await advanceUntil((s) => s.dialogue.length === 0, 'locked hatch lines');

// The logbook: opens the overlay, click closes it.
await click(198, 325);
await waitState(() => window.__lightkeeper.getState().logOpen === true, 'logbook opens');
console.log('logbook open, logRead:', (await state()).logRead);
await click(640, 240);
await waitState(() => window.__lightkeeper.getState().logOpen === false, 'logbook closes');

// Cold lamp: needs oil.
await click(640, 148);
await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'cold lamp dialogue');
console.log('lamp cold:', JSON.stringify((await state()).dialogue));
await advanceUntil((s) => s.dialogue.length === 0, 'cold lamp lines');

// Feed the gull: the memory line, then the fetch flight.
await click(930, 300);
await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'gull fed dialogue');
const fed = await state();
console.log('gull fed:', JSON.stringify(fed.dialogue), 'fedGull:', fed.fedGull);
if (!fed.dialogue.some((d) => d.includes('YOU REMEMBER THE SARDINES, OLD FRIEND.'))) throw new Error('memory line missing!');
await advanceUntil((s) => s.dialogue.length === 0 && s.keyOnRail, 'gull fetch completes', 12);
console.log('key on rail:', JSON.stringify(await state()));

// Take the key, unlock the hatch, take the oil.
await click(938, 340);
await waitState(() => window.__lightkeeper.getState().keyTaken === true, 'key taken');
await advanceUntil((s) => s.dialogue.length === 0, 'key taken lines');
await click(1120, 395);
await waitState(() => window.__lightkeeper.getState().hatchOpen === true, 'hatch opens');
await advanceUntil((s) => s.dialogue.length === 0, 'hatch open lines');
await click(984, 397);
await waitState(() => window.__lightkeeper.getState().inventory.items.includes('oil'), 'oil taken');
await advanceUntil((s) => s.dialogue.length === 0, 'oil taken lines');

// Relight the lamp: the oil lines, the lamp ignites, then the ending lines, then the end screen.
await click(640, 148);
await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'lamp oil dialogue');
console.log('lamp oil:', JSON.stringify((await state()).dialogue));
await advanceUntil((s) => s.screen === 'end', 'ending screen', 12);
const final = await state();
console.log('ENDING:', JSON.stringify(final));
if (!final.lampLit || final.screen !== 'end') throw new Error('did not reach the ending');
if (errors.length > 0) throw new Error(`page errors: ${errors.join(' | ')}`);
console.log('PLAYTEST PASSED — full puzzle chain, no page errors, moves:', final.moves);
await browser.close();
server.close();
