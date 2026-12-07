// The screenshot scenes behind ?shot=title|play|key|end. Each one sets a real game state
// — the same states a player reaches by playing — and freezes it, so every frame is what
// a short game really looks like, and the same name always gives the same frame.

import {
  DIALOGUE_LINE, GULL_FED_LINES, GULL_FETCH_LINES, N2_LENS_CRACKED_LINES, N2_NEST_GIFT_LINES,
  N2_PHOTO_LINES, N3_GULL_GAVE_LINES, N4_FINAL_LOG_ENTRIES,
} from './dialogue.js';
import { ITEM_FISH, ITEM_KEY, ITEM_LENS, ITEM_OIL, addItem } from './inventory.js';
import { beginNight, createGameState } from './scenes.js';

/**
 * Set `state` to the named scene and return the seconds `t` the frame is painted at, so
 * the glints, the beam and the idle bob are frozen at the same place every time.
 */
export function stageShot(name, state) {
  const fresh = createGameState();
  fresh.bestMoves = state.bestMoves;
  Object.assign(state, fresh);

  if (name === 'play') {
    // Mid-game, the heart of the story: the gull has been fed and has paid the keeper
    // back with the brass key; the memory line is on screen; the strip holds both items.
    state.screen = 'play';
    state.fedGull = true;
    state.keyTaken = true;
    state.gullShoulder = false;
    addItem(state.inventory, ITEM_KEY);
    state.keeperX = 700;
    state.keeperTargetX = 700;
    state.moves = 3;
    state.dialogue = GULL_FED_LINES.slice();
    return { t: 1.0 };
  }
  if (name === 'key') {
    // The puzzle moment: the gull, wings spread, flying back over the water with the
    // brass key in its beak, the locked hatch glinting below.
    state.screen = 'play';
    state.fedGull = true;
    state.gullFlight = { phase: 'back', t: 0.65 };
    state.keeperX = 700;
    state.keeperTargetX = 700;
    state.moves = 2;
    state.dialogue = GULL_FETCH_LINES.slice();
    return { t: 1.0 };
  }
  if (name === 'end') {
    // The ending: the great lamp burns, its beam sweeping the teal sea, the mail ship
    // turning toward it, the gull loyal on the keeper's shoulder.
    state.screen = 'end';
    state.fedGull = true;
    state.keyTaken = true;
    state.gullShoulder = true;
    state.hatchOpen = true;
    state.lampLit = true;
    addItem(state.inventory, ITEM_KEY);
    addItem(state.inventory, ITEM_OIL);
    state.keeperX = 452;
    state.keeperTargetX = 452;
    state.moves = 7;
    state.bestMoves = 7;
    return { t: 1.0 };
  }
  if (name === 'storm') {
    // Optional extra (not in shots.json): Night 2's gallery in the storm — rain over
    // the rail, the window stove in, and the keeper mid lens-swap errand: he has
    // seen the crack, drawn the spare lens from the shelf, and is carrying it back
    // to the lamp room, hotspots glinting, the objective banner up. Staged from a
    // real seeded Night 2 state.
    const n2 = beginNight(state, 2, { fresh: true });
    Object.assign(state, n2);
    state.location = 'gallery';
    state.flags.lensSeen = true;
    state.flags.shelfUnlocked = true;
    state.flags.lensTaken = true;
    addItem(state.inventory, ITEM_LENS);
    state.keeperX = 700;
    state.keeperTargetX = 700;
    state.moves = 5;
    state.dialogue = [];
    return { t: 1.0 };
  }
  if (name === 'cottage') {
    // The keeper's cottage on Night 2 (the concept sheet's warm interior): the
    // desk lantern lit, the bookshelves full, the keeper standing by the desk
    // reading the old photo's story aloud — portrait dialogue open over the
    // verb bar, the campaign's three items in the new inventory panel.
    const n2 = beginNight(state, 2, { fresh: true });
    Object.assign(state, n2);
    state.location = 'cottage';
    state.keeperX = 720;
    state.keeperTargetX = 720;
    state.moves = 4;
    state.dialogue = N2_PHOTO_LINES.slice();
    return { t: 3.2 };
  }
  if (name === 'lensstorm') {
    // Night 2's lamp room in the storm (the concept sheet's third panel): rain
    // over the glass, the keeper at the great lamp, and the moment he sees the
    // crack — the cracked-lens lines open in the portrait dialogue bar.
    const n2 = beginNight(state, 2, { fresh: true });
    Object.assign(state, n2);
    state.keeperX = 640;
    state.keeperTargetX = 640;
    state.moves = 1;
    state.dialogue = N2_LENS_CRACKED_LINES.slice();
    return { t: 5.3 };
  }
  if (name === 'nights') {
    // The title screen late in the campaign: nights 1–3 kept, the four-night
    // select line and the memory gallery's count both visible.
    state.screen = 'title';
    state.nightsDone = [1, 2, 3];
    state.trust = 85;
    state.memoryLines = [
      DIALOGUE_LINE,
      N2_NEST_GIFT_LINES.find((l) => l.memory).text,
      N3_GULL_GAVE_LINES.find((l) => l.memory).text,
    ];
    state.keeperX = 240;
    state.keeperTargetX = 240;
    return { t: 8.0 };
  }
  if (name === 'wreck') {
    // Night 3's gallery at the second branching choice: the sailor rescued and
    // treated, resting on the deck by the wreck — and the gull, hungry after
    // the storm, asking her question with both choice buttons showing. The
    // prompt entry is the gull's own memory line (the label prints beside it),
    // staged the way the letter choice above compresses prompt + choice into
    // one entry: every word on screen is a line the game itself speaks.
    const n3 = beginNight(state, 3, { fresh: true });
    Object.assign(state, n3);
    state.location = 'gallery';
    state.flags.wreckSeen = true;
    state.flags.sailorSpotted = true;
    state.flags.knowsKnot = true;
    state.flags.sailorRescued = true;
    state.flags.sailorTreated = true;
    state.flags.sailorHelped = true;
    addItem(state.inventory, ITEM_FISH);
    state.keeperX = 640;
    state.keeperTargetX = 640;
    state.moves = 9;
    state.dialogue = [{
      speaker: 'GULL',
      text: DIALOGUE_LINE,
      memory: true,
      choice: [{ label: 'Give the fish to the gull' }, { label: 'Keep the fish' }],
    }];
    return { t: 1.0 };
  }
  if (name === 'finale') {
    // Night 4's end screen on the best ending: the lamp lit, the gull on the
    // keeper's shoulder, the campaign's totals and the logbook's last page.
    const n4 = beginNight(state, 4, { fresh: true });
    Object.assign(state, n4);
    state.screen = 'end';
    state.lampLit = true;
    state.gullShoulder = true;
    state.dialogue = [];
    state.flags.letterRead = true;
    state.flags.stayChoice = 'stay';
    state.flags.endingId = 'endures';
    state.ending = { id: 'endures', name: 'THE LIGHT ENDURES' };
    state.trust = 95;
    state.moves = 9;
    state.campaignMoves = 41;
    state.nightsDone = [1, 2, 3, 4];
    state.logEntries = [...state.logEntries, N4_FINAL_LOG_ENTRIES.endures];
    state.keeperX = 185;
    state.keeperTargetX = 185;
    return { t: 4.6 };
  }
  // Any other name is the title: the painted lamp room, the lamp still cold, the keeper
  // standing clear of the how-to panel so the pair reads at a glance.
  state.screen = 'title';
  state.keeperX = 240;
  state.keeperTargetX = 240;
  return { t: 1.0 };
}
