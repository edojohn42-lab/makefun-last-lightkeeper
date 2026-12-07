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
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const state = () => page.evaluate(() => {
  const s = window.__lightkeeper.getState();
  return { screen: s.screen, moves: s.moves, fedGull: s.fedGull, keyOnRail: s.keyOnRail, keyTaken: s.keyTaken, hatchOpen: s.hatchOpen, lampLit: s.lampLit, logRead: s.logRead, dialogue: s.dialogue.map((d) => d.text), inventory: s.inventory.items.slice(), night: s.night, location: s.location, trust: s.trust, flags: { ...s.flags }, nightsDone: s.nightsDone.slice(), memoryLines: s.memoryLines.slice(), logEntries: s.logEntries.slice(), campaignMoves: s.campaignMoves, nextNight: s.nextNight, pendingAction: s.pendingAction, ending: s.ending ? { ...s.ending } : null, gullShoulder: s.gullShoulder, gullFlight: !!s.gullFlight, choice: s.dialogue[0]?.choice ? s.dialogue[0].choice.map((o) => o.label) : null };
});
const waitState = (fn, label) => page.waitForFunction(fn, null, { timeout: 15000 }).catch(() => { throw new Error(`timeout waiting for ${label}: ${JSON.stringify(state())}`); });
async function click(x, y) { await page.mouse.click(x, y); await page.waitForTimeout(150); }
async function advanceUntil(cond, label, maxClicks = 8) {
  for (let i = 0; i < maxClicks; i += 1) {
    const s = await state();
    if (cond(s)) return s;
    await click(640, 400);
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

/* --- Verb bar: Look and Talk are free, a failed Take is free, Menu opens and
 * closes, and none of it spends a move or touches the puzzle state. The verb
 * buttons sit in the bottom band: Look (942,776), Take (1015,776), Use
 * (1088,776), Talk (1161,776), Menu (1234,776). --- */
{
  const verb = () => page.evaluate(() => window.__lightkeeper.getState().verb);
  const menuOpen = () => page.evaluate(() => window.__lightkeeper.getState().menuOpen);
  await click(942, 776); // Look
  if ((await verb()) !== 'look') throw new Error('verb did not switch to look');
  await click(115, 530); // examine the logbook — it must NOT open
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'look logbook lines');
  let s = await state();
  if (s.moves !== 0 || s.logRead) throw new Error(`look at logbook spent state: moves=${s.moves} logRead=${s.logRead}`);
  await advanceUntil((x) => x.dialogue.length === 0, 'look logbook lines');
  await click(1161, 776); // Talk
  await click(930, 522); // speak to the gull — she must NOT be fed by talking
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'talk gull lines');
  s = await state();
  if (s.moves !== 0 || s.fedGull) throw new Error(`talk to gull spent state: moves=${s.moves} fedGull=${s.fedGull}`);
  await advanceUntil((x) => x.dialogue.length === 0, 'talk gull lines');
  await click(1015, 776); // Take
  await click(1120, 687); // the hatch cannot be taken
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'cant-take lines');
  s = await state();
  if (s.moves !== 0 || s.hatchOpen) throw new Error(`failed take spent state: moves=${s.moves} hatchOpen=${s.hatchOpen}`);
  await advanceUntil((x) => x.dialogue.length === 0, 'cant-take lines');
  await click(1234, 776); // Menu opens the keeper's menu
  await waitState(() => window.__lightkeeper.getState().menuOpen === true, 'menu opens');
  await page.keyboard.press('Escape');
  await waitState(() => window.__lightkeeper.getState().menuOpen === false, 'menu closes');
  await click(1088, 776); // back to Use for the chain below
  if ((await verb()) !== 'use') throw new Error('verb did not return to use');
  console.log('verb bar: look/talk/failed-take free (0 moves), menu opens and closes');
}

// Locked hatch first: the keeper must be told the key is missing.
await click(1120, 687);
await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'locked hatch dialogue');
console.log('hatch locked:', JSON.stringify((await state()).dialogue));
await advanceUntil((s) => s.dialogue.length === 0, 'locked hatch lines');

// The logbook: opens the overlay, click closes it.
await click(115, 530);
await waitState(() => window.__lightkeeper.getState().logOpen === true, 'logbook opens');
console.log('logbook open, logRead:', (await state()).logRead);
await click(640, 400);
await waitState(() => window.__lightkeeper.getState().logOpen === false, 'logbook closes');

// Cold lamp: needs oil.
await click(640, 258);
await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'cold lamp dialogue');
console.log('lamp cold:', JSON.stringify((await state()).dialogue));
await advanceUntil((s) => s.dialogue.length === 0, 'cold lamp lines');

// Feed the gull: the memory line, then the fetch flight.
await click(930, 522);
await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'gull fed dialogue');
const fed = await state();
console.log('gull fed:', JSON.stringify(fed.dialogue), 'fedGull:', fed.fedGull);
if (!fed.dialogue.some((d) => d.includes('YOU REMEMBER THE SARDINES, OLD FRIEND.'))) throw new Error('memory line missing!');
await advanceUntil((s) => s.dialogue.length === 0 && s.keyOnRail, 'gull fetch completes', 12);
console.log('key on rail:', JSON.stringify(await state()));

// Take the key, unlock the hatch, take the oil.
await click(938, 592);
await waitState(() => window.__lightkeeper.getState().keyTaken === true, 'key taken');
await advanceUntil((s) => s.dialogue.length === 0, 'key taken lines');
await click(1120, 687);
await waitState(() => window.__lightkeeper.getState().hatchOpen === true, 'hatch opens');
await advanceUntil((s) => s.dialogue.length === 0, 'hatch open lines');
await click(984, 691);
await waitState(() => window.__lightkeeper.getState().inventory.items.includes('oil'), 'oil taken');
await advanceUntil((s) => s.dialogue.length === 0, 'oil taken lines');

