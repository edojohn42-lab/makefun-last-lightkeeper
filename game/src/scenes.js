// The lamp room: one scene, three glinting hotspots, the gull, and the puzzle chain the
// story is built from — feed the gull, it remembers and fetches the brass key, the key
// opens the stores hatch, the oil inside relights the great lamp before the mail ship
// arrives. Every action answers at once: the keeper walks to what you clicked, then it
// happens. Nothing here is solved by trying every combination; each step follows from
// what the logbook and the gull have told you.

import { GULL, KEEPER } from './config.js';
import {
  CANT_TAKE_LINES, ENDING_LINES, GULL_FED_LINES, GULL_FETCH_LINES, GULL_FRIEND_LINES,
  GULL_LOYAL_LINES, GULL_WARY_LINES, HATCH_LOCKED_LINES, HATCH_OPEN_LINES, KEY_TAKEN_LINES,
  LAMP_COLD_LINES, LAMP_OIL_LINES, LOOK_FALLBACK_LINES, LOOK_LAMP_COLD_LINES,
  LOOK_LAMP_LIT_LINES, LOOK_LINES, OIL_TAKEN_LINES, OPENING_LINES, TALK_FALLBACK_LINES,
} from './dialogue.js';
import { ITEM_KEY, ITEM_OIL, ITEM_SARDINES, addItem, createInventory, hasItem } from './inventory.js';
import { CHOICE_LAYOUT } from './config.js';
import {
  LOC_LAMP, NIGHT_GLINTS, finishNight, hotspotsForNight, isTakeableNight, lookAtNight,
  objectiveForNight, runPendingNight, seedNight, talkToNight, useHotspotNight, adjustTrust,
} from './nights.js';

export const HOTSPOT_LAMP = 'lamp';
export const HOTSPOT_LOGBOOK = 'logbook';
export const HOTSPOT_HATCH = 'hatch';
export const HOTSPOT_GULL = 'gull';
export const HOTSPOT_KEY = 'key';
export const HOTSPOT_OIL = 'oil';

/** A fresh night: the lamp is cold, the key is missing, the gull is wary. */
export function createGameState() {
  return {
    screen: 'title',
    // Verb bar (see useHotspot): 'use' is the classic default and keeps every
    // existing behaviour; the UI sets menuOpen/settingsOpen for its overlays.
    verb: 'use',
    menuOpen: false,
    settingsOpen: false,
    inventory: createInventory(),
    fedGull: false,
    keyOnRail: false,
    keyTaken: false,
    hatchOpen: false,
    lampLit: false,
    logRead: false,
    logOpen: false,
    dialogue: [],
    gullFlight: null,
    gullShoulder: false,
    keeperX: KEEPER.homeX,
    keeperTargetX: KEEPER.homeX,
    walking: false,
    walkPhase: 0,
    moves: 0,
    startedAt: 0,
    finishedAt: 0,
    bestMoves: 0,
    hover: null,
    pendingAction: null,
    // Campaign fields (see nights.js). Night 1's own fields above are untouched;
    // these only accumulate around it.
    night: 1,
    location: LOC_LAMP,
    trust: 30,
    flags: {},
    logEntries: [],
    memoryLines: [],
    nightsDone: [],
    bestByNight: {},
    campaignMoves: 0,
    nextNight: 0,
  };
}

/** The keeper's current errand, in plain words, shown at the top of the scene. */
export function objectiveText(state) {
  if (state.night >= 2 || state.location !== LOC_LAMP) return objectiveForNight(state);
  if (state.lampLit) return 'THE LIGHT BURNS — THE MAIL SHIP IS SAFE';
  if (state.hatchOpen && !hasItem(state.inventory, ITEM_OIL)) return 'TAKE THE OIL CAN FROM THE HATCH';
  if (state.hatchOpen) return 'FILL THE GREAT LAMP WITH OIL';
  if (state.keyTaken) return 'UNLOCK THE STORES HATCH WITH THE BRASS KEY';
  if (state.keyOnRail) return 'TAKE THE BRASS KEY FROM THE RAIL';
  if (state.fedGull) return 'THE GULL IS FETCHING SOMETHING BRASS…';
  if (state.logRead) return 'FEED THE GULL — SHE LIKES SARDINES';
  return 'READ THE SHIP’S LOGBOOK';
}

/**
 * The clickable things in the scene right now, each with its hit box, its action label
 * (shown on hover) and where the keeper walks to use it. The three judged hotspots —
 * lamp, logbook, hatch — are always here; the gull, the key and the oil can appear as
 * the story earns them.
 */
