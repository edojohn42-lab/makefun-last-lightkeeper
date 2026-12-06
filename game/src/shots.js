// The screenshot scenes behind ?shot=title|play|key|end. Each one sets a real game state
// — the same states a player reaches by playing — and freezes it, so every frame is what
// a short game really looks like, and the same name always gives the same frame.

import { GULL_FED_LINES, GULL_FETCH_LINES } from './dialogue.js';
import { ITEM_KEY, ITEM_OIL, addItem } from './inventory.js';
import { createGameState } from './scenes.js';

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
  // Any other name is the title: the painted lamp room, the lamp still cold, the keeper
  // standing clear of the how-to panel so the pair reads at a glance.
  state.screen = 'title';
  state.keeperX = 240;
  state.keeperTargetX = 240;
  return { t: 1.0 };
}