// Relight the lamp: the oil lines, the lamp ignites, then the ending lines — and now,
// instead of the old end screen, the campaign records Night 1 and shows the Night 2 card.
// Night 1 itself is unchanged: same chain, same 8 moves as the baseline run.
await click(640, 258);
await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'lamp oil dialogue');
console.log('lamp oil:', JSON.stringify((await state()).dialogue));
await advanceUntil((s) => s.screen === 'nightcard', 'night 2 card', 12);
const n1Done = await state();
console.log('NIGHT 1 DONE:', JSON.stringify(n1Done));
if (!n1Done.lampLit || n1Done.moves !== 8) throw new Error(`night 1 changed! moves=${n1Done.moves} lampLit=${n1Done.lampLit}`);
if (!n1Done.nightsDone.includes(1) || n1Done.trust !== 70) throw new Error(`night 1 campaign record wrong: ${JSON.stringify({ nightsDone: n1Done.nightsDone, trust: n1Done.trust })}`);
if (n1Done.logEntries.length < 2 || n1Done.memoryLines.length < 1) throw new Error('night 1 logbook/memory not recorded');

// --- Night 2, "The Storm Glass", via the trust path (the gull was fed on Night 1). ---
await click(640, 484);
await waitState(() => window.__lightkeeper.getState().screen === 'play' && window.__lightkeeper.getState().night === 2, 'night 2 begins');
await advanceUntil((s) => s.dialogue.length === 0, 'night 2 opening lines');
console.log('night 2 seeded:', JSON.stringify({ trust: (await state()).trust, flags: (await state()).flags }));

await click(640, 258);
await waitState(() => window.__lightkeeper.getState().flags.lensSeen === true, 'cracked lens examined');
console.log('lens cracked:', JSON.stringify((await state()).dialogue));
await advanceUntil((s) => s.dialogue.length === 0, 'lens cracked lines');

await click(1228, 435);
await waitState(() => window.__lightkeeper.getState().location === 'gallery', 'to gallery');
await click(903, 487);
await waitState(() => window.__lightkeeper.getState().flags.hasShelfKey === true, 'gull gives shelf-key');
const nest = await state();
console.log('nest gift:', JSON.stringify(nest.dialogue));
if (!nest.dialogue.some((d) => d.includes('TAKE THE SHINY'))) throw new Error('nest memory line missing!');
await advanceUntil((s) => s.dialogue.length === 0, 'nest gift lines');

await click(1205, 661);
await waitState(() => window.__lightkeeper.getState().location === 'stair', 'to stair');
await click(1125, 495);
await waitState(() => window.__lightkeeper.getState().flags.shelfUnlocked === true, 'shelf unlocked');
await advanceUntil((s) => s.dialogue.length === 0, 'shelf unlock lines');
await click(1125, 495);
await waitState(() => window.__lightkeeper.getState().inventory.items.includes('lens'), 'spare lens taken');
await advanceUntil((s) => s.dialogue.length === 0, 'lens taken lines');

await click(150, 313);
await waitState(() => window.__lightkeeper.getState().location === 'gallery', 'back to gallery');
await click(245, 630);
await waitState(() => window.__lightkeeper.getState().inventory.items.includes('cloth'), 'sail cloth taken');
await advanceUntil((s) => s.dialogue.length === 0, 'cloth lines');
await click(84, 452);
await waitState(() => window.__lightkeeper.getState().location === 'lamp', 'back to lamp room');
await click(640, 258);
await waitState(() => window.__lightkeeper.getState().flags.lensCracked === false, 'lens swapped');
await advanceUntil((s) => s.dialogue.length === 0, 'lens swap lines');

await click(1228, 435);
await waitState(() => window.__lightkeeper.getState().location === 'gallery', 'to gallery again');
await click(1205, 661);
await waitState(() => window.__lightkeeper.getState().location === 'stair', 'to stair again');
await click(1130, 635);
await waitState(() => window.__lightkeeper.getState().location === 'cottage', 'to cottage');
await click(100, 670);
await waitState(() => window.__lightkeeper.getState().inventory.items.includes('nails'), 'nails taken');
await advanceUntil((s) => s.dialogue.length === 0, 'nails lines');
await click(1205, 452);
await waitState(() => window.__lightkeeper.getState().location === 'stair', 'up to stair');
await click(150, 313);
await waitState(() => window.__lightkeeper.getState().location === 'gallery', 'up to gallery');
await click(1095, 374);
await waitState(() => window.__lightkeeper.getState().flags.windowBroken === false, 'window patched');
await advanceUntil((s) => s.dialogue.length === 0, 'window patched lines');
await click(84, 452);
await waitState(() => window.__lightkeeper.getState().location === 'lamp', 'lamp room for the lighting');
await click(640, 258);
// Tahap 2 rewire: Night 2 now hands over to the Night 3 card instead of the end
// screen (the one baseline assertion that changed; everything else is identical).
await advanceUntil((s) => s.screen === 'nightcard', 'night 3 card after night 2', 14);
const n2Done = await state();
console.log('NIGHT 2 DONE:', JSON.stringify(n2Done));
if (!n2Done.lampLit || !n2Done.nightsDone.includes(2)) throw new Error('night 2 did not finish');
if (n2Done.nextNight !== 3) throw new Error(`night 2 should offer night 3, got ${n2Done.nextNight}`);
// Campaign continuation: the card seeds Night 3 with Night 2's trust and kit carried.
await click(640, 484);
await waitState(() => window.__lightkeeper.getState().night === 3 && window.__lightkeeper.getState().screen === 'play', 'night 3 campaign seed');
const n3Campaign = await state();
console.log('night 3 campaign seed:', JSON.stringify({ trust: n3Campaign.trust, inventory: n3Campaign.inventory, storm: n3Campaign.flags.storm }));
if (n3Campaign.trust !== 80 || !n3Campaign.inventory.includes('oil') || n3Campaign.flags.storm !== false) throw new Error('night 3 campaign seeding wrong');
await advanceUntil((s) => s.dialogue.length === 0, 'night 3 campaign opening lines');
if (n2Done.trust !== 80) throw new Error(`night 2 trust should be 80, got ${n2Done.trust}`);
if (n2Done.logEntries.length < 5 || n2Done.memoryLines.length < 3) throw new Error(`night 2 accumulation thin: log=${n2Done.logEntries.length} mem=${n2Done.memoryLines.length}`);
if (n2Done.campaignMoves !== 8 + n2Done.moves) throw new Error('campaign moves not totalled');

