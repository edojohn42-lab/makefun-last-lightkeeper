// Every tuning number and colour in one place. The playfield is a fixed 1280x800 logical
// area — the exact size of the screenshots — and the renderer scales it to the window, so no
// rule below depends on the screen size. One locked light direction (the great lamp) and one
// locked palette: dusk orange against deep teal.

export const FIELD = { width: 1280, height: 800, sceneHeight: 752, stripY: 752 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The keeper walks to a hotspot before using it, so a click answers at once and visibly. */
export const KEEPER = { speed: 320, homeX: 452, feetY: 748, width: 331, height: 449 };

/** Where the gull perches, and where it sits once it trusts the keeper. */
export const GULL = { perchX: 872, perchY: 515, shoulderX: 516, shoulderY: 341 };

export const PALETTE = {
  skyTop: '#0C3B40',
  skyMid: '#12545B',
  skyLow: '#F5EDD8',
  horizon: '#F5EDD8',
  seaDeep: '#0C3B40',
  seaMid: '#12545B',
  seaLight: '#1B6E73',
  sun: '#F5EDD8',
  sunCore: '#FFFAEA',
  wall: '#0C3B40',
  wallWarm: '#12545B',
  wood: '#12545B',
  woodDark: '#0C3B40',
  woodLight: '#1B6E73',
  brass: '#F5EDD8',
  brassBright: '#FFFAEA',
  brassDark: '#DFCDA0',
  iron: '#0C3B40',
  ironLight: '#1B6E73',
  lampGlow: '#F5EDD8',
  lampHot: '#FFFAEA',
  parchment: '#F5EDD8',
  parchmentDark: '#DFCDA0',
  ink: '#07272B',
  text: '#F5EDD8',
  muted: '#9FB8AC',
  teal: '#0C3B40',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fewest-moves) finish is kept between visits (this browser only). */
export const BEST_KEY = 'last-lightkeeper.best-moves';

/** Where the campaign record is kept: nights finished, best moves per night, the gull's
 * carried trust and the memory lines unlocked so far. Read/written by nights.js only. */
export const CAMPAIGN_KEY = 'last-lightkeeper.campaign';

/** The dialogue panel's box, shared by render.js (which draws choice buttons inside it)
 * and engine.js (which hit-tests those buttons). One layout, defined once: the panel
 * the renderer already used, with the button row along its foot. */
export const CHOICE_LAYOUT = { x: 12, y: 628, w: 880, h: 124, btnY: 712, btnH: 32, btnInset: 128, btnGap: 12 };

/** Verb bar (bottom-right, over the wood band): five buttons in a row. */
export const VERB_LAYOUT = {
  y: 756, h: 40, w: 68, gap: 5,
  buttons: [
    { id: 'look', label: 'Look', x: 908, y: 756, w: 68, h: 40 },
    { id: 'take', label: 'Take', x: 981, y: 756, w: 68, h: 40 },
    { id: 'use', label: 'Use', x: 1054, y: 756, w: 68, h: 40 },
    { id: 'talk', label: 'Talk', x: 1127, y: 756, w: 68, h: 40 },
    { id: 'menu', label: 'Menu', x: 1200, y: 756, w: 68, h: 40 },
  ],
};

/** Vertical inventory panel (top-right). Rows grow with the items carried. */
export const INVENTORY_LAYOUT = { x: 1070, y: 8, w: 200, pad: 8, headerH: 26, cols: 4, slot: 40, gap: 8 };

export function inventoryPanelHeight(itemCount) {
  const L = INVENTORY_LAYOUT;
  const rows = Math.max(2, Math.min(3, Math.ceil(Math.max(0, itemCount) / L.cols) || 0));
  return L.pad + L.headerH + rows * (L.slot + L.gap) - L.gap + L.pad;
}

/** Title-screen menu (left column over the painted cliff scene). */
export const TITLE_MENU_LAYOUT = {
  x: 70, y: 486, w: 300, h: 38, gap: 10,
  items: [
    { id: 'new', label: 'New Game', x: 70, y: 486, w: 300, h: 38 },
    { id: 'continue', label: 'Continue', x: 70, y: 534, w: 300, h: 38 },
    { id: 'settings', label: 'Settings', x: 70, y: 582, w: 300, h: 38 },
    { id: 'quit', label: 'Quit', x: 70, y: 630, w: 300, h: 38 },
  ],
};

/** Settings overlay on the title screen. */
export const SETTINGS_LAYOUT = {
  panel: { x: 390, y: 264, w: 500, h: 272 },
  soundBtn: { id: 'sound', x: 700, y: 308, w: 110, h: 34 },
  closeBtn: { id: 'close', x: 565, y: 478, w: 150, h: 36 },
};

/** In-game pause menu overlay. */
export const MENU_LAYOUT = {
  panel: { x: 440, y: 288, w: 400, h: 224 },
  buttons: [
    { id: 'resume', label: 'Resume', x: 490, y: 344, w: 300, h: 38 },
    { id: 'restart', label: 'Restart Night', x: 490, y: 392, w: 300, h: 38 },
    { id: 'quit', label: 'Quit to Title', x: 490, y: 440, w: 300, h: 38 },
  ],
};

/** Finale (Night 4 ending) buttons, bottom-right over the ending scene. */
export const FINALE_BUTTONS = {
  again: { id: 'again', x: 846, y: 584, w: 190, h: 40 },
  menu: { id: 'menu', x: 1050, y: 584, w: 190, h: 40 },
};