export function hotspotsFor(state) {
  if (state.night >= 2 || state.location !== LOC_LAMP) return hotspotsForNight(state);
  const list = [
    { id: HOTSPOT_LAMP, label: state.lampLit ? 'Great Lamp — burning' : 'Great Lamp', x: 548, y: 98, w: 184, h: 331, walkTo: 640 },
    { id: HOTSPOT_LOGBOOK, label: 'Ship’s Logbook', x: 48, y: 470, w: 160, h: 117, walkTo: 220 },
    { id: HOTSPOT_HATCH, label: state.hatchOpen ? 'Open Stores Hatch' : 'Iron Hatch — locked', x: 1000, y: 620, w: 240, h: 132, walkTo: 1120 },
    { id: HOTSPOT_GULL, label: 'The Gull', x: 852, y: 432, w: 164, h: 230, walkTo: 800 },
  ];
  if (state.keyOnRail) {
    list.push({ id: HOTSPOT_KEY, label: 'Brass Key', x: 892, y: 543, w: 92, h: 97, walkTo: 900 });
  }
  if (state.hatchOpen && !hasItem(state.inventory, ITEM_OIL)) {
    list.push({ id: HOTSPOT_OIL, label: 'Oil Can', x: 956, y: 626, w: 64, h: 115, walkTo: 1000 });
  }
  return list;
}

/** Where each hotspot's golden glint sparkles. */
export function glintFor(id) {
  if (NIGHT_GLINTS[id]) return NIGHT_GLINTS[id];
  if (id === HOTSPOT_LAMP) return { x: 640, y: 115 };
  if (id === HOTSPOT_LOGBOOK) return { x: 128, y: 482 };
  if (id === HOTSPOT_HATCH) return { x: 1120, y: 637 };
  if (id === HOTSPOT_GULL) return { x: 936, y: 442 };
  if (id === HOTSPOT_KEY) return { x: 938, y: 553 };
  return { x: 988, y: 637 };
}

function queueDialogue(state, lines) {
  for (const line of lines) {
    if (line.memory && Array.isArray(state.memoryLines) && !state.memoryLines.includes(line.text)) {
      state.memoryLines.push(line.text);
    }
  }
  state.dialogue = state.dialogue.concat(lines);
}

/* ---- Branching choices ---------------------------------------------------------
 * A dialogue entry may carry `choice: [{ label, apply?, goto? }]` instead of being a
 * plain line. When it reaches the front of state.dialogue, render.js draws one button
 * per option inside the dialogue panel (layout: config.CHOICE_LAYOUT) and engine.js
 * routes clicks / keys 1–2 to applyChoice(state, index) instead of advancing.
 * - apply(state): a function run when the option is picked; may return { sound }.
 * - goto: an array of dialogue lines queued right after the pick.
 * queueChoice(state, promptLines, options) is the convenience form Nights 3–4 use. */
export function choiceRects(count) {
  const { x, w, btnY, btnH, btnInset, btnGap } = CHOICE_LAYOUT;
  const bw = (w - btnInset * 2 - btnGap * (count - 1)) / count;
  return Array.from({ length: count }, (_, i) => ({ x: x + btnInset + i * (bw + btnGap), y: btnY, w: bw, h: btnH }));
}

export function currentChoice(state) {
  const front = state.dialogue[0];
  return front && Array.isArray(front.choice) ? front : null;
}

export function queueChoice(state, promptLines, options) {
  queueDialogue(state, promptLines);
  state.dialogue.push({ speaker: 'KEEPER', text: 'What should I do?', choice: options });
}

export function applyChoice(state, index) {
  const front = currentChoice(state);
  if (!front) return null;
  const option = front.choice[index];
  if (!option) return null;
  state.dialogue.shift();
  countMove(state);
  let event = null;
  if (typeof option.apply === 'function') event = option.apply(state) || null;
  if (Array.isArray(option.goto)) queueDialogue(state, option.goto);
  return event || { sound: 'click' };
}

function countMove(state) {
  state.moves += 1;
}

/* ---- Verb bar ------------------------------------------------------------------
 * state.verb is set by the UI ('look' | 'take' | 'use' | 'talk', default 'use').
 * Look, Talk and a failed Take are free: they only queue dialogue — they never
 * count a move and never touch a flag, an item or trust. A successful Take and
 * every Use run the original path below, byte for byte. On later nights (or
 * outside the lamp room) the three helpers delegate to nights.js. */

export function lookAt(state, id) {
  if (state.night >= 2 || state.location !== LOC_LAMP) return lookAtNight(state, id);
  if (id === HOTSPOT_LAMP) {
    queueDialogue(state, state.lampLit ? LOOK_LAMP_LIT_LINES : LOOK_LAMP_COLD_LINES);
    return { sound: 'talk' };
  }
  queueDialogue(state, LOOK_LINES[id] ?? LOOK_FALLBACK_LINES);
  return { sound: 'talk' };
}