// --- Night-select seeding: reload, the campaign is saved, press 2 for a fresh Night 2. ---
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
await page.waitForFunction(() => window.__lightkeeper, null, { timeout: 10000 });
const titleState = await state();
console.log('title after reload:', JSON.stringify({ nightsDone: titleState.nightsDone, trust: titleState.trust }));
if (!titleState.nightsDone.includes(2)) throw new Error('campaign was not persisted');
await page.keyboard.press('2');
await waitState(() => window.__lightkeeper.getState().night === 2 && window.__lightkeeper.getState().screen === 'play', 'night-select night 2');
const fresh2 = await state();
console.log('night-select seed:', JSON.stringify({ trust: fresh2.trust, fed: fresh2.flags.gullFedN1, inventory: fresh2.inventory }));
if (fresh2.trust !== 60 || fresh2.flags.gullFedN1 !== true || !fresh2.inventory.includes('oil')) throw new Error('night-select seeding wrong');
await advanceUntil((s) => s.dialogue.length === 0, 'night-select opening lines');

// --- Choice mechanism smoke test: queue a dummy choice, pick option 2 by keyboard. ---
await page.evaluate(() => {
  const s = window.__lightkeeper.getState();
  s.dialogue = [{ speaker: 'KEEPER', text: 'Pick one.', choice: [{ label: 'First', apply: (x) => { x.flags.testChoice = 1; } }, { label: 'Second', apply: (x) => { x.flags.testChoice = 2; } }] }];
});
await page.keyboard.press('2');
await waitState(() => window.__lightkeeper.getState().flags.testChoice === 2, 'choice option 2 applied');
console.log('choice smoke: option 2 applied');

// --- Night 2 alt path: an unfed, low-trust gull trades the key for a fish. ---
await page.evaluate(() => {
  const s = window.__lightkeeper.getState();
  s.trust = 20;
  s.flags.gullFedN1 = false;
  s.flags.hasShelfKey = false;
  s.flags.nestDone = false;
  s.location = 'gallery';
  s.dialogue = [];
});
await click(903, 487);
await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'empty nest dialogue');
await advanceUntil((s) => s.dialogue.length === 0, 'empty nest lines');
if ((await state()).flags.hasShelfKey) throw new Error('low-trust nest gave the key for free!');
await click(1205, 661);
await waitState(() => window.__lightkeeper.getState().location === 'stair', 'alt to stair');
await click(1130, 635);
await waitState(() => window.__lightkeeper.getState().location === 'cottage', 'alt to cottage');
await click(585, 513);
await waitState(() => window.__lightkeeper.getState().inventory.items.includes('fish'), 'fish taken');
await advanceUntil((s) => s.dialogue.length === 0, 'fish lines');
await click(1205, 452);
await waitState(() => window.__lightkeeper.getState().location === 'stair', 'alt up to stair');
await click(150, 313);
await waitState(() => window.__lightkeeper.getState().location === 'gallery', 'alt up to gallery');
await click(903, 487);
await waitState(() => window.__lightkeeper.getState().flags.hasShelfKey === true, 'fish traded for key');
const alt = await state();
console.log('alt path:', JSON.stringify({ trust: alt.trust, hasShelfKey: alt.flags.hasShelfKey }));
if (alt.trust !== 25) throw new Error(`fish trade should give trust 25, got ${alt.trust}`);

/* ================= Night 3, "The Wreck" (Tahap 2) =================
 * Helpers first: travel between locations by their exit hotspots, and the
 * shared stretches of the rescue chain, so each branch below reads clean. */
const N3_PATHS = {
  'lamp>gallery': ['gallery'], 'gallery>lamp': ['lamp'], 'gallery>stair': ['stair'],
  'stair>gallery': ['gallery'], 'stair>cottage': ['cottage'], 'cottage>stair': ['stair'],
  'lamp>stair': ['gallery', 'stair'], 'lamp>cottage': ['gallery', 'stair', 'cottage'],
  'gallery>cottage': ['stair', 'cottage'], 'stair>lamp': ['gallery', 'lamp'],
  'cottage>gallery': ['stair', 'gallery'], 'cottage>lamp': ['stair', 'gallery', 'lamp'],
};
const N3_CLICKS = {
  'lamp>gallery': [1228, 435], 'gallery>lamp': [84, 452], 'gallery>stair': [1205, 661],
  'stair>gallery': [150, 313], 'stair>cottage': [1130, 635], 'cottage>stair': [1205, 452],
};
async function goTo(target) {
  for (let i = 0; i < 5; i += 1) {
    const here = (await state()).location;
    if (here === target) return;
    const next = N3_PATHS[`${here}>${target}`][0];
    const [x, y] = N3_CLICKS[`${here}>${next}`];
    await click(x, y);
    for (let j = 0; j < 25 && (await state()).location !== next; j += 1) await page.waitForTimeout(200);
    if ((await state()).location !== next) throw new Error(`travel stuck: ${here} -> ${next}`);
  }
  throw new Error(`goTo ${target} did not arrive`);
}
async function clearDialogue(label, max = 16) {
  return advanceUntil((s) => s.dialogue.length === 0 && !s.choice, label, max);
}
async function n3Seed(label) {
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lightkeeper, null, { timeout: 10000 });
  await page.keyboard.press('3');
  await waitState(() => window.__lightkeeper.getState().night === 3 && window.__lightkeeper.getState().screen === 'play', `night 3 seed (${label})`);
  const s = await clearDialogue(`night 3 opening (${label})`);
  console.log(`night 3 seed (${label}):`, JSON.stringify({ trust: s.trust, inventory: s.inventory, wreckSeen: s.flags.wreckSeen, storm: s.flags.storm }));
  if (s.trust !== 70) throw new Error(`night 3 fresh seed trust should be 70, got ${s.trust}`);
  if (s.flags.wreckSeen !== false || s.flags.storm !== false) throw new Error('night 3 fresh flags wrong');
  if (!s.inventory.includes('oil') || s.inventory.includes('rope')) throw new Error('night 3 fresh inventory wrong');
  return s;
}
async function n3Spot(byRail) {
  await goTo('gallery');
  if (byRail) await click(530, 600); else await click(760, 460);
  await waitState(() => window.__lightkeeper.getState().flags.wreckSeen === true, 'wreck spotted');
  const s = await state();
  if (!s.flags.sailorSpotted) throw new Error('sailor not spotted with the wreck');
  await clearDialogue('wreck sighting lines');
}
async function n3Gear(withFish) {
  await goTo('cottage');
  await click(1145, 679);
  await waitState(() => window.__lightkeeper.getState().inventory.items.includes('rope'), 'rope taken');
  await clearDialogue('rope lines');
  await click(1025, 522);
  await waitState(() => window.__lightkeeper.getState().inventory.items.includes('aid'), 'aid kit taken');
  await clearDialogue('aid lines');
  if (withFish) {
    await click(585, 513);
    await waitState(() => window.__lightkeeper.getState().inventory.items.includes('fish'), 'fish taken');
    await clearDialogue('fish lines');
  }
}
async function n3Knot() {
  await goTo('stair');
  await click(335, 338);
  await waitState(() => window.__lightkeeper.getState().flags.knowsKnot === true, 'knot learned');
  await clearDialogue('knot lines');
}
async function n3Rescue() {
  await goTo('gallery');
  await click(530, 600);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'rescue lines begin');
  const s = await advanceUntil((x) => x.flags.sailorRescued === true && x.dialogue.length === 0, 'rescue completes', 18);
  return s;
}
async function n3Treat(choiceKey) {
  await click(360, 487);
  await waitState(() => window.__lightkeeper.getState().flags.sailorTreated === true, 'sailor treated');
  await advanceUntil((s) => s.choice !== null, 'letter choice presented', 16);
  await page.keyboard.press(choiceKey);
  for (let j = 0; j < 25 && !(await state()).flags.letterChoice; j += 1) await page.waitForTimeout(200);
  const s = await state();
  if (!s.flags.letterChoice) throw new Error('letter choice was not applied');
  await clearDialogue('letter branch lines', 18);
  return s;
}
async function n3Finish(label) {
  await goTo('lamp');
  await click(640, 258);
  const s = await advanceUntil((x) => x.screen === 'nightcard' && x.nextNight === 4, `night 3 finish (${label})`, 16);
  if (!s.nightsDone.includes(3) || !s.lampLit) throw new Error(`night 3 did not finish (${label})`);
  return s;
}

