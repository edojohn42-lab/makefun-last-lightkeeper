// The lamp room: one scene, three glinting hotspots, the gull, and the puzzle chain the
// story is built from — feed the gull, it remembers and fetches the brass key, the key
// opens the stores hatch, the oil inside relights the great lamp before the mail ship
// arrives. Every action answers at once: the keeper walks to what you clicked, then it
// happens. Nothing here is solved by trying every combination; each step follows from
// what the logbook and the gull have told you.

import { GULL, KEEPER } from './config.js';
import {
  ENDING_LINES, GULL_FED_LINES, GULL_FETCH_LINES, GULL_FRIEND_LINES, GULL_LOYAL_LINES,
  GULL_WARY_LINES, HATCH_LOCKED_LINES, HATCH_OPEN_LINES, KEY_TAKEN_LINES, LAMP_COLD_LINES,
  LAMP_OIL_LINES, OIL_TAKEN_LINES, OPENING_LINES,
} from './dialogue.js';
import { ITEM_KEY, ITEM_OIL, ITEM_SARDINES, addItem, createInventory, hasItem } from './inventory.js';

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
  };
}

/** The keeper's current errand, in plain words, shown at the top of the scene. */
export function objectiveText(state) {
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
  const list = [
    { id: HOTSPOT_LAMP, label: state.lampLit ? 'Great Lamp — burning' : 'Great Lamp', x: 548, y: 56, w: 184, h: 190, walkTo: 640 },
    { id: HOTSPOT_LOGBOOK, label: 'Ship’s Logbook', x: 148, y: 292, w: 100, h: 70, walkTo: 300 },
    { id: HOTSPOT_HATCH, label: state.hatchOpen ? 'Open Stores Hatch' : 'Iron Hatch — locked', x: 1000, y: 356, w: 240, h: 76, walkTo: 1120 },
    { id: HOTSPOT_GULL, label: 'The Gull', x: 852, y: 248, w: 164, h: 132, walkTo: 800 },
  ];
  if (state.keyOnRail) {
    list.push({ id: HOTSPOT_KEY, label: 'Brass Key', x: 892, y: 312, w: 92, h: 56, walkTo: 900 });
  }
  if (state.hatchOpen && !hasItem(state.inventory, ITEM_OIL)) {
    list.push({ id: HOTSPOT_OIL, label: 'Oil Can', x: 956, y: 360, w: 64, h: 66, walkTo: 1000 });
  }
  return list;
}

/** Where each hotspot's golden glint sparkles. */
export function glintFor(id) {
  if (id === HOTSPOT_LAMP) return { x: 640, y: 66 };
  if (id === HOTSPOT_LOGBOOK) return { x: 198, y: 296 };
  if (id === HOTSPOT_HATCH) return { x: 1120, y: 366 };
  if (id === HOTSPOT_GULL) return { x: 936, y: 254 };
  if (id === HOTSPOT_KEY) return { x: 938, y: 318 };
  return { x: 988, y: 366 };
}

function queueDialogue(state, lines) {
  state.dialogue = state.dialogue.concat(lines);
}

function countMove(state) {
  state.moves += 1;
}

/** The keeper reaches what was clicked; the action itself runs now. */
export function useHotspot(state, id) {
  if (state.gullFlight || state.dialogue.length > 0 || state.logOpen) return;
  countMove(state);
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

/** Runs once the current dialogue finishes: the lamp ignites, or the gull flies for the key. */
export function runPendingAction(state) {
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
    state.screen = 'end';
    if (state.bestMoves === 0 || state.moves < state.bestMoves) state.bestMoves = state.moves;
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
    return { x: 940 + k * 320, y: 280 - k * 140, key: false };
  }
  const k = Math.min(flight.t / 1.3, 1);
  return { x: 1260 - k * 330, y: 140 + k * 160, key: true };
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
