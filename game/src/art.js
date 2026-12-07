// The painted look, per object: every sprite starts as a vector silhouette, then gets a
// layered painterly treatment — directional gradients from the lamp, a noise texture clipped
// to the silhouette, a warm rim light on the lamp-facing edges, detail strokes and a soft
// shadow — and is pre-rendered once to an offscreen canvas. One locked light direction
// (the great lamp, centre frame) and one locked palette (dusk orange on deep teal); no
// flat or grey placeholders anywhere.

import { FIELD, PALETTE } from './config.js';

const TAU = Math.PI * 2;

/** A small tile of painterly grain, reused as a clipped overlay on every sprite. */
let noiseTile = null;
export function noiseCanvas() {
  if (noiseTile) return noiseTile;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const img = g.createImageData(128, 128);
  let seed = 1234567;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const v = 118 + (seed % 60);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  noiseTile = c;
  return c;
}

/* Deterministic brush RNG: the same strokes land in the same place on every load, so a
 * pre-rendered sprite never shimmers between frames. */
let brushSeed = 987654321;
function brand() {
  brushSeed = (brushSeed * 1103515245 + 12345) & 0x7fffffff;
  return brushSeed / 0x7fffffff;
}

/** Short broken brush strokes inside a rect; the caller clips to the silhouette first. */
export function brushStrokes(ctx, x, y, w, h, n, light = true) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i += 1) {
    const sx = x + brand() * w;
    const sy = y + brand() * h;
    const len = 5 + brand() * 13;
    const ang = -0.35 + brand() * 0.3; // strokes lean with the lamp light, upper centre
    const warm = light && brand() > 0.42;
    ctx.strokeStyle = warm ? 'rgba(255,214,140,1)' : 'rgba(6,26,34,1)';
    ctx.globalAlpha = 0.02 + brand() * 0.04;
    ctx.lineWidth = 1 + brand() * 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
}

/** Soft pigment blotches — the uneven body of hand-laid paint. */
function blotches(ctx, w, h, n) {
  for (let i = 0; i < n; i += 1) {
    const bx = brand() * w;
    const by = brand() * h;
    const br = 18 + brand() * 80;
    const warm = brand() > 0.5;
    const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    bg.addColorStop(0, warm ? 'rgba(255,196,110,0.10)' : 'rgba(8,34,44,0.12)');
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(bx - br, by - br, br * 2, br * 2);
  }
}

/** Grain, blotches and broken brushwork clipped to whatever was just painted on `ctx`
 * (source-atop keeps every mark inside the silhouette), plus the directional wash from
 * the lamp: warm where the light lands, deep teal in the shade. */