export function talkTo(state, id) {
  if (state.night >= 2 || state.location !== LOC_LAMP) return talkToNight(state, id);
  if (id === HOTSPOT_GULL) {
    // Pure conversation only: no feeding, no flight, no state change — the
    // sardines and the fetch stay on the Use path in useGull below.
    if (!state.fedGull) queueDialogue(state, GULL_WARY_LINES);
    else if (!state.keyTaken) queueDialogue(state, GULL_FRIEND_LINES);
    else queueDialogue(state, GULL_LOYAL_LINES);
    return { sound: 'talk' };
  }
  queueDialogue(state, TALK_FALLBACK_LINES);
  return { sound: 'talk' };
}

export function isTakeable(state, id) {
  if (state.night >= 2 || state.location !== LOC_LAMP) return isTakeableNight(state, id);
  return id === HOTSPOT_KEY || id === HOTSPOT_OIL;
}

/** The keeper reaches what was clicked; the action itself runs now. */
export function useHotspot(state, id) {
  if (state.gullFlight || state.dialogue.length > 0 || state.logOpen) return;
  // Verb dispatch: after the guards, before any move is counted. Look and Talk
  // return here with dialogue only; Take falls through to the Use path only
  // for things that can actually be picked up.
  if (state.verb === 'look') return lookAt(state, id);
  if (state.verb === 'talk') return talkTo(state, id);
  if (state.verb === 'take' && !isTakeable(state, id)) {
    queueDialogue(state, CANT_TAKE_LINES);
    return { sound: 'talk' };
  }
  countMove(state);
  if (state.night >= 2 || state.location !== LOC_LAMP) {
    // Campaign moves are totalled per finished night, in nights.finishNight.
    return useHotspotNight(state, id);
  }
  if (id === HOTSPOT_LAMP) return useLamp(state);
  if (id === HOTSPOT_LOGBOOK) return useLogbook(state);
  if (id === HOTSPOT_HATCH) return useHatch(state);
  if (id === HOTSPOT_GULL) return useGull(state);
  if (id === HOTSPOT_KEY) return takeKey(state);
  if (id === HOTSPOT_OIL) return takeOil(state);
  return null;
}

function useLamp(state) {
  if (state.lampLit) {
    queueDialogue(state, [{ speaker: 'KEEPER', text: 'Look at her burn. Every ship for twenty miles can see us now.' }]);
    return { sound: 'talk' };
  }
  if (hasItem(state.inventory, ITEM_OIL)) {
    queueDialogue(state, LAMP_OIL_LINES);
    state.pendingAction = 'relight';
    return { sound: 'talk' };
  }
  queueDialogue(state, LAMP_COLD_LINES);
  return { sound: 'talk' };
}

function useLogbook(state) {
  state.logOpen = true;
  state.logRead = true;
  return { sound: 'page' };
}

function useHatch(state) {
  if (state.hatchOpen) {
    queueDialogue(state, [{ speaker: 'KEEPER', text: 'The stores hatch stands open. The oil is right there.' }]);
    return { sound: 'talk' };
  }
  if (hasItem(state.inventory, ITEM_KEY)) {
    state.hatchOpen = true;
    queueDialogue(state, HATCH_OPEN_LINES);
    return { sound: 'unlock' };
  }
  queueDialogue(state, HATCH_LOCKED_LINES);
  return { sound: 'locked' };
}

function useGull(state) {
  if (!state.fedGull) {
    if (!hasItem(state.inventory, ITEM_SARDINES)) {
      queueDialogue(state, GULL_WARY_LINES);
      return { sound: 'talk' };
    }
    state.fedGull = true;
    queueDialogue(state, GULL_FED_LINES);
    state.pendingAction = 'gullFetch';
    return { sound: 'gull' };
  }
  if (!state.keyTaken) {
    queueDialogue(state, GULL_FRIEND_LINES);
    return { sound: 'gull' };
  }
  queueDialogue(state, GULL_LOYAL_LINES);
  return { sound: 'gull' };
}

function takeKey(state) {
  state.keyOnRail = false;
  state.keyTaken = true;
  state.gullShoulder = true;
  addItem(state.inventory, ITEM_KEY);
  queueDialogue(state, KEY_TAKEN_LINES);
  return { sound: 'pickup' };
}

function takeOil(state) {
  addItem(state.inventory, ITEM_OIL);
  queueDialogue(state, OIL_TAKEN_LINES);
  return { sound: 'pickup' };
}

