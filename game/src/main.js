// Boot and the one loop: input is read every frame, the keeper walks and the gull flies in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves between three
// screens: title, play and the ending. A click on a hotspot sends the keeper walking to
// it; when he arrives, the action runs at once — nothing ever makes the player wait.
//
// ?shot=title|play|key|end (with &seed=N, ignored) stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createInput } from './engine.js';
import { createRenderer } from './render.js';
import { beginGame, createGameState, runPendingAction, stepGullFlight, stepKeeper, useHotspot } from './scenes.js';
import { playSound } from './audio.js';
import { paintBackground, paintGull, paintHatch, paintKeeper, paintKey, paintLogbook, paintOilCan } from './art.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');

/** The canvas keeps its 1280x480 shape at any window size, centred with dark bars. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

/** The painted sprites, built once: the room, the keeper, both gull poses, the props. */
const sprites = {
  background: paintBackground(),
  keeper: paintKeeper(),
  gullPerched: paintGull(false),
  gullFlying: paintGull(true),
  logbook: paintLogbook(),
  hatchClosed: paintHatch(false),
  hatchOpen: paintHatch(true),
  oilCan: paintOilCan(),
  key: paintKey(),
};

const renderer = createRenderer(canvas);
let state = createGameState();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

state.bestMoves = readBest();

// A read-only handle for automated playtests (the starter exposes __shotReady the same way).
window.__lightkeeper = { getState: () => state };

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const staged = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, sprites, staged.t);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      window.__shotState = { screen: state.screen, moves: state.moves, lampLit: state.lampLit, fedGull: state.fedGull };
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let t = 0;
  let last = performance.now();
  let accumulator = 0;

  const input = createInput(
    canvas,
    {
      onHover(id) {
        state.hover = id;
      },
      onInteract() {},
      onBegin() {
        state = beginGame(state);
        playSound('click');
        announce('Playing. Read the logbook, feed the gull, light the lamp.');
      },
      onPlayAgain() {
        state = beginGame(state);
        playSound('click');
        announce('A new night begins. The lamp is cold again.');
      },
      onHotspot(hot) {
        state.keeperTargetX = hot.walkTo;
        state.pendingHotspot = hot.id;
        playSound('click');
      },
      onInventory(id) {
        const inv = state.inventory;
        inv.selected = inv.selected === id ? null : id;
        playSound('click');
      },
      onAdvance() {
        state.dialogue.shift();
        playSound('talk');
        if (state.dialogue.length === 0) {
          const event = runPendingAction(state);
          if (event) playSound(event.sound);
          if (state.screen === 'end') {
            saveBest(state.bestMoves);
            announce('The light is lit. The mail ship is safe.');
          }
        }
      },
      onCloseOverlay() {
        state.logOpen = false;
        playSound('page');
      },
      onWalkTo(x) {
        state.keeperTargetX = x;
        state.pendingHotspot = null;
      },
    },
    () => state,
  );
  void input;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    t += dt;
    if (state.screen === 'play') {
      accumulator += dt;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        stepGullFlight(state, STEP);
        const walking = stepKeeper(state, STEP);
        if (!walking && state.pendingHotspot) {
          const id = state.pendingHotspot;
          state.pendingHotspot = null;
          const event = useHotspot(state, id);
          if (event) playSound(event.sound);
        }
      }
    }
    renderer.draw(state, sprites, t);
  }

  // Leaving the tab pauses nothing — this game has no timers — but the keeper stops walking.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      state.keeperTargetX = state.keeperX;
      state.pendingHotspot = null;
    }
  });

  announce('The Last Lightkeeper. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
