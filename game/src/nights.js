// Nights 2–4 and the campaign that carries them: locations, trust, persistence and the
// per-night story logic. scenes.js keeps Night 1 exactly as it was and dispatches here
// whenever state.night >= 2 or the keeper leaves the lamp room.
//
// INTERFACES for later builders (Nights 3–4):
// - LOCATIONS: id -> { name, entryX } — entryX is where the keeper appears on arrival.
// - hotspotsForNight(state): the hotspot list for state.location on nights >= 2. Each
//   hotspot is { id, label, x, y, w, h, walkTo } like Night 1's; an EXIT hotspot also
//   carries `exitTo: '<locationId>'` and is handled generically by useHotspotNight.
// - objectiveForNight(state): the objective banner text for nights >= 2.
// - useHotspotNight(state, id): runs one hotspot; returns { sound } or null, like Night 1.
// - runPendingNight(state): resolves state.pendingAction values prefixed 'n2' (later
//   nights: add your own prefix and branch here). scenes.runPendingAction delegates.
// - seedNight(state, night, { fresh }): builds a playable state for that night.
//   `fresh` = started from night-select (seed sensible carry); otherwise the state is
//   the previous night's finished state and its trust/inventory carry over.
// - Trust: adjustTrust(state, delta, reason) clamps 0–100 and logs the reason into
//   state.flags.trustLog; trustAtLeast(state, n) is the gate helper.
// - Logbook: push full entry texts into state.logEntries (dialogue.logbookText appends
//   them); memory lines are recorded automatically by queueDialogue below whenever a
//   line carries memory: true — state.memoryLines holds their texts, in order.
// - Choices: queueChoice(state, promptLines, options) — see scenes.js; options are
//   { label, apply?: (state)=>{sound}|null, goto?: lines[] }.

import { CAMPAIGN_KEY, KEEPER } from './config.js';
import {
  N2_AID_LINES, N2_BELL_LINES, N2_CAPTAIN_AGAIN_LINES, N2_CAPTAIN_CLOSE_LINES,
  N2_CAPTAIN_LENS_LINES, N2_CAPTAIN_OPEN_LINES, N2_CAPTAIN_READY_LINES,
  N2_CAPTAIN_WINDOW_LINES, N2_CHEST_NAILS_LINES, N2_CLOTH_TAKEN_LINES, N2_ENDING_LINES,
  N2_FISH_TAKEN_LINES, N2_LENS_CRACKED_LINES, N2_LENS_REMINDER_LINES, N2_LENS_SWAP_LINES,
  N2_LENS_TAKEN_LINES, N2_LOG_ENTRIES, N2_NEST_EMPTY_LINES, N2_NEST_GIFT_LINES,
  N2_NEST_TRADE_LINES, N2_NOTE_LINES, N2_OPENING_LINES, N2_PHOTO_LINES, N2_RAIL_LINES,
  N2_SHELF_LOCKED_LINES, N2_SHELF_UNLOCK_LINES, N2_STORM_LIGHT_LINES, N2_TELESCOPE_LINES,
  N2_WINDOW_NEED_LINES, N2_WINDOW_PATCHED_LINES, CAPTAIN_TALK_LINES,
} from './dialogue.js';
import {
  N3_ENDING_LETTER_LINES, N3_ENDING_REST_LINES, N3_FISH_TAKEN_LINES, N3_GULL_APPROVES_LINES,
  N3_GULL_EARLY_LINES, N3_GULL_FED_LINES, N3_GULL_GAVE_LINES, N3_GULL_HINT_LINES,
  N3_GULL_HUNGRY_LINES, N3_GULL_KEPT_LINES, N3_GULL_WARY_LINES, N3_KNOT_KNOWN_LINES,
  N3_KNOT_LINES, N3_LAMP_EARLY_LINES, N3_LETTER_LINES, N3_LETTER_PROMPT_LINES, N3_LIGHT_LINES,
  N3_LOG_ENTRIES, N3_OPENING_LINES, N3_PHOTO_LETTER_LINES, N3_PHOTO_RECOGNISE_LINES,
  N3_RAIL_NEED_LINES, N3_RESCUE_LINES, N3_REST_LINES, N3_ROPE_FAIL_LINES, N3_ROPE_LINES,
  N3_SAILOR_EVENING_AGAIN_LINES, N3_SAILOR_EVENING_LINES, N3_SAILOR_GRATEFUL_LINES,
  N3_SAILOR_RESTING_LINES, N3_SAILOR_STORY_LINES, N3_TREAT_LINES,
  N3_TREAT_NEED_LINES, N3_WRECK_AFTER_LINES, N3_WRECK_LINES,
} from './dialogue.js';
import {
  N4_CAPTAIN_AGAIN_LINES, N4_CAPTAIN_BASE_LINES, N4_CAPTAIN_CLOSE_LINES,
  N4_CAPTAIN_COMPASS_LINES, N4_CAPTAIN_LETTER_LINES, N4_CAPTAIN_OPEN_LINES,
  N4_CHEST_DONE_LINES, N4_CHEST_FOUND_LINES, N4_CHEST_SEARCH_LINES, N4_CHOICE_PROMPT_LINES,
  N4_ENDING_DARK_GO_LINES, N4_ENDING_DARK_STAY_LINES, N4_ENDING_ENDURES_LINES,
  N4_ENDING_REMEMBERS_GO_LINES, N4_ENDING_REMEMBERS_STAY_LINES, N4_FINAL_LOG_ENTRIES,
  N4_GULL_ABSENT_LINES, N4_GULL_EARLY_LINES, N4_GULL_FETCH_LINES, N4_GULL_LOYAL_LINES,
  N4_GULL_RETURN_LINES, N4_HATCH_OIL_LINES, N4_LAMP_REMINDER_LINES, N4_LAMP_WICK_LINES,
  N4_LOG_ENTRIES, N4_OIL_LINES, N4_OPENING_LINES, N4_SAILOR_MORNING_LINES, N4_SHIP_LINES,
  N4_TRIM_LINES, CAPTAIN_TALK_N4_LINES,
} from './dialogue.js';
import {
  GULL_FRIEND_LINES, LOOK_EXIT_LINES, LOOK_FALLBACK_LINES, LOOK_LAMP_COLD_LINES,
  LOOK_LAMP_LIT_LINES, LOOK_LINES, LOOK_LINES_NIGHT, N3_GULL_TALK_LINES,
  N4_GULL_TALK_LINES, SAILOR_TALK_LINES, TALK_FALLBACK_LINES,
} from './dialogue.js';
import {
  ITEM_AID, ITEM_CLOTH, ITEM_COMPASS, ITEM_FISH, ITEM_KEY, ITEM_LENS, ITEM_NAILS, ITEM_OIL,
  ITEM_PHOTO, ITEM_ROPE, ITEM_SARDINES, addItem, hasItem, removeItem,
} from './inventory.js';

export const LOC_LAMP = 'lamp';
export const LOC_GALLERY = 'gallery';
export const LOC_STAIR = 'stair';
export const LOC_COTTAGE = 'cottage';

export const LOCATIONS = {
  [LOC_LAMP]: { name: 'Lamp Room', entryX: 452 },
  [LOC_GALLERY]: { name: 'Outer Gallery', entryX: 240 },
  [LOC_STAIR]: { name: 'Spiral Stair', entryX: 640 },
  [LOC_COTTAGE]: { name: "Keeper's Cottage", entryX: 300 },
};

/** Night titles, shown on the night card between nights. */
export const NIGHT_TITLES = {
  1: 'The Light Is Lit',
  2: 'The Storm Glass',
  3: 'The Wreck',
  4: 'The Last Night',
};

/* ---- Trust -------------------------------------------------------------------- */

/** Move the gull's trust, clamped 0–100. `reason` is kept for the logbook/gallery. */
export function adjustTrust(state, delta, reason) {
  state.trust = Math.max(0, Math.min(100, (state.trust ?? 30) + delta));
  if (!Array.isArray(state.flags.trustLog)) state.flags.trustLog = [];
  state.flags.trustLog.push(`${delta >= 0 ? '+' : ''}${delta} ${reason} (trust ${state.trust})`);
  return state.trust;
}