/* --- Night 3, LETTER branch, with the fish given to the gull. --- */
{
  const seed = await n3Seed('letter');
  const logBefore = seed.logEntries.length;
  const memBefore = seed.memoryLines.length;
  await n3Spot(false);
  await n3Gear(true);
  // The rope without the knot: the rescue attempt must FAIL first.
  await goTo('gallery');
  await click(530, 600);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'failed rope lines begin');
  await clearDialogue('failed rope lines');
  const failed = await state();
  if (failed.flags.sailorRescued || !failed.flags.ropeTried) throw new Error('rope without the knot should fail');
  console.log('rope fails without knot:', JSON.stringify({ ropeTried: failed.flags.ropeTried, rescued: failed.flags.sailorRescued }));
  await n3Knot();
  const rescued = await n3Rescue();
  if (rescued.trust !== 75) throw new Error(`rescue trust should be 75 (70+5), got ${rescued.trust}`);
  const treated = await n3Treat('1');
  if (!treated.flags.letterRead || treated.flags.letterChoice !== 'asked') throw new Error('letter branch did not read the letter');
  if (!treated.logEntries.some((e) => e.includes('THE LETTER'))) throw new Error('letter logbook entry missing');
  // The gull's fish: give it, and trust rises by 15.
  await click(936, 383);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'gull hunger lines begin');
  await advanceUntil((s) => s.choice !== null, 'fish choice presented', 10);
  await page.keyboard.press('1');
  await waitState(() => window.__lightkeeper.getState().flags.gullFishChoice === 'gave', 'fish given');
  const fed3 = await clearDialogue('fish given lines');
  if (fed3.trust !== 90) throw new Error(`fish-gave trust should be 90 (75+15), got ${fed3.trust}`);
  if (fed3.inventory.includes('fish')) throw new Error('given fish should leave the inventory');
  console.log('fish given:', JSON.stringify({ trust: fed3.trust, gullFishChoice: fed3.flags.gullFishChoice }));
  // The Old Photo, examined after the sailor: the letter-writer line must appear.
  await goTo('cottage');
  await click(733, 286);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'photo lines begin');
  const photo = await state();
  if (!photo.dialogue.some((d) => d.includes('wrote the letter'))) throw new Error('photo/letter connection line missing');
  await clearDialogue('photo lines');
  const done = await n3Finish('letter');
  console.log('NIGHT 3 DONE (letter):', JSON.stringify({ trust: done.trust, log: done.logEntries.length, mem: done.memoryLines.length }));
  if (done.logEntries.length < logBefore + 3) throw new Error(`night 3 logbook grew by ${done.logEntries.length - logBefore}, need >= 3`);
  if (done.memoryLines.length < memBefore + 2) throw new Error('night 3 memory lines did not grow (rescue + fish)');
  // The Night 4 card now seeds the real final night, carrying this run's deeds:
  // trust 90, the letter read, the fish given. Driven to THE LIGHT ENDURES below
  // (the Tahap 3 campaign run — the sanctioned replacement for the old stub check).
  await click(640, 484);
  await waitState(() => window.__lightkeeper.getState().night === 4 && window.__lightkeeper.getState().screen === 'play', 'night 4 campaign seed');
  const n4 = await state();
  console.log('night 4 campaign seed:', JSON.stringify({ trust: n4.trust, letterRead: n4.flags.letterRead, fish: n4.flags.gullFishChoice, wary: n4.flags.gullWaryN4 }));
  if (n4.trust !== 90 || n4.flags.letterRead !== true || n4.flags.gullFishChoice !== 'gave' || n4.flags.gullWaryN4 !== false) throw new Error('night 4 campaign carry wrong');
  if (n4.flags.n4LampChecked !== false || n4.flags.n4GullHelp !== null || n4.flags.stayChoice !== null || n4.flags.endingId !== null) throw new Error('night 4 fresh flags wrong');
  const memBefore4 = n4.memoryLines.length;
  const logBefore4 = n4.logEntries.length;
  await clearDialogue('night 4 opening');
  // 1. Examine the Great Lamp: the worn wick, the missing trimmer.
  await click(640, 258);
  await waitState(() => window.__lightkeeper.getState().flags.n4LampChecked === true, 'wick examined');
  await clearDialogue('wick lines');
  // 2. The gull fetches the trimmer (trust 90): flight, +5 trust, story flag.
  await click(936, 522);
  await waitState(() => window.__lightkeeper.getState().flags.n4GullHelp === 'fetched', 'gull fetch offered');
  const fetched = await advanceUntil((s) => s.flags.hasTrimmer === true && s.dialogue.length === 0 && !s.gullFlight, 'gull fetch flight + return lines', 14);
  console.log('gull fetched trimmer:', JSON.stringify({ trust: fetched.trust, hasTrimmer: fetched.flags.hasTrimmer }));
  if (fetched.trust !== 95) throw new Error(`fetch trust should be 95 (90+5), got ${fetched.trust}`);
  // 3. Trim the wick, then the oil check brings the ship — and Choice 3.
  await click(640, 258);
  await waitState(() => window.__lightkeeper.getState().flags.n4Trimmed === true, 'wick trimmed');
  await clearDialogue('trim lines');
  await click(640, 258);
  await waitState(() => window.__lightkeeper.getState().flags.n4OilReady === true, 'oil checked');
  await advanceUntil((s) => s.choice !== null, 'stay/go choice presented', 14);
  const choiceLabels = (await state()).choice;
  console.log('stay/go choice:', JSON.stringify(choiceLabels));
  if (!choiceLabels?.[0]?.includes('stay') || !choiceLabels?.[1]?.includes('go')) throw new Error('stay/go choice labels wrong');
  // 4. Stay: letter read + trust 95 + stay = THE LIGHT ENDURES.
  await page.keyboard.press('1');
  await waitState(() => window.__lightkeeper.getState().flags.stayChoice === 'stay', 'stay chosen');
  const end = await advanceUntil((s) => s.screen === 'end', 'endures end screen', 14);
  console.log('NIGHT 4 DONE (endures):', JSON.stringify({ ending: end.ending, trust: end.trust, nightsDone: end.nightsDone, campaignMoves: end.campaignMoves, gullShoulder: end.gullShoulder }));
  if (end.ending?.id !== 'endures' || end.ending?.name !== 'THE LIGHT ENDURES') throw new Error(`expected endures ending, got ${JSON.stringify(end.ending)}`);
  if (end.flags.endingId !== 'endures' || !end.lampLit || end.gullShoulder !== true) throw new Error('endures state wrong (endingId/lampLit/gullShoulder)');
  if (!end.nightsDone.includes(4)) throw new Error('night 4 not recorded done');
  if (!end.logEntries.slice(-1)[0]?.includes('THE LIGHT ENDURES')) throw new Error('final logbook entry (endures variant) missing');
  if (end.logEntries.length < logBefore4 + 3) throw new Error(`night 4 logbook grew by ${end.logEntries.length - logBefore4}, need >= 3 (wick, ship, final)`);
  if (end.memoryLines.length < memBefore4 + 1) throw new Error('night 4 memory lines did not grow (the fetch)');
  if (!(end.campaignMoves > 0)) throw new Error('campaign moves not totalled at the finale');
}

