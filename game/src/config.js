// Every tuning number and colour in one place. The playfield is a fixed 1280x480 logical
// area — the exact size of the screenshots — and the renderer scales it to the window, so no
// rule below depends on the screen size. One locked light direction (the great lamp) and one
// locked palette: dusk orange against deep teal.

export const FIELD = { width: 1280, height: 480, sceneHeight: 432, stripY: 432 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The keeper walks to a hotspot before using it, so a click answers at once and visibly. */
export const KEEPER = { speed: 320, homeX: 452, feetY: 430, width: 190, height: 258 };

/** Where the gull perches, and where it sits once it trusts the keeper. */
export const GULL = { perchX: 872, perchY: 296, shoulderX: 516, shoulderY: 196 };

export const PALETTE = {
  skyTop: '#16303e',
  skyMid: '#3d5a63',
  skyLow: '#e8823a',
  horizon: '#f7b267',
  seaDeep: '#0d3542',
  seaMid: '#14606b',
  seaLight: '#2a8a94',
  sun: '#ffb347',
  sunCore: '#ffe9a8',
  wall: '#1d2f36',
  wallWarm: '#3a2f26',
  wood: '#6b4a2f',
  woodDark: '#4a3220',
  woodLight: '#8a6238',
  brass: '#d9a441',
  brassBright: '#f2c94c',
  brassDark: '#8a6420',
  iron: '#2e3a40',
  ironLight: '#4a5a62',
  lampGlow: '#ffd98a',
  lampHot: '#fff3c4',
  parchment: '#f3e2b8',
  parchmentDark: '#d9bd85',
  ink: '#2e2118',
  text: '#f7ead0',
  muted: '#b9a98c',
  teal: '#0f3d4a',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best (fewest-moves) finish is kept between visits (this browser only). */
export const BEST_KEY = 'last-lightkeeper.best-moves';