export function trustAtLeast(state, n) {
  return (state.trust ?? 0) >= n;
}

/* ---- Persistence ---------------------------------------------------------------- */

/** The saved campaign record, or null. Guarded: storage may be unavailable. */
export function loadCampaign() {
  try {
    const raw = globalThis.localStorage?.getItem(CAMPAIGN_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Persist the campaign-level record from a live state. */
export function saveCampaign(state) {
  try {
    globalThis.localStorage?.setItem(CAMPAIGN_KEY, JSON.stringify({
      nightsDone: state.nightsDone ?? [],
      bestByNight: state.bestByNight ?? {},
      trust: state.trust ?? 30,
      memoryLines: state.memoryLines ?? [],
    }));
  } catch {
    // Private windows etc: the campaign then lasts this visit only.
  }
}

/** Nights the title screen may offer: Night 1, plus one past the furthest finished. */
export function unlockedNights(state) {
  const done = state?.nightsDone ?? loadCampaign()?.nightsDone ?? [];
  const max = done.length ? Math.max(...done) : 0;
  return Math.min(4, max + 1);
}

/* ---- Shared helpers ------------------------------------------------------------- */

/** Queue dialogue, recording any memory:true line into state.memoryLines (once). */
export function queueDialogue(state, lines) {
  for (const line of lines) {
    if (line.memory && Array.isArray(state.memoryLines) && !state.memoryLines.includes(line.text)) {
      state.memoryLines.push(line.text);
    }
  }
  state.dialogue = state.dialogue.concat(lines);
}

/** Append a logbook entry text once (keyed by its full text). */
export function addLogEntry(state, text) {
  if (Array.isArray(state.logEntries) && !state.logEntries.includes(text)) state.logEntries.push(text);
}

/* ---- Night seeding ---------------------------------------------------------------- */

/**
 * Build the playable state for `night` out of `base` (campaign fields preserved).
 * Night 2 seeding: storm flags on, cracked lens, broken gallery window; the oil can
 * is guaranteed in the inventory (the lamp still needs oil to light, as in Night 1).
 */
export function seedNight(base, night, { fresh = false } = {}) {
  const s = base;
  s.night = night;
  s.location = LOC_LAMP;
  s.screen = 'play';
  s.startedAt = Date.now();
  s.moves = 0;
  s.dialogue = [];
  s.logOpen = false;
  s.gullFlight = null;
  s.pendingAction = null;
  s.pendingHotspot = null;
  s.keeperX = KEEPER.homeX;
  s.keeperTargetX = KEEPER.homeX;
  // Per-night puzzle fields reset (Night 1's own flags included, so its objective
  // logic can never leak into a later night — dispatch is by state.night anyway).
  s.fedGull = false;
  s.keyOnRail = false;
  s.keyTaken = false;
  s.hatchOpen = false;
  s.lampLit = false;
  s.logRead = false;
  s.gullShoulder = false;

  if (night === 2) {
    const fedBefore = fresh ? true : !!s.flags.gullFedN1;
    if (fresh) {
      // Night-select start: a kind Night 1 is assumed — gull fed, trust at the
      // post-Night-1 baseline (30 start + 30 fed, key loyalty already counted in it).
      s.trust = 60;
      s.inventory.items = [ITEM_SARDINES, ITEM_KEY, ITEM_OIL];
      s.inventory.selected = null;
    }
    if (!hasItem(s.inventory, ITEM_OIL)) addItem(s.inventory, ITEM_OIL);
    s.flags = {
      storm: true,
      lensCracked: true,
      windowBroken: true,
      gullFedN1: fedBefore,
      lensSeen: false,
      shelfUnlocked: false,
      hasShelfKey: false,
      nestDone: false,
      fishTaken: false,
      lensTaken: false,
      nailsTaken: false,
      clothTaken: false,
      photoTaken: false,
      aidTaken: false,
      captainSeen: false,
      trustLog: Array.isArray(s.flags.trustLog) ? s.flags.trustLog : [],
    };
    s.dialogue = N2_OPENING_LINES.slice();
    for (const line of s.dialogue) {
      if (line.memory && !s.memoryLines.includes(line.text)) s.memoryLines.push(line.text);
    }
  }

  if (night === 3) {
    // Night 3, "The Wreck": dawn after the storm (storm: false, calm gold light).
    // Campaign continuation carries trust and inventory over from Night 2's end;
    // a night-select start assumes a kind run: gull fed on Night 1, trust at the
    // Night-3 baseline of 70, and the Night 1 kit (sardines, key, oil) in hand.
    const fedBefore = fresh ? true : !!s.flags.gullFedN1;
    if (fresh) {
      s.trust = 70;
      s.inventory.items = [ITEM_SARDINES, ITEM_KEY, ITEM_OIL];
      s.inventory.selected = null;
    }
    if (!hasItem(s.inventory, ITEM_OIL)) addItem(s.inventory, ITEM_OIL);
    s.flags = {
      storm: false,
      gullFedN1: fedBefore,
      wreckSeen: false,
      sailorSpotted: false,
      knowsKnot: false,
      ropeTried: false,
      sailorRescued: false,
      sailorTreated: false,
      sailorHelped: false,
      sailorStayed: false,
      letterChoice: null,
      letterRead: false,
      compassTaken: false,
      gullFishChoice: null,
      gullWaryN4: false,
      night3Done: false,
      ropeTaken: hasItem(s.inventory, ITEM_ROPE),
      // The cottage flavour takes of Night 2 may already have put these in hand.
      aidTaken: hasItem(s.inventory, ITEM_AID),
      photoTaken: hasItem(s.inventory, ITEM_PHOTO),
      fishTaken: hasItem(s.inventory, ITEM_FISH),
      trustLog: Array.isArray(s.flags.trustLog) ? s.flags.trustLog : [],
    };
    s.dialogue = N3_OPENING_LINES.slice();
    for (const line of s.dialogue) {
      if (line.memory && !s.memoryLines.includes(line.text)) s.memoryLines.push(line.text);
    }
  }

  if (night === 4) {
    seedNight4(s, fresh);
  }
  return s;
}

/**
 * Night 4, "The Last Night": the last mail ship of the season comes tonight.
 * Campaign continuation carries Night 3's deeds over (sailorHelped, letterRead,
 * letterChoice, compassTaken, gullFishChoice, gullWaryN4, trust, inventory).
 * A night-select (fresh) start assumes a "decent" past: trust 70, the gull fed
 * on Night 1, nights 1–3 done, the sailor helped and left to rest (so the
 * compass is in hand), the letter UNREAD, and Night 3's fish given to the gull —
 * the endings still vary through Night 4 play and the stay/go choice.
 */
function seedNight4(s, fresh) {
  const prev = s.flags ?? {};
  const fedBefore = fresh ? true : !!prev.gullFedN1;
  if (fresh) {
    s.trust = 70;
    s.inventory.items = [ITEM_SARDINES, ITEM_KEY, ITEM_OIL, ITEM_COMPASS];
    s.inventory.selected = null;
    for (const n of [1, 2, 3]) {
      if (!s.nightsDone.includes(n)) s.nightsDone.push(n);
    }
  }
  if (!hasItem(s.inventory, ITEM_OIL)) addItem(s.inventory, ITEM_OIL);
  s.ending = null;
  s.flags = {
    storm: false,
    gullFedN1: fedBefore,
    // Night 3's deeds, carried into the finale.
    sailorHelped: fresh ? true : !!prev.sailorHelped,
    letterRead: fresh ? false : !!prev.letterRead,
    letterChoice: fresh ? 'rested' : (prev.letterChoice ?? null),
    compassTaken: fresh ? true : !!prev.compassTaken,
    gullFishChoice: fresh ? 'gave' : (prev.gullFishChoice ?? null),
    gullWaryN4: fresh ? false : !!prev.gullWaryN4,
    // Night 4's own chain.
    n4LampChecked: false,
    hasTrimmer: false,
    n4Trimmed: false,
    n4OilReady: false,
    n4ShipSeen: false,
    n4GullHelp: null,
    n4ChestSearched: false,
    stayChoice: null,
    endingId: null,
    night4Done: false,
    // The captain's return visit, and the sailor's morning (only when Night 3's
    // evening by the stove happened — a fresh seed's sailor has already left).
    captainN4Seen: false,
    sailorStayed: fresh ? false : !!prev.sailorStayed,
    sailorMorning: false,
    sailorDeparted: false,
    trustLog: Array.isArray(prev.trustLog) ? prev.trustLog : [],
  };
  if (s.flags.sailorStayed) {
    // The last night opens at dawn in the cottage: the morning conversation,
    // then the morning boat takes him (pendingAction 'n4morning') and the
    // keeper climbs to the lamp room, where the standard opening is queued.
    s.location = LOC_COTTAGE;
    s.keeperX = LOCATIONS[LOC_COTTAGE].entryX;
    s.keeperTargetX = s.keeperX;
    s.dialogue = N4_SAILOR_MORNING_LINES.slice();
    s.pendingAction = 'n4morning';
  } else {
    s.dialogue = N4_OPENING_LINES.slice();
  }
  for (const line of s.dialogue) {
    if (line.memory && !s.memoryLines.includes(line.text)) s.memoryLines.push(line.text);
  }
}

/* ---- The ending matrix ----------------------------------------------------------
 * The finale's ending is COMPUTED from the campaign's deeds plus the final
 * stay/go choice — never from the choice alone:
 *   DARK WATER        trust < 50 OR gullWaryN4 (the fish kept on Night 3). The
 *                     light burns, but the gull does not return; if he chose
 *                     'go', he boards alone and the light dies behind him.
 *   THE LIGHT ENDURES letterRead AND trust >= 70 AND stayChoice 'stay'.
 *   THE COAST REMEMBERS everything else: he goes and hands the light to the
 *                     sailor (sailorHelped is always true by Night 4 — lighting
 *                     Night 3's lamp was gated on the rescue), or he stays
 *                     without the letter's answer. Bittersweet either way. */
export const ENDING_NAMES = {
  endures: 'THE LIGHT ENDURES',
  remembers: 'THE COAST REMEMBERS',
  dark: 'THE DARK WATER',
};

export function computeEndingId(state) {
  const f = state.flags ?? {};
  if ((state.trust ?? 0) < 50 || f.gullWaryN4) return 'dark';
  if (f.letterRead && trustAtLeast(state, 70) && f.stayChoice === 'stay') return 'endures';
  return 'remembers';
}

/** The ending's dialogue set, by ending id and the stay/go choice. */
function endingLinesFor(id, stayChoice) {
  if (id === 'endures') return N4_ENDING_ENDURES_LINES;
  if (id === 'dark') return stayChoice === 'go' ? N4_ENDING_DARK_GO_LINES : N4_ENDING_DARK_STAY_LINES;
  return stayChoice === 'go' ? N4_ENDING_REMEMBERS_GO_LINES : N4_ENDING_REMEMBERS_STAY_LINES;
}

/* ---- Hotspots, by location (Nights >= 2) ------------------------------------------ */

function exitHotspot(id, label, to, box, walkTo) {
  return { id, label, exitTo: to, ...box, walkTo };
}

export function hotspotsForNight(state) {
  const f = state.flags;
  if (state.location === LOC_GALLERY) {
    const list = [
      { id: 'nest', label: 'The Gull’s Old Nest', x: 828, y: 414, w: 150, h: 146, walkTo: 880 },
      { id: 'rail', label: 'Rusty Iron Rail', x: 420, y: 522, w: 220, h: 157, walkTo: 520 },
      { id: 'telescope', label: 'Brass Telescope', x: 670, y: 390, w: 190, h: 330, walkTo: 740 },
      { id: 'sailcloth', label: f.clothTaken ? 'Sail Cloth — taken' : 'Coiled Sail Cloth', x: 180, y: 561, w: 130, h: 139, walkTo: 260 },
      { id: 'window', label: f.windowBroken ? 'Gallery Window — broken' : 'Gallery Window — patched', x: 1010, y: 209, w: 170, h: 331, walkTo: 1060 },
      exitHotspot('exitLamp', 'Door to the Lamp Room', LOC_LAMP, { x: 30, y: 290, w: 150, h: 370 }, 110),
      exitHotspot('exitStair', 'Stairs Down', LOC_STAIR, { x: 1150, y: 574, w: 110, h: 174 }, 1180),
    ];
    if (state.night === 3) {
      // The gull on her rail (drawn here by render.js) can be spoken to on Night 3,
      // and once the sailor is hauled up he rests on the deck, left of the keeper —
      // until the letter's business is settled, when he goes below to the cottage
      // to rest by the stove (the 'sailor' hotspot moves with him, see the cottage).
      list.push({ id: 'gull', label: 'The Gull', x: 830, y: 300, w: 230, h: 210, walkTo: 800 });
      if (f.sailorRescued && !(f.sailorTreated && f.letterChoice)) {
        list.push({ id: 'sailor', label: f.sailorTreated ? 'The Sailor — resting' : 'The Sailor — hurt', x: 286, y: 365, w: 150, h: 306, walkTo: 470 });
      }
    }
    if (state.night === 2 || state.night === 4) {
      // Captain Hale of the mail packet, ashore at the gallery: on Night 2 ahead
      // of the storm, on Night 4 before the last sailing. A visit, not an errand —
      // he gates nothing and is gone from no one's way.
      list.push({ id: 'captain', label: 'Captain Hale — the Mail Ship', x: 430, y: 365, w: 240, h: 322, walkTo: 520 });
    }
    if (state.night === 4) {
      // Night 4: the gull (or her empty rail, if Night 3's fish was kept) is on the
      // gallery too — the trimmer was last seen out here.
      list.push({ id: 'gull', label: f.gullWaryN4 ? 'The Rail — empty' : 'The Gull', x: 830, y: 300, w: 230, h: 210, walkTo: 800 });
    }
    return list;
  }
  if (state.location === LOC_STAIR) {
    return [
      { id: 'lensShelf', label: f.shelfUnlocked ? 'Lens Shelf — open' : 'Lens Shelf — locked', x: 990, y: 400, w: 270, h: 190, walkTo: 1080 },
      { id: 'bellRope', label: 'Bell Rope', x: 720, y: 60, w: 60, h: 560, walkTo: 700 },
      { id: 'note', label: 'Folded Note', x: 300, y: 300, w: 80, h: 80, walkTo: 340 },
      exitHotspot('exitUp', 'Up — to the Gallery', LOC_GALLERY, { x: 20, y: 280, w: 150, h: 380 }, 110),
      exitHotspot('exitDown', 'Down — to the Cottage', LOC_COTTAGE, { x: 1060, y: 522, w: 140, h: 226 }, 1100),
    ];
  }
  if (state.location === LOC_COTTAGE) {
    const list = [
      { id: 'chest', label: 'Tool Chest', x: 10, y: 600, w: 190, h: 140, walkTo: 160 },
      { id: 'pot', label: 'Kitchen Pot', x: 520, y: 418, w: 130, h: 191, walkTo: 580 },
      { id: 'photo', label: 'Framed Old Photo', x: 672, y: 224, w: 123, h: 124, walkTo: 730 },
      { id: 'aidKit', label: 'First-Aid Kit Box', x: 960, y: 435, w: 130, h: 174, walkTo: 1010 },
      exitHotspot('exitUpCottage', 'Door — up to the Stair', LOC_STAIR, { x: 1150, y: 244, w: 110, h: 418 }, 1180),
    ];
    if (state.night === 3) {
      // The rope coil by the cottage door — nobody grants the rope before Night 3.
      list.push({ id: 'ropecoil', label: f.ropeTaken ? 'Rope Peg — empty' : 'Coiled Rope', x: 1100, y: 620, w: 90, h: 115, walkTo: 1060 });
      // The sailor, below by the stove once the letter's business is settled:
      // the evening scene (his second talk set) and a warm place to rest.
      if (f.sailorTreated && f.letterChoice) {
        list.push({ id: 'sailor', label: f.sailorStayed ? 'The Sailor — resting by the stove' : 'The Sailor — by the stove', x: 385, y: 409, w: 140, h: 322, walkTo: 560 });
      }
    }
    return list;
  }
  // Lamp room on a later night: Night 1's furniture plus the door out to the gallery.
  return [
    { id: 'lamp', label: state.lampLit ? 'Great Lamp — burning' : 'Great Lamp', x: 548, y: 98, w: 184, h: 331, walkTo: 640 },
    { id: 'logbook', label: 'Ship’s Logbook', x: 48, y: 470, w: 160, h: 117, walkTo: 220 },
    { id: 'hatch', label: 'Iron Hatch', x: 1000, y: 620, w: 240, h: 132, walkTo: 1120 },
    { id: 'gull', label: state.night === 4 && f.gullWaryN4 ? 'The Rail — empty' : 'The Gull', x: 852, y: 432, w: 164, h: 230, walkTo: 800 },
    exitHotspot('exitGallery', 'Door to the Gallery', LOC_GALLERY, { x: 1186, y: 226, w: 84, h: 418 }, 1200),
  ];
}

/** Glint positions for the new hotspots (scenes.glintFor falls back here). */
export const NIGHT_GLINTS = {
  nest: { x: 900, y: 425 }, rail: { x: 520, y: 533 }, telescope: { x: 760, y: 420 },
  sailcloth: { x: 244, y: 571 }, window: { x: 1024, y: 348 }, exitLamp: { x: 84, y: 275 },
  exitStair: { x: 1204, y: 585 }, lensShelf: { x: 1061, y: 460 }, bellRope: { x: 749, y: 118 },
  note: { x: 335, y: 330 }, exitUp: { x: 90, y: 300 }, exitDown: { x: 1150, y: 695 },
  chest: { x: 100, y: 615 }, pot: { x: 584, y: 428 }, photo: { x: 733, y: 232 },
  aidKit: { x: 1024, y: 470 }, exitUpCottage: { x: 1172, y: 466 }, exitGallery: { x: 1244, y: 376 },
  ropecoil: { x: 1145, y: 630 }, sailor: { x: 361, y: 376 }, captain: { x: 545, y: 379 },
};

/* ---- Objectives (Nights >= 2) ------------------------------------------------------ */

export function objectiveForNight(state) {
  const f = state.flags;
  if (state.night === 2) {
    if (state.lampLit) return 'THE LIGHT BURNS IN THE STORM — THE SHIP IS SAFE';
    if (f.lensCracked && !f.lensSeen) return 'EXAMINE THE GREAT LAMP';
    if (f.lensCracked && !hasItem(state.inventory, ITEM_LENS)) {
      if (!f.hasShelfKey && !f.nestDone && !trustAtLeast(state, 50) && !f.gullFedN1 && !hasItem(state.inventory, ITEM_FISH)) {
        return 'THE GULL WANTS A FISH — TRY THE COTTAGE POT';
      }
      if (!f.hasShelfKey) return 'THE SHELF-KEY IS IN THE GULL’S OLD NEST — GALLERY';
      if (!f.shelfUnlocked) return 'UNLOCK THE LENS SHELF — SPIRAL STAIR';
      return 'TAKE THE SPARE LENS FROM THE SHELF';
    }
    if (f.lensCracked) return 'FIT THE SPARE LENS — GREAT LAMP';
    if (f.windowBroken) {
      if (!hasItem(state.inventory, ITEM_CLOTH)) return 'TAKE THE SAIL CLOTH — GALLERY RAIL';
      if (!hasItem(state.inventory, ITEM_NAILS)) return 'FIND NAILS — THE COTTAGE TOOL CHEST';
      return 'PATCH THE BROKEN GALLERY WINDOW';
    }
    return 'LIGHT THE LAMP IN THE STORM';
  }
  if (state.night === 3) {
    if (state.lampLit) return 'THE LIGHT BURNS OVER CALM WATER — THE SAILOR IS SAFE';
    if (!f.wreckSeen) return 'LOOK OUT FROM THE GALLERY — THE STORM LEFT SOMETHING';
    if (!f.sailorRescued) {
      if (!hasItem(state.inventory, ITEM_ROPE) || !hasItem(state.inventory, ITEM_AID)) {
        return 'REACH HIM — YOU NEED A ROPE AND THE AID KIT';
      }
      if (!f.knowsKnot) return 'THE ROPE NEEDS THE LIGHTHOUSE KNOT — THE FOLDED NOTE KNOWS IT';
      return 'LOWER THE ROPE FROM THE GALLERY RAIL';
    }
    if (!f.sailorTreated) {
      return hasItem(state.inventory, ITEM_AID)
        ? 'TREAT THE SAILOR — HE IS ON THE GALLERY'
        : 'FETCH THE FIRST-AID KIT — THE COTTAGE';
    }
    return 'LIGHT THE LAMP FOR THE NIGHT';
  }
  if (state.night === 4) {
    if (state.lampLit) return 'THE LIGHT BURNS ON THE LAST NIGHT — THE SHIP IS SAFE';
    if (f.sailorStayed && !f.sailorDeparted) return 'DAWN — SEE THE SAILOR OFF, THEN READY THE LAMP';
    if (!f.n4LampChecked) return 'READY THE LAMP BEFORE THE SHIP COMES';
    if (!f.hasTrimmer) {
      return f.n4GullHelp === 'alone'
        ? 'SEARCH THE COTTAGE CHEST FOR THE TRIMMER'
        : 'THE TRIMMER WAS LAST SEEN ON THE GALLERY RAIL';
    }
    if (!f.n4Trimmed) return 'TRIM THE WICK — THE GREAT LAMP';
    if (!f.n4OilReady) return 'FILL THE LAMP — CHECK THE OIL';
    return 'THE SHIP IS COMING — LIGHT THE LAMP';
  }
  return 'KEEP THE LIGHT';
}

/* ---- Verb bar (Nights >= 2) ---------------------------------------------------------
 * scenes.js delegates here whenever the keeper is past Night 1 or outside the
 * lamp room. Look and Talk only queue dialogue and return { sound: 'talk' } —
 * they never count a move and never mutate a flag, an item or trust. Take is a
 * pure question (isTakeableNight): scenes.js lets a takeable id fall through to
 * useHotspotNight and answers everything else with CANT_TAKE_LINES itself. */

/** Campaign ids the keeper can actually pick up; everything else is fixed or scenic. */
const TAKEABLE_NIGHT = new Set([
  'lensShelf', 'sailcloth', 'note', 'chest', 'pot', 'aidKit', 'ropecoil', 'nest', 'key', 'oil',
]);

export function isTakeableNight(state, id) {
  return TAKEABLE_NIGHT.has(id);
}

/** Look on a later night: exits share one line set, the lamp room keeps its
 * Night 1 basics, and every other hotspot reads from the campaign table. */
export function lookAtNight(state, id) {
  if (typeof id === 'string' && id.startsWith('exit')) {
    queueDialogue(state, LOOK_EXIT_LINES);
    return { sound: 'talk' };
  }
  if (id === 'lamp') {
    queueDialogue(state, state.lampLit ? LOOK_LAMP_LIT_LINES : LOOK_LAMP_COLD_LINES);
    return { sound: 'talk' };
  }
  if (id === 'logbook' || id === 'hatch') {
    queueDialogue(state, LOOK_LINES[id] ?? LOOK_FALLBACK_LINES);
    return { sound: 'talk' };
  }
  queueDialogue(state, LOOK_LINES_NIGHT[id] ?? LOOK_FALLBACK_LINES);
  return { sound: 'talk' };
}

/** Talk on a later night: the gull (pure conversation — never the choice-bearing
 * gullNight3/gullNight4 paths), the rescued sailor and Captain Hale answer; the
 * rest of the world keeps its own counsel. */
export function talkToNight(state, id) {
  if (id === 'gull') {
    if (state.night === 3) queueDialogue(state, N3_GULL_TALK_LINES);
    else if (state.night === 4) queueDialogue(state, N4_GULL_TALK_LINES);
    else queueDialogue(state, GULL_FRIEND_LINES);
    return { sound: 'talk' };
  }
  if (id === 'captain') {
    queueDialogue(state, state.night === 4 ? CAPTAIN_TALK_N4_LINES : CAPTAIN_TALK_LINES);
    return { sound: 'talk' };
  }
  if (id === 'sailor') {
    // By the cottage stove, Talk is how the evening scene begins (his second
    // talk set); once he has stayed the night, plain conversation resumes.
    if (state.night === 3 && state.location === LOC_COTTAGE && !state.flags.sailorStayed) {
      return sailorEvening(state);
    }
    queueDialogue(state, SAILOR_TALK_LINES);
    return { sound: 'talk' };
  }
  queueDialogue(state, TALK_FALLBACK_LINES);
  return { sound: 'talk' };
}

/* ---- Night 2 actions ------------------------------------------------------------------ */

function travel(state, to) {
  state.location = to;
  const entry = LOCATIONS[to]?.entryX ?? 452;
  state.keeperX = entry;
  state.keeperTargetX = entry;
  // Location-entry ambience: wood creaks on the stair, the storm hits on the
  // gallery, and the shore swells under the cottage door.
  if (to === LOC_STAIR) return { sound: 'creak' };
  if (to === LOC_GALLERY && state.flags.storm) return { sound: 'storm' };
  // Night 3's dawn gallery: the storm is gone, only the calm swell under the rail.
  if (to === LOC_GALLERY && state.night === 3) return { sound: 'waves' };
  if (to === LOC_COTTAGE) return { sound: 'waves' };
  return { sound: 'click' };
}

/* ---- Night 3 helpers ---------------------------------------------------------------
 * queueChoiceNight mirrors scenes.queueChoice without a circular import: prompt
 * lines first, then one dialogue entry carrying the choice options. scenes.js
 * renders it and routes the pick to applyChoice, which runs `apply` and queues
 * any `goto` lines (recording memory:true lines into state.memoryLines). */
function queueChoiceNight(state, promptLines, options) {
  queueDialogue(state, promptLines);
  state.dialogue.push({ speaker: 'KEEPER', text: 'What should I do?', choice: options });
}

/** The wreck is spotted (rail or telescope): the chain's first beat, once only. */
function spotWreck(state) {
  state.flags.wreckSeen = true;
  state.flags.sailorSpotted = true;
  addLogEntry(state, N3_LOG_ENTRIES.wreck);
  queueDialogue(state, N3_WRECK_LINES);
  return { sound: 'waves' };
}

/**
 * The gull on Night 3 (gallery rail or lamp room — the same conversation).
 * Before the rescue she watches the rocks with you; after it, if the player
 * holds the fish, the night's second branching choice is offered.
 */
function gullNight3(state) {
  const f = state.flags;
  if (!f.sailorRescued) {
    queueDialogue(state, N3_GULL_EARLY_LINES);
    return { sound: 'gull' };
  }
  if (f.gullFishChoice === 'gave') { queueDialogue(state, N3_GULL_FED_LINES); return { sound: 'gull' }; }
  if (f.gullFishChoice === 'kept') { queueDialogue(state, N3_GULL_WARY_LINES); return { sound: 'gull' }; }
  if (hasItem(state.inventory, ITEM_FISH)) {
    queueChoiceNight(state, N3_GULL_HUNGRY_LINES, [
      {
        label: 'Give the fish to the gull',
        apply: (s) => {
          removeItem(s.inventory, ITEM_FISH);
          s.flags.gullFishChoice = 'gave';
          adjustTrust(s, 15, 'gave the gull the fish after the storm');
          return { sound: 'gull' };
        },
        goto: N3_GULL_GAVE_LINES,
      },
      {
        label: 'Keep the fish',
        apply: (s) => {
          s.flags.gullFishChoice = 'kept';
          s.flags.gullWaryN4 = true;
          adjustTrust(s, -15, 'kept the fish from the hungry gull');
          return { sound: 'talk' };
        },
        goto: N3_GULL_KEPT_LINES,
      },
    ]);
    return { sound: 'gull' };
  }
  queueDialogue(state, N3_GULL_HINT_LINES);
  return { sound: 'gull' };
}

/* ---- Human visitors: the captain's scenes and the sailor's evening --------------
 * Both are pure scenes: they queue dialogue, write one logbook entry, and set
 * only their own flags. No puzzle step, trust value, choice or ending reads
 * them — the captain's warning and the sailor's stay change the fiction's
 * weather, never its machinery. */

/** Captain Hale at the gallery. Night 2: the storm warning, its middle read
 * from the tower's state (cracked lens / broken window / all mended). Night 4:
 * the return before the last sailing, its middle read from the campaign's
 * deeds (the letter read / the compass left / the rescue alone). */
function captainScene(state) {
  const f = state.flags;
  if (state.night === 4) {
    if (f.captainN4Seen) {
      queueDialogue(state, N4_CAPTAIN_AGAIN_LINES);
      return { sound: 'talk' };
    }
    f.captainN4Seen = true;
    queueDialogue(state, N4_CAPTAIN_OPEN_LINES);
    if (f.letterRead) queueDialogue(state, N4_CAPTAIN_LETTER_LINES);
    else if (f.compassTaken) queueDialogue(state, N4_CAPTAIN_COMPASS_LINES);
    else queueDialogue(state, N4_CAPTAIN_BASE_LINES);
    queueDialogue(state, N4_CAPTAIN_CLOSE_LINES);
    addLogEntry(state, N4_LOG_ENTRIES.captain);
    return { sound: 'talk' };
  }
  if (f.captainSeen) {
    queueDialogue(state, N2_CAPTAIN_AGAIN_LINES);
    return { sound: 'talk' };
  }
  f.captainSeen = true;
  queueDialogue(state, N2_CAPTAIN_OPEN_LINES);
  if (f.lensCracked) queueDialogue(state, N2_CAPTAIN_LENS_LINES);
  else if (f.windowBroken) queueDialogue(state, N2_CAPTAIN_WINDOW_LINES);
  else queueDialogue(state, N2_CAPTAIN_READY_LINES);
  queueDialogue(state, N2_CAPTAIN_CLOSE_LINES);
  addLogEntry(state, N2_LOG_ENTRIES.captain);
  return { sound: 'talk' };
}

/** The sailor's evening by the cottage stove (Night 3): his second talk set,
 * the gull's inspection of the guest, and the flag that opens Night 4's dawn.
 * Reached by Use on the cottage sailor, or by Talk (see talkToNight). */
function sailorEvening(state) {
  state.flags.sailorStayed = true;
  queueDialogue(state, N3_SAILOR_EVENING_LINES);
  addLogEntry(state, N3_LOG_ENTRIES.guest);
  return { sound: 'talk' };
}

export function useHotspotNight(state, id) {
  const list = hotspotsForNight(state);
  const hot = list.find((h) => h.id === id);
  if (hot?.exitTo) return travel(state, hot.exitTo);
  const f = state.flags;

  /* Lamp room */
  if (id === 'lamp') {
    if (state.night === 4) return useLampNight4(state);
    return state.night === 3 ? useLampNight3(state) : useLampNight2(state);
  }
  if (id === 'logbook') { state.logOpen = true; state.logRead = true; return { sound: 'page' }; }
  if (id === 'hatch') {
    // Night 4, no oil in hand: the hatch still holds one last can for the season's end.
    if (state.night === 4 && !hasItem(state.inventory, ITEM_OIL)) {
      state.hatchOpen = true;
      addItem(state.inventory, ITEM_OIL);
      queueDialogue(state, N4_HATCH_OIL_LINES);
      return { sound: 'pickup' };
    }
    queueDialogue(state, [{ speaker: 'KEEPER', text: 'The stores hatch. The oil came from here last night; the can is already in my hands.' }]); return { sound: 'talk' };
  }
  if (id === 'gull') {
    if (state.night === 4) return gullNight4(state);
    if (state.night === 3) return gullNight3(state);
    queueDialogue(state, [{ speaker: 'GULL', text: 'Kree! She rides out the storm talk the way she rides out everything: close to the lamp, watching you work.', memory: true }]);
    return { sound: 'gull' };
  }

  /* Gallery */
  if (id === 'nest') {
    if (f.nestDone) {
      queueDialogue(state, [{ speaker: 'KEEPER', text: 'Twigs, string, one bottle cap — and no more brass. She gave what she had.' }]);
      return { sound: 'talk' };
    }
    if (f.gullFedN1 || trustAtLeast(state, 50)) {
      f.hasShelfKey = true;
      f.nestDone = true;
      queueDialogue(state, N2_NEST_GIFT_LINES);
      return { sound: 'gull' };
    }
    if (hasItem(state.inventory, ITEM_FISH)) {
      removeItem(state.inventory, ITEM_FISH);
      f.hasShelfKey = true;
      f.nestDone = true;
      adjustTrust(state, 5, 'fish traded for the shelf-key');
      queueDialogue(state, N2_NEST_TRADE_LINES);
      return { sound: 'gull' };
    }
    queueDialogue(state, N2_NEST_EMPTY_LINES);
    return { sound: 'talk' };
  }
  if (id === 'rail') {
    if (state.night === 3) {
      if (!f.wreckSeen) return spotWreck(state);
      if (f.sailorRescued) { queueDialogue(state, N3_WRECK_AFTER_LINES); return { sound: 'waves' }; }
      if (!hasItem(state.inventory, ITEM_ROPE) || !hasItem(state.inventory, ITEM_AID)) {
        queueDialogue(state, N3_RAIL_NEED_LINES);
        return { sound: 'talk' };
      }
      if (!f.knowsKnot) {
        f.ropeTried = true;
        queueDialogue(state, N3_ROPE_FAIL_LINES);
        return { sound: 'waves' };
      }
      // The rescue itself lands when these lines finish (pendingAction 'n3rescue'):
      // the sailor appears on the gallery only once he is actually over the rail.
      queueDialogue(state, N3_RESCUE_LINES);
      state.pendingAction = 'n3rescue';
      return { sound: 'waves' };
    }
    queueDialogue(state, N2_RAIL_LINES); return { sound: 'talk' };
  }
  if (id === 'telescope') {
    if (state.night === 3) {
      if (!f.wreckSeen) return spotWreck(state);
      queueDialogue(state, f.sailorRescued ? N3_WRECK_AFTER_LINES : N3_RAIL_NEED_LINES);
      return { sound: 'talk' };
    }
    queueDialogue(state, N2_TELESCOPE_LINES); return { sound: 'talk' };
  }
  if (id === 'captain') return captainScene(state);
  if (id === 'sailor') {
    // Below by the stove (Night 3, after the letter's business): the evening.
    if (state.location === LOC_COTTAGE) {
      if (!f.sailorStayed) return sailorEvening(state);
      queueDialogue(state, N3_SAILOR_EVENING_AGAIN_LINES);
      return { sound: 'talk' };
    }
    if (!f.sailorTreated) {
      if (!hasItem(state.inventory, ITEM_AID)) {
        queueDialogue(state, N3_TREAT_NEED_LINES);
        return { sound: 'talk' };
      }
      f.sailorTreated = true;
      f.sailorHelped = true;
      queueDialogue(state, N3_TREAT_LINES);
      queueDialogue(state, N3_SAILOR_STORY_LINES);
      if (hasItem(state.inventory, ITEM_PHOTO)) queueDialogue(state, N3_PHOTO_RECOGNISE_LINES);
      // When the story finishes, the letter choice is presented (pendingAction).
      state.pendingAction = 'n3letterchoice';
      return { sound: 'talk' };
    }
    queueDialogue(state, f.letterChoice === 'rested' ? N3_SAILOR_RESTING_LINES : N3_SAILOR_GRATEFUL_LINES);
    return { sound: 'talk' };
  }
  if (id === 'sailcloth') {
    if (f.clothTaken) { queueDialogue(state, [{ speaker: 'KEEPER', text: 'The coil is lighter now. The rest of the sail is in my hands.' }]); return { sound: 'talk' }; }
    f.clothTaken = true;
    addItem(state.inventory, ITEM_CLOTH);
    queueDialogue(state, N2_CLOTH_TAKEN_LINES);
    return { sound: 'pickup' };
  }
  if (id === 'window') {
    if (!f.windowBroken) { queueDialogue(state, [{ speaker: 'KEEPER', text: 'The patch drums in the wind but holds. Good cloth, good nails.' }]); return { sound: 'talk' }; }
    if (hasItem(state.inventory, ITEM_CLOTH) && hasItem(state.inventory, ITEM_NAILS)) {
      removeItem(state.inventory, ITEM_CLOTH);
      removeItem(state.inventory, ITEM_NAILS);
      f.windowBroken = false;
      addLogEntry(state, N2_LOG_ENTRIES.patch);
      queueDialogue(state, N2_WINDOW_PATCHED_LINES);
      return { sound: 'unlock' };
    }
    queueDialogue(state, N2_WINDOW_NEED_LINES);
    return { sound: 'talk' };
  }

  /* Stair */
  if (id === 'lensShelf') {
    if (hasItem(state.inventory, ITEM_LENS)) { queueDialogue(state, [{ speaker: 'KEEPER', text: 'The shelf stands empty. Its treasure is in my hands.' }]); return { sound: 'talk' }; }
    if (!f.shelfUnlocked) {
      if (f.hasShelfKey) {
        f.shelfUnlocked = true;
        queueDialogue(state, N2_SHELF_UNLOCK_LINES);
        return { sound: 'unlock' };
      }
      queueDialogue(state, N2_SHELF_LOCKED_LINES);
      return { sound: 'locked' };
    }
    f.lensTaken = true;
    addItem(state.inventory, ITEM_LENS);
    queueDialogue(state, N2_LENS_TAKEN_LINES);
    return { sound: 'pickup' };
  }
  if (id === 'bellRope') { queueDialogue(state, N2_BELL_LINES); return { sound: 'creak' }; }
  if (id === 'note') {
    if (state.night === 3) {
      // On Night 3 the same folded note teaches the lighthouse knot.
      if (f.knowsKnot) { queueDialogue(state, N3_KNOT_KNOWN_LINES); return { sound: 'page' }; }
      f.knowsKnot = true;
      queueDialogue(state, N3_KNOT_LINES);
      return { sound: 'page' };
    }
    queueDialogue(state, N2_NOTE_LINES); return { sound: 'page' };
  }

  /* Cottage */
  if (id === 'chest') {
    if (state.night === 4) {
      // Night 4: no nails here — on the gull-alone path this chest is the keeper's
      // slow way to the trimmer (a two-step search: the top, then the false bottom).
      if (f.hasTrimmer) { queueDialogue(state, N4_CHEST_DONE_LINES); return { sound: 'talk' }; }
      if (f.n4GullHelp === 'alone') {
        if (!f.n4ChestSearched) {
          f.n4ChestSearched = true;
          queueDialogue(state, N4_CHEST_SEARCH_LINES);
          return { sound: 'talk' };
        }
        f.hasTrimmer = true;
        queueDialogue(state, N4_CHEST_FOUND_LINES);
        return { sound: 'pickup' };
      }
      queueDialogue(state, [{ speaker: 'KEEPER', text: 'Hammer, twine, spare wicks — everything in its place. If the trimmer were here, old man, you would already be holding it.' }]);
      return { sound: 'talk' };
    }
    if (f.nailsTaken) { queueDialogue(state, [{ speaker: 'KEEPER', text: 'Hammer, twine, spare wicks. Nothing else tonight needs fixing — yet.' }]); return { sound: 'talk' }; }
    f.nailsTaken = true;
    addItem(state.inventory, ITEM_NAILS);
    queueDialogue(state, N2_CHEST_NAILS_LINES);
    return { sound: 'pickup' };
  }
  if (id === 'pot') {
    if (f.fishTaken) { queueDialogue(state, [{ speaker: 'KEEPER', text: 'The pot is empty now. Whatever the gull left of supper is hers by right of trade.' }]); return { sound: 'talk' }; }
    f.fishTaken = true;
    addItem(state.inventory, ITEM_FISH);
    queueDialogue(state, state.night === 3 ? N3_FISH_TAKEN_LINES : N2_FISH_TAKEN_LINES);
    return { sound: 'pickup' };
  }
  if (id === 'photo') {
    if (!f.photoTaken) { f.photoTaken = true; addItem(state.inventory, ITEM_PHOTO); }
    // After meeting the sailor, the woman in the photo is the letter's writer.
    if (state.night === 3 && f.sailorTreated) { queueDialogue(state, N3_PHOTO_LETTER_LINES); return { sound: 'talk' }; }
    queueDialogue(state, N2_PHOTO_LINES);
    return { sound: 'talk' };
  }
  if (id === 'ropecoil') {
    if (f.ropeTaken) { queueDialogue(state, [{ speaker: 'KEEPER', text: 'The peg stands empty. The rope is over my shoulder, where it can do some good.' }]); return { sound: 'talk' }; }
    f.ropeTaken = true;
    addItem(state.inventory, ITEM_ROPE);
    queueDialogue(state, N3_ROPE_LINES);
    return { sound: 'pickup' };
  }
  if (id === 'aidKit') {
    if (!f.aidTaken) { f.aidTaken = true; addItem(state.inventory, ITEM_AID); queueDialogue(state, N2_AID_LINES); return { sound: 'pickup' }; }
    queueDialogue(state, [{ speaker: 'KEEPER', text: 'Bandages, salve, a threaded needle. Ready, and may it stay ready and unused.' }]);
    return { sound: 'talk' };
  }
  return null;
}

function useLampNight2(state) {
  const f = state.flags;
  if (state.lampLit) {
    queueDialogue(state, [{ speaker: 'KEEPER', text: 'She burns through the worst of it. Let the storm do its worst — the light is lit.' }]);
    return { sound: 'talk' };
  }
  if (f.lensCracked) {
    if (hasItem(state.inventory, ITEM_LENS)) {
      removeItem(state.inventory, ITEM_LENS);
      f.lensCracked = false;
      addLogEntry(state, N2_LOG_ENTRIES.swap);
      queueDialogue(state, N2_LENS_SWAP_LINES);
      return { sound: 'thunder' };
    }
    if (!f.lensSeen) {
      f.lensSeen = true;
      addLogEntry(state, N2_LOG_ENTRIES.lens);
      queueDialogue(state, N2_LENS_CRACKED_LINES);
      return { sound: 'talk' };
    }
    queueDialogue(state, N2_LENS_REMINDER_LINES);
    return { sound: 'talk' };
  }
  if (f.windowBroken) {
    queueDialogue(state, [{ speaker: 'KEEPER', text: 'True glass again — but lighting her with the gallery window stove in would fill the tower with rain. Patch first.' }]);
    return { sound: 'talk' };
  }
  if (hasItem(state.inventory, ITEM_OIL)) {
    queueDialogue(state, N2_STORM_LIGHT_LINES);
    state.pendingAction = 'n2relight';
    return { sound: 'talk' };
  }
  queueDialogue(state, [{ speaker: 'KEEPER', text: 'No oil in my hands. The lamp cannot burn on good intentions.' }]);
  return { sound: 'talk' };
}

/** Night 3's lamp: the nightly ritual closes the night — but only once the
 * sailor is safe. A man on the rocks outranks a lamp, every time. */
function useLampNight3(state) {
  const f = state.flags;
  if (state.lampLit) {
    queueDialogue(state, [{ speaker: 'KEEPER', text: 'She burns over calm water tonight. One more light kept, one more soul inside its reach.' }]);
    return { sound: 'talk' };
  }
  if (!f.sailorHelped) {
    queueDialogue(state, N3_LAMP_EARLY_LINES);
    return { sound: 'talk' };
  }
  if (hasItem(state.inventory, ITEM_OIL)) {
    queueDialogue(state, N3_LIGHT_LINES);
    state.pendingAction = 'n3light';
    return { sound: 'talk' };
  }
  queueDialogue(state, [{ speaker: 'KEEPER', text: 'No oil in my hands. The lamp cannot burn on good intentions.' }]);
  return { sound: 'talk' };
}

/* ---- Night 4 actions ---------------------------------------------------------------
 * The gull on Night 4 (gallery rail or lamp room — the same conversation). If she
 * trusts the keeper (trust >= 50 and Night 3's fish was not kept from her) she
 * FETCHES the trimmer, reusing Night 1's flight pattern; otherwise the rail is
 * empty and the keeper must find the trimmer himself, in the cottage chest. */
function gullNight4(state) {
  const f = state.flags;
  if (f.n4GullHelp === 'fetched') { queueDialogue(state, N4_GULL_LOYAL_LINES); return { sound: 'gull' }; }
  if (f.gullWaryN4 || (f.n4LampChecked && !trustAtLeast(state, 50))) {
    if (f.n4LampChecked && !f.hasTrimmer) f.n4GullHelp = 'alone';
    queueDialogue(state, N4_GULL_ABSENT_LINES);
    return { sound: 'talk' };
  }
  if (!f.n4LampChecked) { queueDialogue(state, N4_GULL_EARLY_LINES); return { sound: 'gull' }; }
  if (f.hasTrimmer) { queueDialogue(state, N4_GULL_LOYAL_LINES); return { sound: 'gull' }; }
  // The fetch: she flies when these lines finish (pendingAction 'n4fetch'), and
  // the trimmer is in the keeper's hand from the moment she leaves the rail.
  f.n4GullHelp = 'fetched';
  adjustTrust(state, 5, 'the gull fetched the trimmer on the last night');
  queueDialogue(state, N4_GULL_FETCH_LINES);
  state.pendingAction = 'n4fetch';
  return { sound: 'gull' };
}

/** Night 4's lamp: examine (the worn wick), trim (needs the trimmer), fill with
 * oil — and then the ship is in the channel and the last choice is offered. */
function useLampNight4(state) {
  const f = state.flags;
  if (state.lampLit) {
    queueDialogue(state, [{ speaker: 'KEEPER', text: 'She burns on the last night as she burned on the first. Some things, kept faithfully, keep everything else.' }]);
    return { sound: 'talk' };
  }
  if (!f.n4LampChecked) {
    f.n4LampChecked = true;
    addLogEntry(state, N4_LOG_ENTRIES.wick);
    queueDialogue(state, N4_LAMP_WICK_LINES);
    return { sound: 'talk' };
  }
  if (!f.hasTrimmer) {
    queueDialogue(state, N4_LAMP_REMINDER_LINES);
    return { sound: 'talk' };
  }
  if (!f.n4Trimmed) {
    f.n4Trimmed = true;
    queueDialogue(state, N4_TRIM_LINES);
    return { sound: 'unlock' };
  }
  if (!f.n4OilReady) {
    if (!hasItem(state.inventory, ITEM_OIL)) {
      queueDialogue(state, [{ speaker: 'KEEPER', text: 'Wick trimmed — but no oil in my hands. The stores hatch, down in the floor: one last can, if the season has been kind.' }]);
      return { sound: 'talk' };
    }
    f.n4OilReady = true;
    addLogEntry(state, N4_LOG_ENTRIES.ship);
    queueDialogue(state, N4_OIL_LINES);
    queueDialogue(state, N4_SHIP_LINES);
    // When the ship beat finishes, the stay/go choice is presented (pendingAction).
    state.pendingAction = 'n4choice';
    return { sound: 'horn' };
  }
  queueDialogue(state, [{ speaker: 'KEEPER', text: 'She is ready — wick, oil, glass. All that is left is the lighting, and the choice that comes with it.' }]);
  return { sound: 'talk' };
}

/** Pending actions for nights >= 2. Returns { sound } or null. */
export function runPendingNight(state) {
  if (state.pendingAction === 'n4morning') {
    state.pendingAction = null;
    // The morning boat takes the sailor; the keeper climbs to the lamp room
    // and the last night proper begins with its standard opening.
    state.flags.sailorMorning = true;
    state.flags.sailorDeparted = true;
    addLogEntry(state, N4_LOG_ENTRIES.morning);
    state.location = LOC_LAMP;
    state.keeperX = KEEPER.homeX;
    state.keeperTargetX = KEEPER.homeX;
    queueDialogue(state, N4_OPENING_LINES);
    return { sound: 'waves' };
  }
  if (state.pendingAction === 'n2relight') {
    state.pendingAction = null;
    state.lampLit = true;
    state.finishedAt = Date.now();
    queueDialogue(state, N2_ENDING_LINES);
    state.pendingAction = 'n2ending';
    return { sound: 'ignite' };
  }
  if (state.pendingAction === 'n2ending') {
    state.pendingAction = null;
    finishNight(state, 2);
    // Tahap 2 rewire: Night 2 no longer ends the game — its card offers Night 3.
    state.nextNight = 3;
    state.screen = 'nightcard';
    return { sound: 'horn' };
  }
  if (state.pendingAction === 'n3rescue') {
    state.pendingAction = null;
    state.flags.sailorRescued = true;
    adjustTrust(state, 5, 'the gull watched you save a life');
    queueDialogue(state, N3_GULL_APPROVES_LINES);
    return { sound: 'gull' };
  }
  if (state.pendingAction === 'n3letterchoice') {
    state.pendingAction = null;
    // Branching choice 1: the letter, now — or let the man rest.
    queueChoiceNight(state, N3_LETTER_PROMPT_LINES, [
      {
        label: 'Ask about the letter',
        apply: (s) => {
          s.flags.letterChoice = 'asked';
          s.flags.letterRead = true;
          addLogEntry(s, N3_LOG_ENTRIES.letter);
          return { sound: 'page' };
        },
        goto: N3_LETTER_LINES,
      },
      {
        label: 'Let him rest',
        apply: (s) => {
          s.flags.letterChoice = 'rested';
          return { sound: 'talk' };
        },
        goto: N3_REST_LINES,
      },
    ]);
    return { sound: 'talk' };
  }
  if (state.pendingAction === 'n3light') {
    state.pendingAction = null;
    state.lampLit = true;
    state.finishedAt = Date.now();
    queueDialogue(state, state.flags.letterChoice === 'rested' ? N3_ENDING_REST_LINES : N3_ENDING_LETTER_LINES);
    state.pendingAction = 'n3ending';
    return { sound: 'ignite' };
  }
  if (state.pendingAction === 'n3ending') {
    state.pendingAction = null;
    finishNight(state, 3);
    state.nextNight = 4;
    state.screen = 'nightcard';
    return { sound: 'horn' };
  }
  if (state.pendingAction === 'n4fetch') {
    state.pendingAction = null;
    // Night 1's flight pattern, reused: out over the water, back low — and the
    // trimmer is granted as she lands (render.js does not draw the key sprite
    // on Night 4, so the flight's keyOnRail side effect stays invisible).
    state.flags.hasTrimmer = true;
    state.gullFlight = { phase: 'out', t: 0 };
    queueDialogue(state, N4_GULL_RETURN_LINES);
    return { sound: 'gull' };
  }
  if (state.pendingAction === 'n4choice') {
    state.pendingAction = null;
    state.flags.n4ShipSeen = true;
    // Branching choice 3: stay, or go — the ending is computed from the whole
    // campaign's deeds when the pick lands (see the ending matrix above).
    const decide = (choice) => (s) => {
      s.flags.stayChoice = choice;
      s.pendingAction = 'n4decide';
      return { sound: 'talk' };
    };
    queueChoiceNight(state, N4_CHOICE_PROMPT_LINES, [
      { label: 'Keep the light — stay', apply: decide('stay') },
      { label: 'Take the ship — go', apply: decide('go') },
    ]);
    return { sound: 'talk' };
  }
  if (state.pendingAction === 'n4decide') {
    state.pendingAction = null;
    const f = state.flags;
    f.endingId = computeEndingId(state);
    state.ending = { id: f.endingId, name: ENDING_NAMES[f.endingId] };
    state.lampLit = true;
    state.finishedAt = Date.now();
    // The gull's place in the final frame, per ending: on his shoulder
    // (endures), flying with the ship (remembers), or absent (dark).
    state.gullShoulder = f.endingId === 'endures';
    state.gullFlight = f.endingId === 'remembers' ? { phase: 'back', t: 0.5 } : null;
    queueDialogue(state, endingLinesFor(f.endingId, f.stayChoice));
    state.pendingAction = 'n4ending';
    return { sound: 'ignite' };
  }
  if (state.pendingAction === 'n4ending') {
    state.pendingAction = null;
    finishNight(state, 4);
    state.screen = 'end';
    return { sound: 'horn' };
  }
  return null;
}

/**
 * Record a finished night: best moves, campaign totals, the automatic logbook
 * entries and the persisted campaign record. Shared by Night 1 (scenes.js calls
 * this for night 1 before showing the night card) and later nights.
 */
export function finishNight(state, night) {
  if (!state.nightsDone.includes(night)) state.nightsDone.push(night);
  if (!state.bestByNight[night] || state.moves < state.bestByNight[night]) state.bestByNight[night] = state.moves;
  state.campaignMoves = (state.campaignMoves ?? 0) + state.moves;
  if (night === 2) {
    adjustTrust(state, 10, 'the gull shelters inside from the storm');
    addLogEntry(state, N2_LOG_ENTRIES.storm);
  }
  if (night === 3) {
    const f = state.flags;
    f.night3Done = true;
    // The rest branch pays out at dawn: he leaves, and the compass stays.
    if (f.letterChoice === 'rested') {
      f.compassTaken = true;
      addItem(state.inventory, ITEM_COMPASS);
      addLogEntry(state, N3_LOG_ENTRIES.compass);
    }
    // The fish choice never made: the gull went hungry, and trust slips for it.
    let gullNote = 'The gull ate well tonight, and remembers who fed her.';
    if (f.gullFishChoice === 'kept') {
      gullNote = 'The gull went hungry by my own choice, and remembers that too — she will not help on Night 4.';
    } else if (f.gullFishChoice !== 'gave') {
      adjustTrust(state, -5, 'the gull went hungry after the storm (no fish given)');
      gullNote = 'No fish for the gull tonight — she went hungry after the storm, and trust slipped for it.';
    }
    const letterNote = f.letterChoice === 'rested'
      ? 'The sailor rested, and left his compass on the rail before dawn.'
      : 'The letter was read aloud on the gallery, forty years after it was written.';
    addLogEntry(state, `Night 3, last — THE LIGHT WAS LIT OVER CALM WATER. ${letterNote} ${gullNote}`);
  }
  if (night === 4) {
    const f = state.flags;
    f.night4Done = true;
    // The final logbook entry is auto-written per ending; the 'go' variants
    // record the handover (remembers) or the departure (dark).
    const key = f.endingId === 'endures' ? 'endures'
      : f.endingId === 'dark' ? (f.stayChoice === 'go' ? 'darkGo' : 'darkStay')
        : (f.stayChoice === 'go' ? 'remembersGo' : 'remembersStay');
    addLogEntry(state, N4_FINAL_LOG_ENTRIES[key]);
    if (!state.ending) state.ending = { id: f.endingId, name: ENDING_NAMES[f.endingId] };
  }
  saveCampaign(state);
}