/* --- Night 3, REST branch on a fresh seed: the compass is left at dawn. --- */
{
  await n3Seed('rest');
  await n3Spot(true);
  await n3Gear(false);
  await n3Knot();
  await n3Rescue();
  const treated = await n3Treat('2');
  if (treated.flags.letterRead || treated.flags.letterChoice !== 'rested') throw new Error('rest branch should not read the letter');
  const done = await n3Finish('rest');
  console.log('NIGHT 3 DONE (rest):', JSON.stringify({ trust: done.trust, inventory: done.inventory }));
  if (!done.inventory.includes('compass')) throw new Error('rest branch should grant the compass at finish');
  if (!done.logEntries.some((e) => e.includes('THE COMPASS'))) throw new Error('compass logbook entry missing');
  // No fish choice was ever offered (no fish carried): the unfed-gull finish
  // takes its -5, so 70 + 5 (rescue) - 5 = 70.
  if (done.trust !== 70) throw new Error(`rest branch trust should be 70, got ${done.trust}`);
  if (done.flags.gullFishChoice !== null) throw new Error('rest branch should leave gullFishChoice null');
}

/* --- Night 3, fish KEPT: trust -15 and the gull is wary for Night 4. --- */
{
  await n3Seed('kept');
  await n3Spot(false);
  await n3Gear(true);
  await n3Knot();
  await n3Rescue();
  await n3Treat('1');
  await click(936, 383);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'gull hunger lines begin (kept)');
  await advanceUntil((s) => s.choice !== null, 'fish choice presented (kept)', 10);
  await page.keyboard.press('2');
  await waitState(() => window.__lightkeeper.getState().flags.gullFishChoice === 'kept', 'fish kept');
  const kept = await clearDialogue('fish kept lines');
  console.log('fish kept:', JSON.stringify({ trust: kept.trust, gullWaryN4: kept.flags.gullWaryN4 }));
  if (kept.trust !== 60) throw new Error(`fish-kept trust should be 60 (75-15), got ${kept.trust}`);
  if (kept.flags.gullWaryN4 !== true) throw new Error('fish-kept should set gullWaryN4');
  if (!kept.inventory.includes('fish')) throw new Error('kept fish should stay in the inventory');
  const done = await n3Finish('kept');
  if (done.trust !== 60) throw new Error(`fish-kept finish trust should stay 60, got ${done.trust}`);
}

/* ================= Night 4, "The Last Night" (Tahap 3) =================
 * Fresh night-select seeds first (a "decent" past), then one full drive per
 * remaining ending, the gull-alone search path, and the choice matrix itself. */
