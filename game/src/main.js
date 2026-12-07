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
import { applyChoice, beginGame, beginNight, createGameState, runPendingAction, stepGullFlight, stepKeeper, useHotspot } from './scenes.js';
import { loadCampaign, unlockedNights } from './nights.js';
import { playSound, setMuted } from './audio.js';
import { loadPaintedAssets, paintBackground, paintCottageBackground, paintEndingScene, paintGalleryBackground, paintGull, paintHatch, paintKeeper, paintKeeperFrames, paintKey, paintLogbook, paintOilCan, paintStairBackground, paintTitleScene } from './art.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');

/** The canvas keeps its 1280x800 shape at any window size, centred with dark bars. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

/** The painted sprites, built once: the room, the keeper, both gull poses, the props.
 * The AI-painted assets load first (each painter falls back to its code-drawn art if
 * an asset is missing, so the table below is built the same way either way). */
await loadPaintedAssets();
const sprites = {
  background: paintBackground(),
  backgroundGallery: paintGalleryBackground(false),
  backgroundGalleryStorm: paintGalleryBackground(true),
  backgroundStair: paintStairBackground(false),
  backgroundCottage: paintCottageBackground(false),
  keeper: paintKeeper(),
  keeperFrames: paintKeeperFrames(),
  gullPerched: paintGull(false),
  gullFlying: paintGull(true),
  logbook: paintLogbook(),
  hatchClosed: paintHatch(false),
  hatchOpen: paintHatch(true),
  oilCan: paintOilCan(),
  key: paintKey(),
  titleScene: paintTitleScene(),
  endingScene: paintEndingScene(),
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

// The saved campaign (if any) rides on the title state, so night-select and the
// memory gallery know what has been unlocked before any night begins.
const savedCampaign = loadCampaign();
if (savedCampaign) {
  state.nightsDone = savedCampaign.nightsDone ?? [];
  state.bestByNight = savedCampaign.bestByNight ?? {};
  state.trust = savedCampaign.trust ?? state.trust;
  state.memoryLines = savedCampaign.memoryLines ?? [];
}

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
  // Return to the title carrying the campaign record over (used by PLAY AGAIN
  // on the end screens and by Quit to Title / Main Menu in the new overlays).
  function returnToTitle() {
    const done = state;
    const fresh = createGameState();
    fresh.bestMoves = done.bestMoves;
    fresh.nightsDone = (done.nightsDone ?? []).slice();
    fresh.bestByNight = { ...(done.bestByNight ?? {}) };
    fresh.campaignMoves = done.campaignMoves ?? 0;
    fresh.trust = done.trust ?? fresh.trust;
    fresh.memoryLines = (done.memoryLines ?? []).slice();
    fresh.logEntries = (done.logEntries ?? []).slice();
    fresh.screen = 'title';
    fresh.keeperX = 240;
    fresh.keeperTargetX = 240;
    state = fresh;
    playSound('click');
    announce('The Last Lightkeeper. Every night is open — press 1–4, or G for what the gull remembers.');
  }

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
        // After the campaign's end screen, PLAY AGAIN returns to the title with
        // the campaign record carried over — every finished night stays open in
        // night-select (all four, once Night 4 is done) and the gallery keeps
        // every remembrance. (A mid-campaign end screen never reaches here:
        // Nights 1–3 finish on their night cards instead.)
        returnToTitle();
      },
      onVerb(id) {
        state.verb = id;
        playSound('click');
      },
      onMenuButton() {
        state.menuOpen = true;
        playSound('click');
      },
      onMenuAction(id) {
        state.menuOpen = false;
        if (id === 'restart') {
          state = state.night === 1 ? beginGame(state) : beginNight(state, state.night, { fresh: true });
        } else if (id === 'quit') {
          returnToTitle();
          return;
        }
        playSound('click');
      },
      onTitleMenu(id) {
        if (id === 'new') {
          state = beginGame(state);
          announce('Playing. Read the logbook, feed the gull, light the lamp.');
        } else if (id === 'continue') {
          const n = [1, 2, 3, 4].find((k) => !(state.nightsDone ?? []).includes(k)) ?? 4;
          if (n === 1) {
            state = beginGame(state);
            announce('Playing. Read the logbook, feed the gull, light the lamp.');
          } else {
            state = beginNight(state, n, { fresh: true });
            announce(`Night ${n} begins.`);
          }
        } else if (id === 'settings') {
          state.settingsOpen = true;
        } else if (id === 'quit') {
          state.quitOpen = true;
        }
        playSound('click');
      },
      onSettingsAction(id) {
        if (id === 'sound') {
          state.soundOff = !state.soundOff;
          setMuted(state.soundOff);
        }
        if (id === 'close') state.settingsOpen = false;
        playSound('click');
      },
      onDismissQuit() {
        state.quitOpen = false;
      },
      onFinaleButton(id) {
        if (id === 'again') {
          state = beginGame(state);
          announce('Playing. Read the logbook, feed the gull, light the lamp.');
        } else {
          returnToTitle();
          return;
        }
        playSound('click');
      },
      onNightcard() {
        const next = state.nextNight || 2;
        state = beginNight(state, next, { fresh: false });
        playSound('storm');
        announce(`Night ${next} begins.`);
      },
      onBeginNight(n) {
        if (n < 1 || n > unlockedNights(state)) return;
        if (n === 1) {
          state = beginGame(state);
        } else {
          state = beginNight(state, n, { fresh: true });
        }
        playSound('click');
        announce(`Night ${n} begins.`);
      },
      onGallery() {
        state.screen = 'gallery';
        playSound('page');
        announce('The Gull Remembers — every kindness, kept.');
      },
      onCloseGallery() {
        state.screen = 'title';
        playSound('page');
      },
      onChoice(index) {
        const event = applyChoice(state, index);
        if (event) playSound(event.sound);
        if (state.dialogue.length === 0) {
          const pending = runPendingAction(state);
          if (pending) playSound(pending.sound);
        }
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