/** Night 1 is done: record it in the campaign, then show the Night 2 card. */
function completeNight1(state) {
  if (state.fedGull) {
    adjustTrust(state, 30, 'fed the gull sardines on Night 1');
    state.flags.gullFedN1 = true;
    if (!state.logEntries.includes('Night 1 — I gave her sardines, and she remembered me. A gull never forgets a kindness.')) {
      state.logEntries.push('Night 1 — I gave her sardines, and she remembered me. A gull never forgets a kindness.');
    }
  }
  if (state.keyTaken) adjustTrust(state, 10, 'the gull fetched the brass key and stayed loyal');
  if (!state.logEntries.includes('Night 1, later — THE LIGHT WAS LIT. The mail ship passed safe, and the gull slept on my shoulder.')) {
    state.logEntries.push('Night 1, later — THE LIGHT WAS LIT. The mail ship passed safe, and the gull slept on my shoulder.');
  }
  finishNight(state, 1);
  state.nextNight = 2;
  state.screen = 'nightcard';
}

/** Runs once the current dialogue finishes: the lamp ignites, or the gull flies for the key. */
export function runPendingAction(state) {
  if (typeof state.pendingAction === 'string' && /^n\d/.test(state.pendingAction)) {
    return runPendingNight(state);
  }
  if (state.pendingAction === 'relight') {
    state.pendingAction = null;
    state.lampLit = true;
    state.finishedAt = Date.now();
    queueDialogue(state, ENDING_LINES);
    state.pendingAction = 'ending';
    return { sound: 'ignite' };
  }
  if (state.pendingAction === 'gullFetch') {
    state.pendingAction = null;
    state.gullFlight = { phase: 'out', t: 0 };
    queueDialogue(state, GULL_FETCH_LINES);
    return { sound: 'gull' };
  }
  if (state.pendingAction === 'ending') {
    state.pendingAction = null;
    if (state.bestMoves === 0 || state.moves < state.bestMoves) state.bestMoves = state.moves;
    // More nights remain in the campaign: Night 1 now hands over to Night 2's card
    // instead of the old end screen (which returns after the final night).
    if (state.night === 1) {
      completeNight1(state);
      return { sound: 'horn' };
    }
    state.screen = 'end';
    return { sound: 'horn' };
  }
  return null;
}

/** The gull's fetch flight: out over the water, back with the key, drop it on the rail. */
export function stepGullFlight(state, dt) {
  const flight = state.gullFlight;
  if (!flight) return;
  flight.t += dt;
  if (flight.phase === 'out' && flight.t >= 1.1) {
    flight.phase = 'back';
    flight.t = 0;
  } else if (flight.phase === 'back' && flight.t >= 1.3) {
    state.gullFlight = null;
    state.keyOnRail = true;
  }
}

/** Where the gull is drawn while it flies: out to the right and up, then back low. */
export function gullFlightPos(state) {
  const flight = state.gullFlight;
  if (!flight) return null;
  if (flight.phase === 'out') {
    const k = Math.min(flight.t / 1.1, 1);
    return { x: 940 + k * 320, y: 487 - k * 244, key: false };
  }
  const k = Math.min(flight.t / 1.3, 1);
  return { x: 1260 - k * 330, y: 244 + k * 278, key: true };
}

/** The keeper walks toward his target; returns true while he is still walking. */
export function stepKeeper(state, dt) {
  const dx = state.keeperTargetX - state.keeperX;
  if (Math.abs(dx) < 4) {
    state.keeperX = state.keeperTargetX;
    state.walking = false;
    return false;
  }
  state.walking = true;
  state.walkPhase += dt * 9;
  state.keeperX += Math.sign(dx) * Math.min(Math.abs(dx), KEEPER.speed * dt);
  return true;
}

/** Start a fresh night from the title screen. */
export function beginGame(state) {
  const fresh = createGameState();
  fresh.screen = 'play';
  fresh.startedAt = Date.now();
  fresh.bestMoves = state.bestMoves;
  fresh.dialogue = OPENING_LINES.slice();
  return fresh;
}

/**
 * Start `night` as a playable state, carrying the campaign record (nights done, best
 * per night, trust, memory lines, logbook) over from `state`. With { fresh: true }
 * (night-select) the night seeds its own sensible carry — see nights.seedNight.
 */
export function beginNight(state, night, { fresh = false } = {}) {
  const next = createGameState();
  next.bestMoves = state.bestMoves;
  next.nightsDone = (state.nightsDone ?? []).slice();
  next.bestByNight = { ...(state.bestByNight ?? {}) };
  next.campaignMoves = state.campaignMoves ?? 0;
  next.trust = state.trust ?? 30;
  next.memoryLines = (state.memoryLines ?? []).slice();
  next.logEntries = (state.logEntries ?? []).slice();
  next.flags = { ...(state.flags ?? {}) };
  if (!fresh && state.inventory) {
    next.inventory.items = state.inventory.items.slice();
    next.inventory.selected = null;
  }
  return seedNight(next, night, { fresh });
}