async function n4Seed(label) {
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lightkeeper, null, { timeout: 10000 });
  await page.keyboard.press('4');
  await waitState(() => window.__lightkeeper.getState().night === 4 && window.__lightkeeper.getState().screen === 'play', `night 4 seed (${label})`);
  const s = await clearDialogue(`night 4 opening (${label})`);
  console.log(`night 4 seed (${label}):`, JSON.stringify({ trust: s.trust, inventory: s.inventory, nightsDone: s.nightsDone, letterRead: s.flags.letterRead, sailorHelped: s.flags.sailorHelped, fish: s.flags.gullFishChoice }));
  if (s.trust !== 70) throw new Error(`night 4 fresh trust should be 70, got ${s.trust}`);
  if (![1, 2, 3].every((n) => s.nightsDone.includes(n))) throw new Error('night 4 fresh seed should carry nights 1-3 done');
  if (s.flags.letterRead !== false || s.flags.sailorHelped !== true || s.flags.gullFishChoice !== 'gave') throw new Error('night 4 fresh deed flags wrong');
  if (!s.inventory.includes('compass') || !s.inventory.includes('oil')) throw new Error('night 4 fresh inventory wrong (compass + oil)');
  return s;
}
async function n4Fetch() {
  await click(640, 258);
  await waitState(() => window.__lightkeeper.getState().flags.n4LampChecked === true, 'wick examined (fresh)');
  await clearDialogue('wick lines (fresh)');
  await click(936, 522);
  await waitState(() => window.__lightkeeper.getState().flags.n4GullHelp === 'fetched', 'gull fetch (fresh)');
  return advanceUntil((s) => s.flags.hasTrimmer === true && s.dialogue.length === 0 && !s.gullFlight, 'fetch flight (fresh)', 14);
}
async function n4LightAndChoose(key) {
  await click(640, 258);
  await waitState(() => window.__lightkeeper.getState().flags.n4Trimmed === true, 'wick trimmed (n4)');
  await clearDialogue('trim lines (n4)');
  await click(640, 258);
  await waitState(() => window.__lightkeeper.getState().flags.n4OilReady === true, 'oil checked (n4)');
  await advanceUntil((s) => s.choice !== null, 'stay/go choice presented (n4)', 14);
  await page.keyboard.press(key);
  return advanceUntil((s) => s.screen === 'end', 'end screen (n4)', 14);
}

/* --- Fresh Night 4, choice GO: no letter read, so THE COAST REMEMBERS. --- */
{
  await n4Seed('remembers');
  const fetched = await n4Fetch();
  if (fetched.trust !== 75) throw new Error(`fresh fetch trust should be 75 (70+5), got ${fetched.trust}`);
  const end = await n4LightAndChoose('2');
  console.log('NIGHT 4 DONE (remembers, fresh+go):', JSON.stringify({ ending: end.ending, stayChoice: end.flags.stayChoice }));
  if (end.ending?.id !== 'remembers' || end.flags.stayChoice !== 'go') throw new Error(`expected remembers/go, got ${JSON.stringify(end.ending)}`);
  if (!end.logEntries.slice(-1)[0]?.includes('THE COAST REMEMBERS') || !end.logEntries.slice(-1)[0]?.includes('sailor')) throw new Error('final logbook entry (remembers-go handover variant) missing');
  if (end.gullShoulder !== false) throw new Error('remembers ending should not put the gull on the shoulder');
}

/* --- Fresh Night 4, fish KEPT past: the wary gull, the alone search, DARK WATER. --- */
{
  await n4Seed('dark');
  await page.evaluate(() => {
    const s = window.__lightkeeper.getState();
    s.trust = 60;
    s.flags.gullFishChoice = 'kept';
    s.flags.gullWaryN4 = true;
  });
  await click(640, 258);
  await waitState(() => window.__lightkeeper.getState().flags.n4LampChecked === true, 'wick examined (dark)');
  await clearDialogue('wick lines (dark)');
  // The rail is empty: no fetch is offered, however nicely the keeper asks.
  await click(936, 522);
  await waitState(() => window.__lightkeeper.getState().flags.n4GullHelp === 'alone', 'gull-alone path set');
  const absent = await state();
  if (!absent.dialogue.some((d) => d.includes('The rail is empty'))) throw new Error('gull-absent lines missing');
  await clearDialogue('gull absent lines');
  if ((await state()).flags.hasTrimmer) throw new Error('wary gull should not grant the trimmer');
  // The slow way: the cottage chest, two steps — the top, then the false bottom.
  await goTo('cottage');
  await click(100, 670);
  await waitState(() => window.__lightkeeper.getState().flags.n4ChestSearched === true, 'chest searched (step 1)');
  await clearDialogue('chest search lines');
  if ((await state()).flags.hasTrimmer) throw new Error('chest step 1 should not yet grant the trimmer');
  await click(100, 670);
  await waitState(() => window.__lightkeeper.getState().flags.hasTrimmer === true, 'chest found the trimmer (step 2)');
  await clearDialogue('chest found lines');
  await goTo('lamp');
  const end = await n4LightAndChoose('1');
  console.log('NIGHT 4 DONE (dark, wary+stay):', JSON.stringify({ ending: end.ending, trust: end.trust, n4GullHelp: end.flags.n4GullHelp, gullShoulder: end.gullShoulder }));
  if (end.ending?.id !== 'dark') throw new Error(`wary gull should force dark, got ${JSON.stringify(end.ending)}`);
  if (end.flags.n4GullHelp !== 'alone' || end.gullShoulder !== false) throw new Error('dark ending state wrong (alone path / gull absent)');
  if (!end.logEntries.slice(-1)[0]?.includes('THE DARK WATER')) throw new Error('final logbook entry (dark-stay variant) missing');
}

/* ================= Human NPCs: Captain Hale & the sailor's stay =================
 * The captain's two visits (state-aware, gating nothing) and the sailor's
 * evening by the stove + his dawn departure into Night 4. The knot gate's two
 * proofs stay where they have always been — the Night 3 letter branch above
 * (the rope fails before the note, succeeds after); nothing here touches it. */
async function seedNightKey(key, night, label) {
  await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__lightkeeper, null, { timeout: 10000 });
  // The predicate is built with the night number baked in as a literal:
  // Playwright serializes waitForFunction predicates into the page, where a
  // closure over this function's `night` parameter would not survive (every
  // existing waitState call in this file uses literals for the same reason).
  const onNight = new Function(`return window.__lightkeeper.getState().night === ${night} && window.__lightkeeper.getState().screen === 'play'`);
  await page.keyboard.press(key);
  await waitState(onNight, `seed (${label})`);
  return clearDialogue(`opening (${label})`);
}
async function hotspotIds() {
  return page.evaluate(async () => {
    const m = await import('/src/scenes.js');
    return m.hotspotsFor(window.__lightkeeper.getState()).map((h) => h.id);
  });
}