export function finishSprite(ctx, w, h, warmAlpha = 0.05) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 0.11;
  ctx.fillStyle = ctx.createPattern(noiseCanvas(), 'repeat');
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
  blotches(ctx, w, h, Math.max(3, Math.round((w * h) / 26000)));
  brushStrokes(ctx, 0, 0, w, h, Math.max(6, Math.round((w * h) / 1700)));
  ctx.globalAlpha = warmAlpha;
  const wash = ctx.createLinearGradient(0, 0, w, h);
  wash.addColorStop(0, 'rgba(255,190,90,0.9)');
  wash.addColorStop(0.6, 'rgba(255,190,90,0)');
  wash.addColorStop(1, 'rgba(10,50,60,0.55)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** A soft elliptical shadow under a sprite, painted onto the scene (not the sprite). */
export function groundShadow(ctx, cx, y, rx, ry, alpha = 0.35) {
  ctx.save();
  ctx.fillStyle = `rgba(7,39,43,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx, y, rx, ry, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** A four-point golden glint, the mark of a hotspot the player can use. */
export function drawGlint(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = F_HI;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  fcirc(ctx, x, y, r * 0.22, F_CREAM);
  ctx.restore();
}

/** Warm rim light along a polyline, on the lamp-facing side of a sprite. */
export function rimLight(ctx, points, color = 'rgba(255,205,110,0.9)', width = 3) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255,180,80,0.8)';
  ctx.shadowBlur = 6;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.stroke();
  ctx.restore();
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/* ---- Painted plate & sprite assets -------------------------------------------------
 * AI-painted storybook illustrations (Cio's painted technique) live in game/assets/.
 * loadPaintedAssets() fetches them once at boot; every painter below returns the
 * painted asset when it loaded and falls back to its own code-drawn painting when it
 * did not, so the game's structure is identical either way — only the art differs. */
const PAINTED = {};
const PAINTED_FILES = {
  'plate-title': 'plate-title.jpg',
  'plate-lamp': 'plate-lamp.jpg',
  'plate-cottage': 'plate-cottage.jpg',
  'plate-gallery': 'plate-gallery.jpg',
  'plate-stair': 'plate-stair.jpg',
  'plate-ending': 'plate-ending.jpg',
  'sprite-keeper': 'sprite-keeper.png',
  'sprite-gull-perched': 'sprite-gull-perched.png',
  'sprite-gull-flying': 'sprite-gull-flying.png',
  'sprite-sailor': 'sprite-sailor.png',
  'sprite-captain': 'sprite-captain.png',
  'sprite-lamp': 'sprite-lamp.png',
  'sprite-logbook': 'sprite-logbook.png',
  'sprite-key': 'sprite-key.png',
  'sprite-oilcan': 'sprite-oilcan.png',
  'sprite-ropecoil': 'sprite-ropecoil.png',
  'sprite-hatch-closed': 'sprite-hatch-closed.png',
  'sprite-hatch-open': 'sprite-hatch-open.png',
  'sprite-wreck': 'sprite-wreck.png',
  'portrait-keeper': 'portrait-keeper.jpg',
  'portrait-gull': 'portrait-gull.jpg',
  'portrait-sailor': 'portrait-sailor.jpg',
  'portrait-captain': 'portrait-captain.jpg',
  'icon-sardines': 'icon-sardines.png',
  'icon-key': 'icon-key.png',
  'icon-oil': 'icon-oil.png',
  'icon-lens': 'icon-lens.png',
  'icon-rope': 'icon-rope.png',
  'icon-compass': 'icon-compass.png',
  'icon-photo': 'icon-photo.png',
  'icon-aid': 'icon-aid.png',
  'icon-cloth': 'icon-cloth.png',
  'icon-nails': 'icon-nails.png',
  'icon-fish': 'icon-fish.png',
};


/* ——— HYBRID RESTYLE (Cio's direction, 2026-12-07) ———
   The scene art is now the hybrid technique of Cio's reference frame: clean
   digital illustration — painted richness (soft shading, rim light, detailed
   stone, metal and sea) carried on crisp vector-like shapes. The plates and
   sprites in game/assets/ were regenerated in that finish and are loaded by
   loadPaintedAssets(); every painter returns its asset when it loaded and
   falls back to the flat teal+cream code-drawn version (the F_ palette below)
   when it did not. Inventory icons are hybrid assets too (Cio, 2026-12-07):
   each item drawn in its own natural colours — brass, copper, sepia, steel —
   never teal glyphs; the flat glyphs remain only as the no-asset fallback. */
const F_INK = '#07272B';
const F_DEEP = '#0C3B40';
const F_MID = '#12545B';
const F_BRIGHT = '#1B6E73';
const F_PALE = '#7FA8A0';
const F_CREAM = '#F5EDD8';
const F_DIM = '#DFCDA0';
const F_HI = '#FFFAEA';
function fpoly(g, pts, fill) {
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fill();
}
function frect(g, x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
function fcirc(g, x, y, r, fill) { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function fellipse(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }

export function loadPaintedAssets() {
  const jobs = [];
  for (const [key, file] of Object.entries(PAINTED_FILES)) {
    // icons load too: each item in its own natural colours (see paintIcon)
    jobs.push(new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { PAINTED[key] = img; resolve(); };
      img.onerror = () => resolve();
      img.src = `assets/${file}`;
    }));
  }
  return Promise.all(jobs);
}

/** The hybrid asset for `key` drawn into a fresh w×h canvas, or null when it
 * did not load — the painter then falls back to its flat code-drawn version. */
function assetCanvas(key, w, h) {
  const img = PAINTED[key];
  if (!img) return null;
  const c = canvas(w, h);
  c.getContext('2d').drawImage(img, 0, 0, w, h);
  return c;
}

/** Draw a flat fallback painted at the old 480-field proportions into the
 * new logical size (both axes scale by the same factor, so nothing distorts). */
function upscale(c, w, h) {
  if (c.width === w && c.height === h) return c;
  const o = canvas(w, h);
  o.getContext('2d').drawImage(c, 0, 0, w, h);
  return o;
}

/** The lamp room itself: dusk sky and teal sea through three arched windows, the warm sun
 * low on the horizon, a distant mail ship, wood floor and the keeper's desk. Static: it is
 * painted once and reused every frame; the lamp, the keeper, the gull and the hotspots are
 * drawn over it. */
export function paintBackground() {
  const W = FIELD.width;
  const H = FIELD.sceneHeight;
  const a = assetCanvas('plate-lamp', W, H);
  if (a) return a;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  g.scale(1, H / 432); // flat fallback: old 432-space art, stretched to the taller field
  // FLAT LAMP ROOM: deep-teal wall, three arched windows on a cream dusk, a
  // bright-teal sea, an ink ship in the right window, a mid-teal floor. The
  // lamp (drawn live) stands silhouetted against the middle window.
  frect(g, 0, 0, W, H, F_DEEP);
  const win = (x, sun) => {
    frect(g, x, 40, 240, 262, F_CREAM);
    frect(g, x, 218, 240, 84, F_BRIGHT);
    g.fillStyle = F_MID;
    for (let i = 0; i < 4; i += 1) g.fillRect(x + 18 + i * 56, 240 + (i % 2) * 22, 30, 4);
    if (sun) fcirc(g, x + 120, 128, 34, F_HI);
    g.strokeStyle = F_INK;
    g.lineWidth = 14;
    g.strokeRect(x - 7, 33, 254, 276);
    g.lineWidth = 8;
    g.beginPath(); g.moveTo(x + 120, 40); g.lineTo(x + 120, 302); g.stroke();
    g.beginPath(); g.moveTo(x, 168); g.lineTo(x + 240, 168); g.stroke();
    frect(g, x - 14, 302, 268, 12, F_INK);
  };
  win(110, false); win(520, true); win(930, false);
  // the ship silhouette in the right window
  fpoly(g, [990, 246, 1090, 246, 1072, 262, 1006, 262], F_INK);
  frect(g, 1032, 220, 6, 26, F_INK);
  fpoly(g, [1038, 220, 1038, 235, 1060, 235], F_INK);
  // floor: mid teal with ink plank seams, an ink baseboard
  frect(g, 0, 330, W, H - 330, F_MID);
  g.fillStyle = F_INK;
  for (let i = 0; i < 8; i += 1) g.fillRect(0, 332 + i * 13, W, 2);
  frect(g, 0, 326, W, 6, F_INK);
  // a low ink desk block at the front-left; the logbook rests on its shelf line
  frect(g, 120, 360, 240, 8, F_INK);
  frect(g, 96, 368, 300, 64, F_INK);
  frect(g, 96, 368, 300, 8, F_DEEP);
  return c;
}

/** The keeper: white beard, navy peacoat, brass lantern in one hand, tall keeper's cap —
 * one recognisable silhouette. Lamp light warms his right side; his left stays teal-dark. */
export function paintKeeper() {
  const a = assetCanvas('sprite-keeper', 331, 449);
  if (a) return a;
  const W = 190;
  const H = 258;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  const cx = 95;
  // FLAT KEEPER: deep-teal coat, cream sweater and face, pale-teal beard, ink
  // cap and boots. Legs sit below the walk-frame split (74%) so
  // paintKeeperFrames can stride them.
  frect(g, 87, 78, 16, 20, F_CREAM); // neck
  // trousers + boots
  frect(g, 72, 200, 20, 44, F_DEEP);
  frect(g, 100, 200, 20, 44, F_DEEP);
  frect(g, 65, 242, 29, 14, F_INK);
  frect(g, 97, 242, 29, 14, F_INK);
  // coat with a mid-teal shade step on the right half
  fpoly(g, [62, 96, 128, 96, 140, 202, 50, 202], F_DEEP);
  fpoly(g, [95, 96, 128, 96, 140, 202, 95, 202], F_MID);
  // cream sweater V, buttons, ink belt with a cream buckle
  fpoly(g, [80, 96, 110, 96, 95, 138], F_CREAM);
  fcirc(g, 95, 148, 3.4, F_HI);
  fcirc(g, 95, 162, 3.4, F_HI);
  frect(g, 52, 176, 86, 10, F_INK);
  frect(g, 88, 175, 14, 12, F_CREAM);
  // arms: left at his side, right holding the lantern out
  fpoly(g, [62, 100, 47, 108, 51, 168, 66, 170], F_DEEP);
  fcirc(g, 57, 174, 8, F_CREAM);
  fpoly(g, [128, 100, 147, 116, 153, 148, 138, 152], F_MID);
  fcirc(g, 157, 176, 7, F_CREAM);
  // the lantern: ink frame, cream-hot glass
  frect(g, 140, 148, 24, 30, F_INK);
  frect(g, 144, 153, 16, 20, F_HI);
  frect(g, 146, 142, 12, 6, F_INK);
  // head: cream face, pale-teal beard, ink cap
  fcirc(g, cx, 60, 23, F_CREAM);
  fellipse(g, cx, 78, 17, 14, F_PALE);
  fpoly(g, [86, 62, 104, 62, 95, 74], F_CREAM); // nose bridge over the beard
  fcirc(g, 86, 54, 2.8, F_INK);
  fcirc(g, 104, 54, 2.8, F_INK);
  frect(g, 80, 46, 12, 3, F_MID);
  frect(g, 98, 46, 12, 3, F_MID);
  fpoly(g, [72, 46, 118, 46, 112, 30, 78, 30], F_INK); // cap dome
  frect(g, 66, 44, 58, 6, F_INK); // cap brim
  return upscale(c, 331, 449);
}

/* ---- Keeper walk cycle -------------------------------------------------------------
 * Four frames derived from the one painted keeper: the legs below the coat hem are
 * split at the body's midline and shifted into opposite strides (the coat, redrawn
 * over the seam, hides the join), so frame sequence [stride A, neutral, stride B,
 * neutral] walks without sliding. Deterministic — the same frames on every load. */
let keeperFramesCache = null;
export function paintKeeperFrames() {
  if (keeperFramesCache) return keeperFramesCache;
  const base = paintKeeper();
  const W = base.width;
  const H = base.height;
  const split = Math.round(H * 0.74);
  const cover = Math.round(H * 0.80);
  const mid = Math.round(W * 0.5);
  const step = Math.max(6, Math.round(W * 0.035));
  function stride(dxL, dxR, dyL, dyR) {
    const c = canvas(W, H);
    const g = c.getContext('2d');
    g.drawImage(base, 0, split, mid, H - split, dxL, split + dyL, mid, H - split);
    g.drawImage(base, mid, split, W - mid, H - split, mid + dxR, split + dyR, W - mid, H - split);
    g.drawImage(base, 0, 0, W, cover, 0, 0, W, cover);
    return c;
  }
  keeperFramesCache = [stride(step, -step, 0, -2), base, stride(-step, step, -2, 0), base];
  return keeperFramesCache;
}

/** The gull: large, white, yellow beak, one yellow eye — perched, or wings spread in flight. */
export function paintGull(flying) {
  const a = assetCanvas(flying ? 'sprite-gull-flying' : 'sprite-gull-perched', flying ? 331 : 261, flying ? 209 : 202);
  if (a) return a;
  const W = flying ? 190 : 150;
  const H = flying ? 120 : 116;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  // FLAT GULL: cream body, pale-teal wing steps, a mid-teal beak, ink eye.
  if (!flying) {
    fpoly(g, [8, 62, 42, 50, 44, 80, 14, 82], F_PALE); // tail fan
    fellipse(g, 76, 74, 54, 33, F_DIM); // belly shade step
    fellipse(g, 76, 66, 54, 33, F_CREAM); // body
    g.fillStyle = F_PALE; // folded wing, one curved sweep
    g.beginPath();
    g.moveTo(48, 52);
    g.quadraticCurveTo(84, 36, 112, 58);
    g.quadraticCurveTo(96, 80, 58, 78);
    g.quadraticCurveTo(46, 66, 48, 52);
    g.fill();
    fpoly(g, [96, 46, 112, 58, 100, 68, 88, 54], F_MID); // wing tip
    fcirc(g, 118, 34, 18, F_CREAM); // head
    fcirc(g, 124, 30, 3.2, F_INK); // eye
    fpoly(g, [134, 29, 150, 36, 134, 41], F_MID); // beak
    frect(g, 66, 100, 4, 13, F_INK);
    frect(g, 88, 100, 4, 13, F_INK);
    frect(g, 60, 111, 14, 3, F_INK);
    frect(g, 82, 111, 14, 3, F_INK);
  } else {
    fpoly(g, [92, 56, 28, 12, 12, 22, 56, 62], F_CREAM); // left wing
    fpoly(g, [92, 62, 38, 28, 28, 40, 64, 68], F_PALE); // left underside step
    fpoly(g, [98, 56, 162, 12, 178, 22, 134, 62], F_CREAM); // right wing
    fpoly(g, [98, 62, 152, 28, 162, 40, 126, 68], F_PALE);
    fpoly(g, [28, 12, 12, 22, 30, 26], F_MID); // wing tips
    fpoly(g, [162, 12, 178, 22, 160, 26], F_MID);
    fpoly(g, [64, 58, 36, 50, 36, 74, 64, 70], F_PALE); // tail fan
    fellipse(g, 95, 66, 34, 16, F_CREAM); // body
    fcirc(g, 128, 58, 13, F_CREAM); // head
    fcirc(g, 132, 55, 2.6, F_INK);
    fpoly(g, [140, 53, 157, 59, 140, 64], F_MID); // beak
  }
  return upscale(c, flying ? 331 : 261, flying ? 209 : 202);
}

/** The ship's logbook on the desk: leather cover, brass corners, a ribbon. */
export function paintLogbook() {
  const a = assetCanvas('sprite-logbook', 167, 115);
  if (a) return a;
  const c = canvas(96, 66);
  const g = c.getContext('2d');
  // FLAT LOGBOOK: deep-teal cover, cream pages, ink spine.
  frect(g, 4, 6, 88, 54, F_DEEP);
  frect(g, 13, 12, 76, 44, F_CREAM);
  frect(g, 4, 6, 10, 54, F_INK);
  frect(g, 24, 24, 44, 5, F_MID);
  frect(g, 24, 36, 36, 5, F_PALE);
  frect(g, 24, 47, 40, 4, F_DIM);
  fcirc(g, 86, 33, 4, F_CREAM);
  return upscale(c, 167, 115);
}

/** The iron hatch in the floor, closed (brass wheel) or swung open (dark stores below). */
export function paintHatch(open) {
  const a = assetCanvas(open ? 'sprite-hatch-open' : 'sprite-hatch-closed', 418, 167);
  if (a) return a;
  const c = canvas(240, 96);
  const g = c.getContext('2d');
  // FLAT HATCH: a mid-teal iron plate in perspective; open shows the ink dark.
  if (!open) {
    fpoly(g, [8, 8, 232, 8, 246, 88, -6, 88], F_INK);
    fpoly(g, [16, 15, 224, 15, 236, 82, 4, 82], F_MID);
    frect(g, 30, 28, 180, 4, F_DEEP);
    frect(g, 34, 66, 172, 4, F_DEEP);
    g.strokeStyle = F_DIM;
    g.lineWidth = 6;
    g.beginPath(); g.arc(120, 48, 13, 0, TAU); g.stroke();
    for (const [rx, ry] of [[28, 24], [212, 24], [24, 74], [216, 74]]) fcirc(g, rx, ry, 3.4, F_PALE);
  } else {
    fpoly(g, [8, 8, 232, 8, 246, 88, -6, 88], F_INK);
    fpoly(g, [24, 22, 216, 22, 226, 80, 14, 80], '#04161A');
    // the lid, swung up: a mid-teal plate leaning back over the top edge
    fpoly(g, [30, 20, 210, 20, 196, -16, 44, -16], F_MID);
    frect(g, 44, 2, 152, 4, F_DEEP);
  }
  return upscale(c, 418, 167);
}

/** The oil can that waits inside the stores hatch. */
export function paintOilCan() {
  const a = assetCanvas('sprite-oilcan', 111, 146);
  if (a) return a;
  const c = canvas(64, 84);
  const g = c.getContext('2d');
  // FLAT OIL CAN: bright-teal body, mid shade step, ink spout, cream label.
  frect(g, 10, 30, 40, 50, F_BRIGHT);
  frect(g, 30, 30, 20, 50, F_MID);
  frect(g, 10, 23, 40, 8, F_DEEP);
  fpoly(g, [43, 25, 57, 5, 63, 9, 52, 29], F_DEEP);
  fcirc(g, 58, 6, 4, F_CREAM);
  frect(g, 16, 44, 28, 17, F_CREAM);
  fcirc(g, 30, 52, 5.5, F_DEEP);
  return upscale(c, 111, 146);
}

/** The brass key, lying on the rail after the gull drops it. */
export function paintKey() {
  const a = assetCanvas('sprite-key', 132, 77);
  if (a) return a;
  const c = canvas(76, 44);
  const g = c.getContext('2d');
  // FLAT KEY: a bold cream key with an ink under-stroke so it reads on teal.
  g.save();
  g.translate(38, 22);
  g.rotate(-0.25);
  g.strokeStyle = F_INK;
  g.lineWidth = 11;
  g.beginPath(); g.arc(-13, 0, 9, 0, TAU); g.stroke();
  frect(g, -6, -5, 38, 10, F_INK);
  g.strokeStyle = F_CREAM;
  g.lineWidth = 7;
  g.beginPath(); g.arc(-13, 0, 9, 0, TAU); g.stroke();
  frect(g, -5, -3.5, 36, 7, F_CREAM);
  frect(g, 17, 3, 6, 9, F_CREAM);
  frect(g, 26, 3, 6, 12, F_CREAM);
  g.restore();
  return upscale(c, 132, 77);
}

/** The great lamp's brass pedestal and Fresnel lens housing, drawn each frame so the beam
 * and the glow can move; `lit` chooses cold glass or a burning lens. */
export function drawLamp(ctx, t, lit) {
  const cx = 640;
  const lensY = 258;
  const lampImg = PAINTED['sprite-lamp'];
  if (lampImg) {
    // HYBRID GREAT LAMP: the illustrated brass-and-iron lamp (the asset is
    // composed so its lens centre sits at (cx, lensY), its base on the floor
    // line); the halo, the burning glass and the sweeping beam stay live.
    fellipse(ctx, cx, 675, 129, 16, 'rgba(7,39,43,0.35)');
    const glow = lit ? 0.5 + 0.1 * Math.sin(t * 2.2) : 0.08;
    const halo = ctx.createRadialGradient(cx, lensY, 17, cx, lensY, 261);
    halo.addColorStop(0, `rgba(245,237,216,${glow})`);
    halo.addColorStop(1, 'rgba(245,237,216,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - 261, lensY - 261, 522, 522);
    ctx.drawImage(lampImg, cx - 261, lensY - 272, 522, 696);
    if (lit) {
      const bloom = ctx.createRadialGradient(cx, lensY, 3, cx, lensY, 90);
      bloom.addColorStop(0, 'rgba(255,250,234,0.85)');
      bloom.addColorStop(0.55, 'rgba(245,237,216,0.45)');
      bloom.addColorStop(1, 'rgba(245,237,216,0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(cx - 90, lensY - 90, 180, 180);
      const sweep = Math.sin(t * 0.35) * 0.35;
      ctx.save();
      ctx.translate(cx, lensY);
      ctx.rotate(sweep);
      fpoly(ctx, [0, -45, 640, -191, 640, 191, 0, 45], 'rgba(245,237,216,0.15)');
      fpoly(ctx, [0, -26, 640, -111, 640, 111, 0, 26], 'rgba(255,250,234,0.20)');
      ctx.restore();
    } else {
      fcirc(ctx, cx, lensY, 71, 'rgba(12,59,64,0.16)');
    }
    return;
  }
  // FLAT GREAT LAMP: deep-teal pedestal and crown, an ink housing ring, a
  // cream lens when lit (pale-teal glass when dark), a flat cream beam wedge.
  fellipse(ctx, cx, 675, 129, 16, 'rgba(7,39,43,0.35)');
  frect(ctx, cx - 59, 435, 118, 212, F_DEEP);
  frect(ctx, cx - 45, 456, 90, 77, F_MID);
  frect(ctx, cx - 45, 550, 90, 77, F_MID);
  frect(ctx, cx - 80, 637, 160, 17, F_INK);
  fellipse(ctx, cx, 658, 108, 16, F_DEEP);
  fpoly(ctx, [cx - 101, 115, cx + 101, 115, cx + 77, 80, cx - 77, 80], F_DEEP);
  fcirc(ctx, cx, 73, 12, F_CREAM);
  frect(ctx, cx - 17, 97, 35, 24, F_INK);
  frect(ctx, cx - 24, 407, 49, 31, F_INK);
  // halo: the one sanctioned radial — light, not texture
  const glow = lit ? 0.5 + 0.1 * Math.sin(t * 2.2) : 0.08;
  const halo = ctx.createRadialGradient(cx, lensY, 17, cx, lensY, 261);
  halo.addColorStop(0, `rgba(245,237,216,${glow})`);
  halo.addColorStop(1, 'rgba(245,237,216,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - 261, lensY - 261, 522, 522);
  fcirc(ctx, cx, lensY, 160, F_INK);
  fcirc(ctx, cx, lensY, 143, F_DEEP);
  if (lit) {
    fcirc(ctx, cx, lensY, 115, F_CREAM);
    fcirc(ctx, cx, lensY, 77, F_HI);
    ctx.strokeStyle = 'rgba(12,59,64,0.35)';
    ctx.lineWidth = 5;
    for (const r of [97, 59]) { ctx.beginPath(); ctx.arc(cx, lensY, r, 0, TAU); ctx.stroke(); }
    const bloom = ctx.createRadialGradient(cx, lensY, 3, cx, lensY, 80);
    bloom.addColorStop(0, 'rgba(255,250,234,0.55)');
    bloom.addColorStop(1, 'rgba(255,250,234,0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(cx - 80, lensY - 80, 160, 160);
    // the beam: two nested flat cream wedges on the slow sweep
    const sweep = Math.sin(t * 0.35) * 0.35;
    ctx.save();
    ctx.translate(cx, lensY);
    ctx.rotate(sweep);
    fpoly(ctx, [0, -45, 640, -191, 640, 191, 0, 45], 'rgba(245,237,216,0.15)');
    fpoly(ctx, [0, -26, 640, -111, 640, 111, 0, 26], 'rgba(255,250,234,0.20)');
    ctx.restore();
  } else {
    fcirc(ctx, cx, lensY, 115, F_PALE);
    fcirc(ctx, cx, lensY, 77, F_BRIGHT);
    ctx.strokeStyle = 'rgba(7,39,43,0.4)';
    ctx.lineWidth = 5;
    for (const r of [97, 59]) { ctx.beginPath(); ctx.arc(cx, lensY, r, 0, TAU); ctx.stroke(); }
  }
}

/* ---- The campaign locations ------------------------------------------------------
 * Each is a full 1280x432 painted scene in the same locked palette and lamp light as
 * paintBackground: layered gradients first, then texture (brushStrokes / finishSprite),
 * then rim light on the lamp-facing edges. `storm` darkens the sky, streaks the rain
 * and whitens the sea — deterministic strokes only, so staged frames never shimmer. */

function stormSky(g, W, top = '#0d222e', mid = '#2c4650', low = '#c96a2e') {
  const sky = g.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, top);
  sky.addColorStop(0.5, mid);
  sky.addColorStop(0.85, low);
  sky.addColorStop(1, PALETTE.horizon);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, 330);
  g.save();
  for (let i = 0; i < 70; i += 1) {
    const by = brand() * 300;
    const bx = brand() * W;
    g.strokeStyle = by > 200 ? 'rgba(255,170,90,1)' : 'rgba(150,180,190,1)';
    g.globalAlpha = 0.03 + brand() * 0.04;
    g.lineWidth = 2 + brand() * 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(bx, by);
    g.lineTo(bx + 60 + brand() * 170, by + (brand() - 0.5) * 3);
    g.stroke();
  }
  g.restore();
}

function duskSea(g, W, stormy = false) {
  const sea = g.createLinearGradient(0, 300, 0, 432);
  sea.addColorStop(0, PALETTE.seaMid);
  sea.addColorStop(0.5, PALETTE.seaDeep);
  sea.addColorStop(1, '#08222c');
  g.fillStyle = sea;
  g.fillRect(0, 300, W, 132);
  g.save();
  g.lineCap = 'round';
  for (let i = 0; i < (stormy ? 90 : 46); i += 1) {
    const wx = (i * 97 + 31) % 1240 + 20;
    const wy = 310 + ((i * 53) % 112);
    const wl = 26 + ((i * 29) % 44);
    g.strokeStyle = stormy && i % 3 === 0 ? 'rgba(235,250,250,0.6)' : 'rgba(120,200,205,0.35)';
    g.globalAlpha = 0.16 + ((i * 7) % 10) / 38;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(wx, wy);
    g.quadraticCurveTo(wx + wl / 2, wy - (stormy ? 7 : 4), wx + wl, wy);
    g.stroke();
  }
  g.restore();
}

/** Rain: fixed diagonal streaks (seeded by index, never by clock) for storm frames. */
export function paintRain(ctx, W, H, count = 110) {
  ctx.save();
  ctx.strokeStyle = 'rgba(165,195,185,0.55)';
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const rx = (i * 173 + 41) % W;
    const ry = (i * 97 + 13) % H;
    ctx.globalAlpha = 0.10 + ((i * 7) % 10) / 45;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 7, ry + 22);
    ctx.stroke();
  }
  ctx.restore();
}

/** OUTER GALLERY: the circular balcony — iron rail in a sweeping arc, the gull's old
 * nest on the rail, a brass telescope, coiled sail cloth, the gallery window (broken
 * under storm), open sea and sky, the lamp-room door and the stair down. */
export function paintGalleryBackground(storm = false) {
  const W = FIELD.width;
  const H = FIELD.sceneHeight;
  const a = assetCanvas('plate-gallery', W, H);
  if (a) {
    if (storm) {
      const g = a.getContext('2d');
      frect(g, 0, 0, W, H, 'rgba(7,39,43,0.22)');
      paintRain(g, W, H, 130);
    }
    return a;
  }
  const c = canvas(W, H);
  const g = c.getContext('2d');
  g.scale(1, H / 432); // flat fallback: old 432-space art, stretched to the taller field
  // FLAT OUTER GALLERY: cream dusk sky over a bright-teal sea (deep teal and
  // mid teal under storm), an ink railing and door, a dark deck.
  if (!storm) {
    frect(g, 0, 0, W, 218, F_CREAM);
    fcirc(g, 1080, 84, 30, F_HI);
    frect(g, 0, 218, W, 118, F_BRIGHT);
    g.fillStyle = F_MID;
    for (let i = 0; i < 12; i += 1) g.fillRect(30 + i * 108, 244 + (i % 3) * 26, 44, 4);
    g.fillStyle = F_HI;
    for (let i = 0; i < 7; i += 1) g.fillRect(90 + i * 170, 232 + (i % 2) * 34, 22, 3);
    // a distant headland on the horizon, right side
    fpoly(g, [930, 218, 1060, 178, 1210, 196, 1280, 218], F_MID);
  } else {
    frect(g, 0, 0, W, 218, F_DEEP);
    fellipse(g, 240, 62, 190, 26, F_MID);
    fellipse(g, 760, 40, 230, 30, F_INK);
    fellipse(g, 1130, 76, 180, 24, F_MID);
    frect(g, 0, 218, W, 118, F_MID);
    g.fillStyle = F_PALE;
    for (let i = 0; i < 12; i += 1) g.fillRect(30 + i * 108, 244 + (i % 3) * 26, 44, 4);
  }
  frect(g, 0, 214, W, 5, F_INK);
  // deck: deep teal with ink plank seams
  frect(g, 0, 336, W, H - 336, F_DEEP);
  g.fillStyle = F_INK;
  for (let i = 0; i < 7; i += 1) g.fillRect(0, 338 + i * 14, W, 2);
  frect(g, 0, 331, W, 6, F_INK);
  // railing: ink posts and two rails against the sea
  for (let x = 16; x < W; x += 128) frect(g, x, 288, 8, 48, F_INK);
  frect(g, 0, 284, W, 7, F_INK);
  frect(g, 0, 308, W, 5, F_INK);
  // the lamp-room door, left: an ink block with a cream porthole
  frect(g, 52, 196, 124, 140, F_INK);
  frect(g, 60, 204, 108, 132, F_DEEP);
  fcirc(g, 114, 244, 14, storm ? F_PALE : F_CREAM);
  fcirc(g, 152, 292, 4, F_CREAM);
  frect(g, 44, 336, 140, 10, F_INK);
  // the gull's nest on the rail, right of centre
  fellipse(g, 1085, 300, 30, 11, F_DEEP);
  g.strokeStyle = F_INK;
  g.lineWidth = 3;
  for (const dx of [-18, -6, 8, 20]) {
    g.beginPath(); g.moveTo(1085 + dx, 292); g.lineTo(1085 + dx + 4, 302); g.stroke();
  }
  if (storm) paintRain(g, W, H, 130);
  return c;
}

/** SPIRAL STAIR: the stone shaft — steps spiralling down into teal dark, a small window
 * per landing, the lens shelf with its brass lock, the bell rope, a folded note. */
export function paintStairBackground(storm = false) {
  const W = FIELD.width;
  const H = FIELD.sceneHeight;
  const a = assetCanvas('plate-stair', W, H);
  if (a) {
    if (storm) paintRain(a.getContext('2d'), W, H, 40);
    return a;
  }
  const c = canvas(W, H);
  const g = c.getContext('2d');
  g.scale(1, H / 432); // flat fallback: old 432-space art, stretched to the taller field
  // FLAT SPIRAL STAIR: deep-teal wall, a cream window and light shaft, a
  // staircase of mid-teal steps climbing right, an ink rail, and the folded
  // note pinned on the wall above the second step.
  frect(g, 0, 0, W, H, F_DEEP);
  // window + shaft
  frect(g, 46, 36, 96, 110, storm ? F_PALE : F_CREAM);
  g.strokeStyle = F_INK;
  g.lineWidth = 8;
  g.strokeRect(42, 32, 104, 118);
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(94, 36); g.lineTo(94, 146); g.stroke();
  g.beginPath(); g.moveTo(46, 91); g.lineTo(142, 91); g.stroke();
  fpoly(g, [60, 150, 140, 150, 330, 320, 190, 336], storm ? 'rgba(165,195,185,0.10)' : 'rgba(245,237,216,0.16)');
  // floor strip along the bottom
  frect(g, 0, 388, W, H - 388, F_INK);
  // the steps: seven mid-teal blocks climbing to the right
  for (let i = 0; i < 7; i += 1) {
    const x = 300 + i * 128;
    const top = 372 - i * 40;
    frect(g, x, top, 128, 388 - top, F_MID);
    frect(g, x, top, 128, 8, F_BRIGHT);
    frect(g, x, top, 5, 388 - top, F_INK);
  }
  // the rail: a thick ink diagonal with posts
  fpoly(g, [292, 330, 1180, 58, 1186, 70, 298, 344], F_INK);
  for (let i = 0; i < 6; i += 1) {
    const x = 356 + i * 128;
    const top = 330 - i * 40;
    frect(g, x, top, 6, 388 - top - 6, F_INK);
  }
  // the folded note: a small cream paper pinned above the second step
  g.save();
  g.translate(338, 206);
  g.rotate(-0.08);
  frect(g, -13, -10, 26, 20, F_CREAM);
  frect(g, -13, -10, 26, 4, F_DIM);
  g.restore();
  fcirc(g, 338, 198, 2.6, F_HI);
  if (storm) paintRain(g, W, H, 40);
  return c;
}

/** KEEPER'S COTTAGE: the warm foot of the tower — hearth with a real fire, the kitchen
 * pot, the tool chest, the framed old photo, the first-aid box, a window to the shore. */
export function paintCottageBackground(storm = false) {
  const W = FIELD.width;
  const H = FIELD.sceneHeight;
  const a = assetCanvas('plate-cottage', W, H);
  if (a) {
    if (storm) {
      const g = a.getContext('2d');
      frect(g, 0, 0, W, H, 'rgba(12,59,64,0.12)');
      paintRain(g, W, H, 30);
    }
    return a;
  }
  const c = canvas(W, H);
  const g = c.getContext('2d');
  g.scale(1, H / 432); // flat fallback: old 432-space art, stretched to the taller field
  // FLAT KEEPER'S COTTAGE: cream walls (the one cream-dominant interior), a
  // deep-teal floor, an ink stove with a cream fire, a teal bookcase.
  frect(g, 0, 0, W, 332, F_CREAM);
  frect(g, 0, 332, W, H - 332, F_DEEP);
  g.fillStyle = F_INK;
  for (let i = 0; i < 7; i += 1) g.fillRect(0, 334 + i * 14, W, 2);
  frect(g, 0, 328, W, 6, F_INK);
  // window, left: night teal with a cream moon (mid teal under storm)
  frect(g, 70, 60, 150, 170, storm ? F_MID : F_DEEP);
  fcirc(g, 112, 102, 16, F_CREAM);
  fcirc(g, 178, 150, 2.6, F_CREAM);
  fcirc(g, 140, 186, 2, F_CREAM);
  g.strokeStyle = F_INK;
  g.lineWidth = 8;
  g.strokeRect(66, 56, 158, 178);
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(145, 60); g.lineTo(145, 230); g.stroke();
  g.beginPath(); g.moveTo(70, 145); g.lineTo(220, 145); g.stroke();
  // the stove: ink body and pipe, a cream fire behind the door bars
  frect(g, 512, 56, 26, 142, F_INK);
  frect(g, 452, 196, 150, 196, F_INK);
  frect(g, 460, 204, 134, 10, F_DEEP);
  fcirc(g, 527, 320, 21, F_HI);
  fcirc(g, 527, 320, 13, F_CREAM);
  frect(g, 492, 282, 70, 8, F_INK);
  frect(g, 492, 344, 70, 8, F_INK);
  fellipse(g, 527, 190, 30, 13, F_DEEP); // the kettle
  fpoly(g, [552, 184, 570, 172, 574, 178, 558, 192], F_DEEP);
  // the bookcase, right: deep frame, mid back, cream-and-teal spines
  frect(g, 880, 84, 320, 248, F_DEEP);
  frect(g, 896, 100, 288, 216, F_MID);
  const spineCols = [F_CREAM, F_BRIGHT, F_PALE, F_DIM, F_CREAM, F_PALE, F_BRIGHT, F_DIM];
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const base = 164 + shelf * 64;
    let bx = 906;
    let k = shelf * 3;
    while (bx < 1150) {
      const bw = 16 + ((k * 7) % 13);
      frect(g, bx, base - 46, bw, 46, spineCols[k % spineCols.length]);
      bx += bw + 5;
      k += 1;
    }
    frect(g, 896, base, 288, 7, F_INK);
  }
  // the table, front-left: deep top and legs, a candle and a mug
  frect(g, 120, 330, 300, 14, F_DEEP);
  frect(g, 140, 344, 14, 88, F_DEEP);
  frect(g, 386, 344, 14, 88, F_DEEP);
  frect(g, 258, 312, 6, 18, F_CREAM);
  fcirc(g, 261, 305, 5, F_HI);
  frect(g, 300, 316, 20, 14, F_BRIGHT);
  // the hanging lamp: ink cord and shade, a cream-hot bulb
  frect(g, 638, 0, 4, 54, F_INK);
  fpoly(g, [612, 54, 668, 54, 652, 84, 628, 84], F_DEEP);
  fcirc(g, 640, 92, 10, F_HI);
  // a mid-teal rug
  fellipse(g, 640, 406, 240, 19, F_MID);
  fellipse(g, 640, 406, 170, 12, F_BRIGHT);
  if (storm) {
    frect(g, 0, 0, W, H, 'rgba(12,59,64,0.12)');
    paintRain(g, W, H, 30);
  }
  return c;
}

/** Inventory icons, drawn small into the panel: the hybrid asset in the
 * item's own natural colours when it loaded, else the flat glyph fallback. */
export function paintIcon(id) {
  const a = assetCanvas(`icon-${id}`, 40, 40);
  if (a) return a;
  const c = canvas(40, 40);
  const g = c.getContext('2d');
  // FLAT FALLBACK ICONS: bold cream glyphs with teal detail, drawn to read on
  // the teal slots of the cream inventory panel when no asset is available.
  if (id === 'key') {
    g.strokeStyle = F_CREAM;
    g.lineWidth = 5;
    g.beginPath(); g.arc(14, 14, 7, 0, TAU); g.stroke();
    frect(g, 18, 17, 16, 5, F_CREAM);
    frect(g, 26, 21, 5, 7, F_CREAM);
    frect(g, 32, 21, 5, 10, F_CREAM);
  } else if (id === 'sardines') {
    frect(g, 6, 10, 28, 20, F_PALE);
    frect(g, 6, 16, 28, 8, F_CREAM);
    fpoly(g, [12, 20, 23, 14.5, 23, 25.5], F_DEEP);
    fcirc(g, 26, 20, 3.6, F_DEEP);
  } else if (id === 'oil') {
    frect(g, 11, 14, 17, 20, F_CREAM);
    frect(g, 11, 20, 17, 4, F_MID);
    fpoly(g, [24, 14, 34, 4, 37, 7, 29, 16], F_DEEP);
    fcirc(g, 35, 5, 3, F_CREAM);
  } else if (id === 'lens') {
    fcirc(g, 20, 20, 13, F_HI);
    g.strokeStyle = F_MID;
    g.lineWidth = 3;
    g.beginPath(); g.arc(20, 20, 9.5, 0, TAU); g.stroke();
    fcirc(g, 16, 15, 3.2, F_HI);
    fcirc(g, 20, 20, 3, F_DEEP);
  } else if (id === 'rope') {
    g.strokeStyle = F_CREAM;
    g.lineWidth = 4;
    for (const ry of [13, 20, 27]) {
      g.beginPath(); g.ellipse(20, ry, 12, 5, 0, 0, TAU); g.stroke();
    }
  } else if (id === 'compass') {
    fcirc(g, 20, 20, 14, F_CREAM);
    fpoly(g, [20, 9, 24, 20, 20, 17], F_DEEP);
    fpoly(g, [20, 31, 16, 20, 20, 23], F_MID);
    fcirc(g, 20, 20, 2.4, F_DEEP);
  } else if (id === 'photo') {
    frect(g, 7, 9, 26, 22, F_CREAM);
    fpoly(g, [10, 28, 18, 17, 23, 24, 26, 19, 30, 28], F_DEEP);
    fcirc(g, 27, 14, 2.6, F_DEEP);
  } else if (id === 'aid') {
    frect(g, 8, 11, 24, 19, F_CREAM);
    frect(g, 17, 14.5, 6, 12, F_DEEP);
    frect(g, 14, 17.5, 12, 6, F_DEEP);
  } else if (id === 'cloth') {
    frect(g, 9, 11, 22, 7, F_PALE);
    frect(g, 9, 19, 22, 7, F_CREAM);
    frect(g, 9, 27, 22, 6, F_DIM);
  } else if (id === 'nails') {
    for (const x of [13, 20, 27]) {
      frect(g, x - 1.5, 11, 3, 17, F_CREAM);
      frect(g, x - 3.5, 7, 7, 4, F_CREAM);
      fpoly(g, [x - 1.5, 28, x + 1.5, 28, x, 33], F_CREAM);
    }
  } else if (id === 'fish') {
    fellipse(g, 19, 20, 12, 7.5, F_CREAM);
    fpoly(g, [29, 20, 37, 12, 37, 28], F_CREAM);
    fcirc(g, 13, 18, 2.2, F_DEEP);
  }
  return c;
}

/* ---- Night 3 props: the sailor, the wreck, the rope coil ------------------------
 * Painted in the same per-object way as everything else: silhouette, gradients,
 * brushwork clipped inside (finishSprite), rim light from the lamp side. */

/** The sailor from the wreck: oilskin coat in yellow-brown, a red scarf, a tired
 * face, one arm raised waving for help, the other pressed to his hurt side. Drawn
 * small on the wreck and full-size on the gallery deck after the rescue. */
export function paintSailor() {
  const a = assetCanvas('sprite-sailor', 261, 366);
  if (a) return a;
  const W = 150;
  const H = 210;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  // FLAT SAILOR: bright-teal oilskin, cream scarf and face, pale-teal beard,
  // deep-teal beanie, ink boots. (His wave is drawn live by the renderer.)
  frect(g, 52, 152, 17, 42, F_DEEP);
  frect(g, 82, 152, 17, 42, F_DEEP);
  frect(g, 45, 192, 26, 13, F_INK);
  frect(g, 79, 192, 26, 13, F_INK);
  fpoly(g, [48, 66, 102, 66, 110, 158, 40, 158], F_BRIGHT); // oilskin coat
  fpoly(g, [75, 66, 102, 66, 110, 158, 75, 158], F_MID); // shade step
  fpoly(g, [48, 108, 34, 118, 38, 152, 52, 150], F_BRIGHT); // left arm
  fpoly(g, [102, 108, 116, 118, 112, 152, 98, 150], F_MID); // right arm
  fcirc(g, 41, 156, 7.5, F_CREAM);
  fcirc(g, 109, 156, 7.5, F_CREAM);
  fpoly(g, [59, 64, 91, 64, 75, 90], F_CREAM); // scarf
  fcirc(g, 75, 118, 3.2, F_HI);
  fcirc(g, 75, 133, 3.2, F_HI);
  frect(g, 66, 50, 18, 14, F_CREAM); // neck
  fcirc(g, 75, 40, 20, F_CREAM); // face
  fellipse(g, 75, 53, 14.5, 11.5, F_PALE); // beard
  fcirc(g, 68, 37, 2.5, F_INK);
  fcirc(g, 82, 37, 2.5, F_INK);
  fpoly(g, [55, 32, 95, 32, 88, 16, 62, 16], F_DEEP); // beanie dome
  frect(g, 53, 30, 44, 7, F_INK); // beanie brim
  return upscale(c, 261, 366);
}

/** Captain Hale of the mail packet Petrel: a long navy oilskin with brass
 * buttons over a cream sweater, a peaked captain's cap with an anchor badge,
 * and a full white beard. The second human face of the coast — drawn at the
 * gallery on Nights 2 and 4, in the same per-object way as the sailor. */
export function paintCaptain() {
  const a = assetCanvas('sprite-captain', 261, 366);
  if (a) return a;
  const W = 150;
  const H = 210;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  // FLAT CAPTAIN HALE of the mail packet Petrel: a deep-teal double-breasted
  // coat, cream sweater, a full pale-teal beard, and a captain's cap with a
  // cream anchor — bold shapes in the game's two hues, drawn to read at
  // contact-sheet size beside the keeper and the sailor.
  frect(g, 53, 152, 17, 42, F_DEEP);
  frect(g, 81, 152, 17, 42, F_DEEP);
  frect(g, 46, 192, 26, 13, F_INK);
  frect(g, 78, 192, 26, 13, F_INK);
  fpoly(g, [47, 66, 103, 66, 111, 158, 39, 158], F_DEEP); // coat
  fpoly(g, [75, 66, 103, 66, 111, 158, 75, 158], F_MID); // shade step
  fpoly(g, [47, 108, 33, 118, 37, 152, 51, 150], F_DEEP); // left arm
  fpoly(g, [103, 108, 117, 118, 113, 152, 99, 150], F_MID); // right arm
  fcirc(g, 40, 156, 7.5, F_CREAM);
  fcirc(g, 110, 156, 7.5, F_CREAM);
  fpoly(g, [61, 64, 89, 64, 75, 96], F_CREAM); // sweater V
  for (const bx of [63, 87]) for (const by of [112, 128, 144]) fcirc(g, bx, by, 3, F_HI);
  frect(g, 66, 50, 18, 14, F_CREAM); // neck
  fcirc(g, 75, 40, 20, F_CREAM); // face
  fellipse(g, 75, 54, 15.5, 12.5, F_PALE); // the full beard
  fpoly(g, [67, 47, 83, 47, 75, 55], F_CREAM); // nose bridge
  fcirc(g, 68, 36, 2.5, F_INK);
  fcirc(g, 82, 36, 2.5, F_INK);
  frect(g, 61, 28, 11, 3, F_PALE); // brows
  frect(g, 78, 28, 11, 3, F_PALE);
  fpoly(g, [53, 26, 97, 26, 90, 9, 60, 9], F_INK); // cap dome
  frect(g, 50, 24, 50, 6, F_INK); // cap peak
  fcirc(g, 75, 16, 2.6, F_CREAM); // the anchor: ring, stock and flukes
  frect(g, 74, 18, 2, 6, F_CREAM);
  frect(g, 70, 20, 10, 1.8, F_CREAM);
  fpoly(g, [69, 24, 73, 24, 71, 27], F_CREAM);
  fpoly(g, [77, 24, 81, 24, 79, 27], F_CREAM);
  return upscale(c, 261, 366);
}

/** The wreck: a fishing boat broken on the rocks below the gallery rail — hull
 * stove in and tilted, mast snapped, a tattered sail, foam worrying the rocks.
 * A location prop: render.js draws it on Night 3, with the sailor gone from it
 * once he is rescued (the wreck itself stays). */
export function paintWreck() {
  const a = assetCanvas('sprite-wreck', 487, 209);
  if (a) return a;
  const W = 280;
  const H = 120;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  // FLAT WRECK: ink rocks, a deep-teal hull broken across them, pale foam.
  fpoly(g, [10, 120, 30, 88, 90, 80, 120, 120], F_INK);
  fpoly(g, [150, 120, 190, 84, 250, 90, 272, 120], F_INK);
  fpoly(g, [52, 74, 196, 56, 214, 72, 192, 98, 76, 102], F_DEEP); // hull
  fpoly(g, [52, 74, 196, 56, 204, 66, 66, 86], F_MID); // hull shade step
  frect(g, 120, 18, 7, 44, F_INK); // broken mast
  fpoly(g, [127, 22, 158, 40, 129, 42], F_INK); // snapped spar
  fcirc(g, 84, 82, 4, F_CREAM); // a porthole light
  for (const [fx, fw] of [[36, 52], [110, 64], [196, 58]]) fellipse(g, fx + fw / 2, 112, fw / 2, 6, F_PALE);
  return upscale(c, 487, 209);
}

/** A coil of tarred rope, as it hangs by the cottage door — and, once taken, the
 * shape of it is simply gone from the wall. */
export function paintRopeCoil() {
  const a = assetCanvas('sprite-ropecoil', 191, 122);
  if (a) return a;
  const W = 110;
  const H = 70;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  // FLAT ROPE COIL: stacked pale-teal rings with ink under-strokes.
  for (const [ry, rw] of [[18, 44], [30, 47], [42, 44], [53, 38]]) {
    g.strokeStyle = 'rgba(7,39,43,0.55)';
    g.lineWidth = 9;
    g.beginPath(); g.ellipse(55, ry + 1, rw, 9, 0, 0, TAU); g.stroke();
    g.strokeStyle = F_PALE;
    g.lineWidth = 6;
    g.beginPath(); g.ellipse(55, ry, rw, 9, 0, 0, TAU); g.stroke();
  }
  g.strokeStyle = F_PALE;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(92, 50);
  g.quadraticCurveTo(106, 56, 102, 66);
  g.stroke();
  return upscale(c, 191, 122);
}

/* ---- Presentation plates: title, ending, portraits ------------------------------
 * Painted to the concept sheet: a peach/rose dusk cliff for the title, the same
 * cliff at night for the ending, and circular-croppable dialogue portraits. All
 * marks are deterministic — positions come from an index hash, never from a clock-seeded RNG —
 * so staged screenshots hash identically on every load. */

function det(i, salt) {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function plateCanvas() {
  return canvas(1280, 800);
}

/** Soft storybook cloud bank: overlapping puffs, mauve tops, lit bellies. */
function softClouds(g, banks, lit, top) {
  g.save();
  for (const [cx, cy, cw, a] of banks) {
    g.globalAlpha = a;
    for (let p = 0; p < 6; p += 1) {
      const px = cx - cw / 2 + (p / 5) * cw;
      const pr = (cw / 6) * (0.75 + det(p, cx) * 0.4);
      const py = cy + Math.sin(p * 1.7) * 5;
      const cg = g.createLinearGradient(0, py - pr, 0, py + pr);
      cg.addColorStop(0, top);
      cg.addColorStop(0.62, lit);
      cg.addColorStop(1, lit);
      g.fillStyle = cg;
      g.beginPath();
      g.ellipse(px, py, pr, pr * 0.42, 0, 0, TAU);
      g.fill();
    }
  }
  g.restore();
}

/** The cliff, the tower and the keeper's house, shared by the title (dusk) and
 * ending (night) plates so the two frames read as the same place. */
function cliffAndTower(g, night) {
  // Cliff rock face: layered strata, warm rim on the sun/lamp side.
  const rock = g.createLinearGradient(620, 250, 900, 480);
  rock.addColorStop(0, night ? '#2c3644' : '#8a7a6e');
  rock.addColorStop(0.5, night ? '#1d2634' : '#6e5c50');
  rock.addColorStop(1, night ? '#101722' : '#453a34');
  g.fillStyle = rock;
  g.beginPath();
  g.moveTo(648, 330);
  g.lineTo(792, 268);
  g.lineTo(1280, 252);
  g.lineTo(1280, 480);
  g.lineTo(742, 480);
  g.lineTo(676, 396);
  g.closePath();
  g.fill();
  g.save();
  g.beginPath();
  g.moveTo(648, 330);
  g.lineTo(792, 268);
  g.lineTo(1280, 252);
  g.lineTo(1280, 480);
  g.lineTo(742, 480);
  g.lineTo(676, 396);
  g.closePath();
  g.clip();
  g.strokeStyle = night ? 'rgba(160,190,220,0.14)' : 'rgba(40,26,18,0.35)';
  g.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const ry = 300 + i * 22;
    g.beginPath();
    g.moveTo(640, ry);
    g.quadraticCurveTo(950, ry - 14, 1280, ry - 22);
    g.stroke();
  }
  brushStrokes(g, 640, 250, 640, 230, night ? 60 : 110);
  g.restore();
  rimLight(g, [[652, 326], [700, 392], [748, 476]], night ? 'rgba(170,200,235,0.35)' : 'rgba(255,190,110,0.5)', 3);
  // Grass cap along the cliff top and the foreground slope.
  const grass = g.createLinearGradient(0, 240, 0, 480);
  grass.addColorStop(0, night ? '#1d3026' : '#7d9a52');
  grass.addColorStop(0.4, night ? '#16241c' : '#5d7a3e');
  grass.addColorStop(1, night ? '#0c1710' : '#3d5228');
  g.fillStyle = grass;
  g.beginPath();
  g.moveTo(640, 332);
  g.lineTo(792, 268);
  g.lineTo(1280, 252);
  g.lineTo(1280, 292);
  g.lineTo(806, 306);
  g.lineTo(668, 356);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(0, 480);
  g.lineTo(0, 446);
  g.quadraticCurveTo(420, 420, 820, 452);
  g.quadraticCurveTo(1080, 478, 1280, 462);
  g.lineTo(1280, 480);
  g.closePath();
  g.fill();
  // Grass tufts and tiny dusk flowers along the cap and foreground.
  g.lineCap = 'round';
  for (let i = 0; i < 130; i += 1) {
    const tx = 660 + det(i, 7) * 610;
    const ty = 268 + det(i, 8) * 26 - (tx - 660) * 0.026;
    g.strokeStyle = night ? 'rgba(90,140,95,0.5)' : 'rgba(190,220,130,0.55)';
    g.globalAlpha = 0.3 + det(i, 9) * 0.4;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(tx, ty);
    g.lineTo(tx + (det(i, 10) - 0.5) * 5, ty - 6 - det(i, 11) * 6);
    g.stroke();
    if (!night && i % 9 === 0) {
      g.fillStyle = '#f2c94c';
      g.beginPath();
      g.arc(tx + 3, ty - 8, 2.2, 0, TAU);
      g.fill();
    }
  }
  g.globalAlpha = 1;

  // Pines flanking the house and tower.
  for (const [px, ph] of [[806, 74], [836, 54], [1206, 88], [1246, 62], [1168, 48]]) {
    const baseY = 268 - (px - 792) * 0.026;
    g.fillStyle = night ? '#0e2018' : '#2e4a34';
    for (let tier = 0; tier < 3; tier += 1) {
      const tw = (ph * 0.52) * (1 - tier * 0.26);
      const ty = baseY - ph + tier * (ph * 0.3);
      g.beginPath();
      g.moveTo(px - tw / 2, ty + ph * 0.34);
      g.lineTo(px, ty);
      g.lineTo(px + tw / 2, ty + ph * 0.34);
      g.closePath();
      g.fill();
    }
    g.fillStyle = night ? '#0a140e' : '#4a3820';
    g.fillRect(px - 2.4, baseY - 10, 4.8, 12);
  }

  // The keeper's house: cream walls, gabled roof, chimney, warm lit windows.
  g.save();
  g.translate(918, 262);
  const wallH = g.createLinearGradient(0, -64, 0, 0);
  wallH.addColorStop(0, night ? '#5a5c60' : '#f0e2c8');
  wallH.addColorStop(1, night ? '#33363c' : '#cbb28c');
  g.fillStyle = wallH;
  g.fillRect(-58, -58, 116, 58);
  g.fillStyle = night ? '#1c2027' : '#6e4636';
  g.beginPath();
  g.moveTo(-68, -56);
  g.lineTo(0, -88);
  g.lineTo(68, -56);
  g.closePath();
  g.fill();
  g.fillStyle = night ? '#262a31' : '#8a5a40';
  g.fillRect(34, -84, 12, 26);
  // Windows: amber and lit in both plates — the house is lived in.
  for (const [wx, wy] of [[-38, -40], [22, -40], [-38, -16], [22, -16], [-6, -34]]) {
    const win = g.createRadialGradient(wx + 6, wy + 7, 1, wx + 6, wy + 7, 13);
    win.addColorStop(0, '#ffeeb0');
    win.addColorStop(0.6, '#ffb347');
    win.addColorStop(1, 'rgba(255,160,60,0.25)');
    g.fillStyle = win;
    g.fillRect(wx, wy, 13, 15);
    g.strokeStyle = night ? '#14161a' : '#5a4030';
    g.lineWidth = 1.6;
    g.strokeRect(wx, wy, 13, 15);
    g.beginPath();
    g.moveTo(wx + 6.5, wy);
    g.lineTo(wx + 6.5, wy + 15);
    g.stroke();
  }
  g.fillStyle = night ? '#14161a' : '#4a3220';
  g.fillRect(-6, -18, 14, 18);
  brushStrokes(g, -58, -58, 116, 58, 20);
  g.restore();

  // The lighthouse: tapered white tower, gallery, glowing lamp room, dark cap.
  g.save();
  g.translate(1082, 258);
  const tower = g.createLinearGradient(-30, 0, 30, 0);
  tower.addColorStop(0, night ? '#4a5566' : '#d9d2c0');
  tower.addColorStop(0.55, night ? '#8a97a8' : '#fbf6e8');
  tower.addColorStop(1, night ? '#2c3442' : '#b8ab90');
  g.fillStyle = tower;
  g.beginPath();
  g.moveTo(-27, 0);
  g.lineTo(-19, -118);
  g.lineTo(19, -118);
  g.lineTo(27, 0);
  g.closePath();
  g.fill();
  g.save();
  g.beginPath();
  g.moveTo(-27, 0);
  g.lineTo(-19, -118);
  g.lineTo(19, -118);
  g.lineTo(27, 0);
  g.closePath();
  g.clip();
  g.fillStyle = night ? 'rgba(20,26,36,0.55)' : 'rgba(140,130,110,0.4)';
  g.fillRect(-24, -84, 48, 12);
  g.fillRect(-22, -44, 44, 11);
  brushStrokes(g, -27, -118, 54, 118, 26);
  g.restore();
  // A small lit window halfway up the tower.
  const tw = g.createRadialGradient(0, -66, 1, 0, -66, 10);
  tw.addColorStop(0, '#ffeeb0');
  tw.addColorStop(1, 'rgba(255,170,70,0.2)');
  g.fillStyle = tw;
  g.fillRect(-5, -73, 10, 13);
  // Gallery rail and lamp room.
  g.fillStyle = night ? '#141a22' : '#2e2a24';
  g.fillRect(-25, -126, 50, 7);
  for (let i = 0; i < 6; i += 1) g.fillRect(-22 + i * 9, -126, 2.4, -8);
  const lampGlass = g.createRadialGradient(0, -140, 2, 0, -140, 20);
  lampGlass.addColorStop(0, '#fffbe0');
  lampGlass.addColorStop(0.55, '#ffd98a');
  lampGlass.addColorStop(1, '#e8823a');
  g.fillStyle = lampGlass;
  g.fillRect(-14, -152, 28, 26);
  g.strokeStyle = night ? '#0d1116' : '#22201c';
  g.lineWidth = 2.4;
  g.strokeRect(-14, -152, 28, 26);
  g.beginPath();
  g.moveTo(0, -152);
  g.lineTo(0, -126);
  g.stroke();
  const glowR = night ? 74 : 52;
  const glow = g.createRadialGradient(0, -140, 2, 0, -140, glowR);
  glow.addColorStop(0, `rgba(255,220,140,${night ? 0.75 : 0.5})`);
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = glow;
  g.fillRect(-glowR, -140 - glowR, glowR * 2, glowR * 2);
  g.fillStyle = night ? '#0d1116' : '#22201c';
  g.beginPath();
  g.moveTo(-17, -152);
  g.lineTo(0, -166);
  g.lineTo(17, -152);
  g.closePath();
  g.fill();
  g.fillStyle = PALETTE.brassBright;
  g.beginPath();
  g.arc(0, -168, 3, 0, TAU);
  g.fill();
  rimLight(g, [[24, -110], [27, -8]], night ? 'rgba(255,214,140,0.55)' : 'rgba(255,196,110,0.8)', 2.4);
  g.restore();
}

/** The wooden fence across the foreground, with its posts and two rails. */
function fenceLine(g, night, yBase = 424) {
  g.strokeStyle = night ? '#131a20' : '#4a3820';
  g.lineWidth = 9;
  g.lineCap = 'round';
  for (const drop of [0, 30]) {
    g.beginPath();
    for (let x = -10; x <= 1290; x += 65) {
      const y = yBase + drop + Math.sin(x * 0.004) * 5;
      if (x === -10) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let x = 26; x < 1280; x += 104) {
    const y = yBase - 14 + Math.sin(x * 0.004) * 5;
    const post = g.createLinearGradient(x, y, x + 13, y);
    post.addColorStop(0, night ? '#0d141a' : '#3a2a16');
    post.addColorStop(1, night ? '#1c2831' : '#6e4f2a');
    g.fillStyle = post;
    g.fillRect(x, y, 13, 62);
    g.fillStyle = night ? '#1c2831' : '#6e4f2a';
    g.fillRect(x - 2, y - 4, 17, 7);
  }
  if (!night) rimLight(g, [[30, yBase - 16], [640, yBase - 10], [1250, yBase - 14]], 'rgba(255,196,110,0.4)', 2);
}

/** A small painted gull at (x, y) — feet at y — white body, grey wing, amber beak. */
function smallGull(g, x, y, s, night) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = night ? '#aebac2' : '#f7f3e8';
  g.beginPath();
  g.ellipse(0, -16, 21, 12, -0.12, 0, TAU);
  g.fill();
  g.fillStyle = night ? '#77828c' : '#b9bec0';
  g.beginPath();
  g.moveTo(-12, -22);
  g.quadraticCurveTo(4, -28, 17, -18);
  g.quadraticCurveTo(8, -10, -6, -12);
  g.quadraticCurveTo(-13, -15, -12, -22);
  g.fill();
  g.fillStyle = night ? '#c3ced4' : '#ffffff';
  g.beginPath();
  g.arc(19, -27, 8.4, 0, TAU);
  g.fill();
  g.fillStyle = '#e8a33a';
  g.beginPath();
  g.moveTo(26, -29);
  g.lineTo(37, -25.4);
  g.lineTo(26, -22.4);
  g.closePath();
  g.fill();
  g.fillStyle = '#2e2118';
  g.beginPath();
  g.arc(21.4, -28.4, 1.7, 0, TAU);
  g.fill();
  g.strokeStyle = '#e8823a';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-3, -5);
  g.lineTo(-3, 0);
  g.moveTo(7, -5);
  g.lineTo(7, 0);
  g.stroke();
  if (!night) rimLight(g, [[-14, -25], [4, -29], [18, -30]], 'rgba(255,205,110,0.7)', 1.6);
  g.restore();
}

/** TITLE PLATE (1280x480): the concept's dusk cliff — peach/rose sky, low sun on a
 * glittering sea, lighthouse and house on the grassy cliff, fence and gull in the
 * foreground. The upper left-centre sky stays calm for the title text and menu. */
export function paintTitleScene() {
  const a = assetCanvas('plate-title', 1280, 800);
  if (a) return a;
  const c = plateCanvas();
  const g = c.getContext('2d');
  g.scale(1, 800 / 480); // flat fallback: old 480-space art, stretched to the taller field
  // FLAT TITLE PLATE — the hero frame: cream sky, a bright-teal sea on the
  // left, the sun low over the water, and the ink cliff with the lighthouse
  // on the right, its cream beam sweeping the sea. One frame, whole game.
  frect(g, 0, 0, 1280, 312, F_CREAM);
  frect(g, 0, 312, 1280, 168, F_BRIGHT);
  g.fillStyle = F_MID;
  for (let i = 0; i < 10; i += 1) g.fillRect(24 + i * 118, 348 + (i % 3) * 34, 52, 4);
  // the sun and its glitter road on the water
  fcirc(g, 428, 300, 40, F_HI);
  g.fillStyle = F_HI;
  for (let i = 0; i < 6; i += 1) g.fillRect(428 - 34 + (i % 3) * 22, 330 + i * 22, 46 - (i % 3) * 9, 5);
  // gulls in the cream sky
  g.strokeStyle = F_INK;
  g.lineWidth = 3.4;
  for (const [gx, gy, gs] of [[196, 92, 15], [318, 142, 11], [872, 70, 13]]) {
    g.beginPath();
    g.moveTo(gx - gs, gy);
    g.quadraticCurveTo(gx - gs / 2, gy - gs / 1.6, gx, gy);
    g.quadraticCurveTo(gx + gs / 2, gy - gs / 1.6, gx + gs, gy);
    g.stroke();
  }
  // the cliff: the established silhouette, ink over a deep-teal step
  fpoly(g, [648, 330, 792, 268, 1280, 252, 1280, 480, 742, 480, 676, 396], F_DEEP);
  fpoly(g, [664, 336, 800, 276, 1280, 262, 1280, 480, 758, 480, 690, 398], F_INK);
  // the cottage at the cliff's shoulder, nestled into the slope, one cream
  // window lit
  fpoly(g, [688, 382, 756, 382, 748, 348, 696, 348], F_DEEP);
  fpoly(g, [684, 350, 760, 350, 722, 322], F_INK);
  frect(g, 712, 360, 14, 16, F_CREAM);
  // THE LIGHTHOUSE: deep-teal tower, cream bands, a dark lamp room with the
  // cream lamp burning in it, ink roof
  fpoly(g, [1066, 254, 1104, 254, 1100, 136, 1070, 136], F_DEEP);
  fpoly(g, [1068, 208, 1102, 208, 1101, 192, 1069, 192], F_CREAM);
  fpoly(g, [1070, 168, 1100, 168, 1099, 154, 1071, 154], F_CREAM);
  frect(g, 1061, 126, 48, 10, F_INK); // gallery deck
  frect(g, 1067, 96, 36, 30, F_DEEP); // lamp room
  fcirc(g, 1085, 111, 8, F_HI); // the lamp itself
  fpoly(g, [1061, 96, 1109, 96, 1085, 72], F_INK); // roof
  // the beam, sweeping left over the sea: on a cream sky a cream beam cannot
  // read, so the light is drawn as a pale-teal haze — the same two hues.
  fpoly(g, [1078, 98, 420, 52, 420, 158, 1078, 124], 'rgba(18,84,91,0.10)');
  fpoly(g, [1078, 104, 430, 82, 430, 132, 1078, 118], 'rgba(18,84,91,0.08)');
  // rocks in the shallows
  fpoly(g, [90, 480, 130, 428, 210, 442, 240, 480], F_INK);
  fpoly(g, [300, 480, 330, 452, 380, 458, 400, 480], F_DEEP);
  return c;
}

/** ENDING PLATE (1280x480): the same cliff at night — starry deep blue, moonlit
 * sea, the lit tower sweeping its beam over the water, and keeper and gull seen
 * from behind at the fence, lower centre-left. The right side stays open for
 * the parchment ending card. */
export function paintEndingScene() {
  const a = assetCanvas('plate-ending', 1280, 800);
  if (a) return a;
  const c = plateCanvas();
  const g = c.getContext('2d');
  g.scale(1, 800 / 480); // flat fallback: old 480-space art, stretched to the taller field
  // FLAT ENDING PLATE: the same coast at night — ink sky with cream stars and
  // moon, deep-teal sea, the cliff and tower at right with the lamp lit (the
  // renderer draws the live beam from (1085, 112)), and the ship coming in
  // over the water at left, her lights cream dots on an ink hull.
  frect(g, 0, 0, 1280, 312, F_INK);
  for (let i = 0; i < 150; i += 1) {
    const sx = det(i, 41) * 1280;
    const sy = det(i, 42) * 280;
    g.globalAlpha = (0.3 + det(i, 43) * 0.7) * (1 - sy / 360);
    fcirc(g, sx, sy, det(i, 44) > 0.92 ? 1.9 : 1.1, F_CREAM);
  }
  g.globalAlpha = 1;
  fcirc(g, 218, 84, 25, F_HI); // the moon
  fcirc(g, 210, 80, 5, F_DIM);
  fcirc(g, 226, 92, 4, F_DIM);
  frect(g, 0, 312, 1280, 168, F_DEEP);
  g.fillStyle = F_PALE;
  for (let i = 0; i < 10; i += 1) g.fillRect(24 + i * 118, 348 + (i % 3) * 34, 52, 4);
  g.fillStyle = F_CREAM;
  for (let i = 0; i < 5; i += 1) g.fillRect(196 + (i % 2) * 18, 330 + i * 26, 40, 4);
  // the ship, coming in over the water
  fpoly(g, [268, 348, 420, 348, 398, 372, 292, 372], F_INK);
  frect(g, 336, 322, 5, 26, F_INK);
  fpoly(g, [341, 322, 341, 338, 362, 338], F_INK);
  frect(g, 300, 334, 34, 12, F_DEEP);
  fcirc(g, 308, 340, 2.6, F_CREAM);
  fcirc(g, 322, 340, 2.6, F_CREAM);
  fcirc(g, 404, 342, 2.6, F_HI);
  // cliff + tower, as on the title plate, in night shades
  fpoly(g, [648, 330, 792, 268, 1280, 252, 1280, 480, 742, 480, 676, 396], '#04161A');
  fpoly(g, [688, 382, 756, 382, 748, 348, 696, 348], F_DEEP);
  frect(g, 712, 360, 14, 16, F_CREAM);
  fpoly(g, [1066, 254, 1104, 254, 1100, 136, 1070, 136], F_DEEP);
  fpoly(g, [1068, 208, 1102, 208, 1101, 192, 1069, 192], F_MID);
  fpoly(g, [1070, 168, 1100, 168, 1099, 154, 1071, 154], F_MID);
  frect(g, 1061, 126, 48, 10, F_INK);
  frect(g, 1067, 96, 36, 30, F_CREAM);
  fcirc(g, 1085, 111, 8, F_HI);
  fpoly(g, [1061, 96, 1109, 96, 1085, 72], F_INK);
  return c;
}

/** PORTRAIT (120x120): a head-and-shoulders portrait on a soft dark warm ground,
 * painted to be clipped into a circle — head centred, shoulders at the bottom
 * edge. 'KEEPER', 'GULL', 'SAILOR' or 'CAPTAIN'; anything else falls back to the keeper. */
export function paintPortrait(speaker) {
  const known = ['KEEPER', 'GULL', 'SAILOR', 'CAPTAIN'].includes(speaker) ? speaker : 'KEEPER';
  const a = assetCanvas(`portrait-${known.toLowerCase()}`, 120, 120);
  if (a) return a;
  const c = canvas(120, 120);
  const g = c.getContext('2d');
  // FLAT PORTRAITS: a mid-teal field, a deep-teal disc, and the speaker drawn
  // as bold cream-and-teal shapes — the renderer clips the square to a round
  // medallion on the cream dialogue bar.
  frect(g, 0, 0, 120, 120, F_MID);
  fcirc(g, 60, 60, 52, F_DEEP);
  if (speaker === 'GULL') {
    fcirc(g, 58, 62, 34, F_CREAM);
    fpoly(g, [40, 84, 78, 92, 52, 98], F_PALE);
    fcirc(g, 48, 52, 4.4, F_INK);
    fpoly(g, [30, 58, 4, 68, 32, 72], F_MID);
  } else if (speaker === 'SAILOR') {
    fcirc(g, 60, 58, 30, F_CREAM);
    fellipse(g, 60, 82, 24, 17, F_PALE);
    fpoly(g, [30, 44, 90, 44, 82, 22, 38, 22], F_DEEP);
    frect(g, 28, 42, 64, 8, F_INK);
    fcirc(g, 50, 56, 3.4, F_INK);
    fcirc(g, 70, 56, 3.4, F_INK);
    fpoly(g, [36, 104, 84, 104, 60, 88], F_CREAM);
  } else if (speaker === 'CAPTAIN') {
    fcirc(g, 60, 56, 30, F_CREAM);
    fellipse(g, 60, 84, 27, 19, F_PALE);
    fpoly(g, [50, 66, 70, 66, 60, 76], F_CREAM);
    fcirc(g, 50, 54, 3.4, F_INK);
    fcirc(g, 70, 54, 3.4, F_INK);
    fpoly(g, [28, 38, 92, 38, 84, 16, 36, 16], F_INK);
    frect(g, 25, 36, 70, 7, F_INK);
    fcirc(g, 60, 25, 3, F_CREAM);
    frect(g, 59, 27, 2, 5, F_CREAM);
  } else {
    // THE KEEPER (and the default voice)
    fcirc(g, 60, 58, 30, F_CREAM);
    fellipse(g, 60, 84, 24, 16, F_PALE);
    fpoly(g, [50, 66, 70, 66, 60, 76], F_CREAM);
    fcirc(g, 50, 56, 3.4, F_INK);
    fcirc(g, 70, 56, 3.4, F_INK);
    fpoly(g, [30, 40, 90, 40, 82, 18, 38, 18], F_INK);
    frect(g, 27, 38, 66, 7, F_INK);
  }
  return c;
}