/* --- Captain Hale, Night 2: the warning in all three tower states. --- */
async function captainN2(variant, phrase) {
  await seedNightKey('2', 2, `captain n2 ${variant}`);
  if (variant !== 'lens') {
    await page.evaluate((v) => {
      const f = window.__lightkeeper.getState().flags;
      f.lensCracked = false;
      if (v === 'ready') f.windowBroken = false;
    }, variant);
  }
  await goTo('gallery');
  await click(545, 522);
  await waitState(() => window.__lightkeeper.getState().flags.captainSeen === true, `captain scene begins (${variant})`);
  const s = await state();
  const heard = s.dialogue.join('\n');
  console.log(`captain n2 (${variant}):`, JSON.stringify(s.dialogue.slice(0, 4)));
  if (!heard.includes('Petrel') || !heard.includes('worst blow of the year')) throw new Error(`captain warning missing (${variant})`);
  if (!heard.includes(phrase)) throw new Error(`captain variant line missing (${variant}): expected "${phrase}"`);
  if (!s.logEntries.some((e) => e.includes('CAPTAIN') && e.includes('WARNING'))) throw new Error('captain logbook entry missing');
  if (s.trust !== 60) throw new Error(`captain scene must not touch trust, got ${s.trust}`);
  await clearDialogue(`captain scene (${variant})`);
  // Revisited: the short again-lines, and nothing re-recorded.
  const logCount = (await state()).logEntries.length;
  await click(545, 522);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'captain again lines');
  if (!(await state()).dialogue.some((d) => d.includes('My warning stands'))) throw new Error('captain again-lines missing');
  await clearDialogue('captain again lines');
  if ((await state()).logEntries.length !== logCount) throw new Error('captain revisit re-wrote the logbook');
  return s;
}
{
  await captainN2('lens', 'rumour, not a road');
  await captainN2('window', 'sieve is a bucket');
  const ready = await captainN2('ready', 'readier than most ships');
  void ready;
  // Look and Talk on the captain: free, factual, and they spend no move.
  const movesBefore = (await state()).moves;
  await click(942, 776); // Look
  await click(545, 522);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'look captain lines');
  if (!(await state()).dialogue.some((d) => d.includes('Captain Hale of the mail packet'))) throw new Error('captain look line missing');
  await clearDialogue('look captain lines');
  await click(1161, 776); // Talk
  await click(545, 522);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'talk captain lines');
  if (!(await state()).dialogue.some((d) => d.includes('run the mail down this coast'))) throw new Error('captain talk lines missing');
  await clearDialogue('talk captain lines');
  await click(1088, 776); // back to Use
  if ((await state()).moves !== movesBefore) throw new Error('look/talk on the captain spent a move');
  console.log('captain n2: look/talk free, warning logged once');
}

/* --- Captain Hale, Night 4: the return, reading the campaign's deeds. --- */
{
  await seedNightKey('4', 4, 'captain n4');
  await goTo('gallery');
  await click(545, 522);
  await waitState(() => window.__lightkeeper.getState().flags.captainN4Seen === true, 'captain n4 scene begins');
  const s = await state();
  const heard = s.dialogue.join('\n');
  console.log('captain n4:', JSON.stringify(s.dialogue.slice(0, 4)));
  // The fresh seed's sailor rested and left his compass: the compass variant.
  if (!heard.includes('do not part with compasses')) throw new Error('captain n4 compass variant missing');
  if (!heard.includes('Light her true tonight')) throw new Error('captain n4 closing missing');
  if (!s.logEntries.some((e) => e.includes('THE CAPTAIN, AGAIN'))) throw new Error('captain n4 logbook entry missing');
  if (s.flags.endingId !== null || s.trust !== 70) throw new Error('captain n4 scene touched the ending state or trust');
  await clearDialogue('captain n4 scene');
  await click(545, 522);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'captain n4 again lines');
  if (!(await state()).dialogue.some((d) => d.includes('other way round'))) throw new Error('captain n4 again-lines missing');
  await clearDialogue('captain n4 again lines');
  const movesBefore = (await state()).moves;
  await click(1161, 776); // Talk
  await click(545, 522);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'talk captain n4 lines');
  if (!(await state()).dialogue.some((d) => d.includes('berth on the Petrel'))) throw new Error('captain n4 talk lines missing');
  await clearDialogue('talk captain n4 lines');
  await click(1088, 776);
  if ((await state()).moves !== movesBefore) throw new Error('talk with the captain spent a move');
  console.log('captain n4: compass variant, logbook entry, ending state untouched');
}

/* --- The sailor stays the night: the evening by the stove, then dawn. --- */
{
  const seed = await n3Seed('evening');
  await n3Spot(true);
  await n3Gear(false);
  await n3Knot();
  await n3Rescue();
  await n3Treat('1');
  // Settled below: the gallery deck no longer holds him; the cottage does.
  await goTo('gallery');
  if ((await hotspotIds()).includes('sailor')) throw new Error('sailor should have gone below after the letter choice');
  await goTo('cottage');
  if (!(await hotspotIds()).includes('sailor')) throw new Error('sailor should be by the cottage stove');
  const memBefore = (await state()).memoryLines.length;
  const movesBefore = (await state()).moves;
  // The evening begins by Talk — his second talk set — and costs no move.
  await click(1161, 776); // Talk
  await click(450, 557);
  await waitState(() => window.__lightkeeper.getState().flags.sailorStayed === true, 'evening scene begins');
  const ev = await state();
  console.log('sailor evening:', JSON.stringify(ev.dialogue.slice(0, 3)));
  if (!ev.dialogue.some((d) => d.includes('Kellwick'))) throw new Error('evening talk set (home port) missing');
  if (!ev.dialogue.some((d) => d.includes('SHE REMEMBERS EVERY SAVED THING'))) throw new Error('gull guest-verdict line missing');
  if (!ev.logEntries.some((e) => e.includes('A GUEST BY THE STOVE'))) throw new Error('evening logbook entry missing');
  await clearDialogue('evening lines');
  const after = await state();
  if (after.moves !== movesBefore) throw new Error('the evening (via Talk) spent a move');
  if (after.memoryLines.length !== memBefore + 1 || !after.memoryLines.some((t) => t.includes('EVERY SAVED THING'))) {
    throw new Error('the gull’s guest remembrance was not recorded exactly once');
  }
  // Use on him now: the resting lines, no second evening, no second entry.
  const logCount = after.logEntries.length;
  await click(1088, 776); // back to Use
  await click(450, 557);
  await waitState(() => window.__lightkeeper.getState().dialogue.length > 0, 'sailor resting lines');
  if (!(await state()).dialogue.some((d) => d.includes('warmer than any berth'))) throw new Error('sailor resting lines missing');
  await clearDialogue('sailor resting lines');
  if ((await state()).logEntries.length !== logCount) throw new Error('resting revisit re-wrote the logbook');
  // Finish the night; the card carries the stay into Night 4's dawn.
  const done = await n3Finish('evening');
  console.log('NIGHT 3 DONE (evening):', JSON.stringify({ trust: done.trust, sailorStayed: done.flags.sailorStayed }));
  await click(640, 484);
  await waitState(() => window.__lightkeeper.getState().night === 4 && window.__lightkeeper.getState().screen === 'play', 'night 4 dawn seed');
  const dawn = await state();
  console.log('night 4 dawn:', JSON.stringify({ location: dawn.location, dialogue: dawn.dialogue.slice(0, 2) }));
  if (dawn.location !== 'cottage' || dawn.flags.sailorStayed !== true || dawn.flags.sailorDeparted !== false) throw new Error('night 4 should open in the cottage with the guest');
  if (!dawn.dialogue.some((d) => d.includes('morning boat'))) throw new Error('morning conversation missing at dawn');
  if (!dawn.dialogue.some((d) => d.includes('Notes on stairs'))) throw new Error('morning knot recollection (hint only) missing');
  if (dawn.flags.knowsKnot) throw new Error('the morning talk must not teach the knot — the gate stays Night 3’s');
  await clearDialogue('morning + opening lines', 18);
  const begun = await state();
  if (begun.flags.sailorDeparted !== true || begun.flags.sailorMorning !== true) throw new Error('the sailor did not depart on the morning boat');
  if (begun.location !== 'lamp') throw new Error('after the departure the keeper should be in the lamp room');
  if (!begun.logEntries.some((e) => e.includes('THE SAILOR DEPARTED'))) throw new Error('departure logbook entry missing');
  // And the last night's chain starts exactly as it always has.
  await click(640, 258);
  await waitState(() => window.__lightkeeper.getState().flags.n4LampChecked === true, 'wick examined after dawn');
  await clearDialogue('wick lines after dawn');
  console.log('sailor stay: evening + dawn departure verified, night 4 chain intact');
}

/* --- The ending matrix, unit-asserted at its boundaries. --- */
{
  const matrix = await page.evaluate(async () => {
    const m = await import('/src/nights.js');
    const run = (trust, flags) => m.computeEndingId({ trust, flags: { gullWaryN4: false, letterRead: false, stayChoice: null, ...flags } });
    return {
      enduresEdge: run(70, { letterRead: true, stayChoice: 'stay' }),
      belowTrust: run(69, { letterRead: true, stayChoice: 'stay' }),
      waryOverrides: run(90, { letterRead: true, stayChoice: 'stay', gullWaryN4: true }),
      lowTrust: run(49, { letterRead: true, stayChoice: 'stay' }),
      noLetterStay: run(90, { letterRead: false, stayChoice: 'stay' }),
      letterGo: run(90, { letterRead: true, stayChoice: 'go' }),
      total: (await import('/src/dialogue.js')).MEMORY_LINE_TOTAL,
    };
  });
  console.log('ending matrix:', JSON.stringify(matrix));
  if (matrix.enduresEdge !== 'endures') throw new Error('matrix: trust 70 + letter + stay should endure');
  if (matrix.belowTrust !== 'remembers') throw new Error('matrix: trust 69 + letter + stay should be remembers');
  if (matrix.waryOverrides !== 'dark') throw new Error('matrix: gullWaryN4 should override trust 90');
  if (matrix.lowTrust !== 'dark') throw new Error('matrix: trust 49 should be dark');
  if (matrix.noLetterStay !== 'remembers' || matrix.letterGo !== 'remembers') throw new Error('matrix: no-letter stay / letter go should be remembers');
  if (matrix.total !== 23) throw new Error(`MEMORY_LINE_TOTAL should be 23, got ${matrix.total}`);
}

/* --- Screenshot stagings: deterministic (same name, same frame, twice). --- */
{
  const { createHash } = await import('node:crypto');
  for (const name of ['title', 'play', 'key', 'end', 'storm', 'nights', 'wreck', 'finale', 'cottage', 'lensstorm']) {
    const hashes = [];
    for (let i = 0; i < 2; i += 1) {
      await page.goto(`http://127.0.0.1:${port}/index.html?shot=${name}&seed=1`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 60000 });
      const shot = await page.screenshot({ type: 'png' });
      hashes.push(createHash('sha256').update(shot).digest('hex').slice(0, 16));
    }
    console.log(`shot ${name}: ${hashes[0]} vs ${hashes[1]}`);
    if (hashes[0] !== hashes[1]) throw new Error(`shot '${name}' is not deterministic`);
  }
}

if (errors.length > 0) throw new Error(`page errors: ${errors.join(' | ')}`);
console.log('PLAYTEST PASSED — night 1 unchanged (8 moves), verb bar (look/talk/failed-take free, menu opens/closes), night 2 both paths (now ending on the night 3 card), night 3 letter/rest/fish-kept branches, night 4 endures (campaign) / remembers (fresh, go) / dark (wary, alone search), ending matrix boundaries, night-select, choices, captain n2 all three tower states + captain n4 compass variant (look/talk free, logbook once, ending state untouched), sailor evening by the stove (via talk, one gull remembrance) + dawn departure into a clean night 4, deterministic shots (incl. nights/wreck/finale/cottage/lensstorm); no page errors');
await browser.close();
server.close();
