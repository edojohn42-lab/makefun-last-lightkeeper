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
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(cx, y, 2, cx, y, rx);
  g.addColorStop(0, 'rgba(8,16,20,0.85)');
  g.addColorStop(1, 'rgba(8,16,20,0)');
  ctx.fillStyle = g;
  ctx.translate(cx, y);
  ctx.scale(1, ry / rx);
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** A four-point golden glint, the mark of a hotspot the player can use. */
export function drawGlint(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = '#ffcf5e';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
  ctx.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
  ctx.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
  ctx.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
  ctx.fill();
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

/** The lamp room itself: dusk sky and teal sea through three arched windows, the warm sun
 * low on the horizon, a distant mail ship, wood floor and the keeper's desk. Static: it is
 * painted once and reused every frame; the lamp, the keeper, the gull and the hotspots are
 * drawn over it. */
export function paintBackground() {
  const W = FIELD.width;
  const H = FIELD.sceneHeight;
  const c = canvas(W, H);
  const g = c.getContext('2d');

  // Dusk sky, seen through the glass: deep teal above, burning orange at the horizon.
  const sky = g.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.45, PALETTE.skyMid);
  sky.addColorStop(0.78, PALETTE.skyLow);
  sky.addColorStop(1, PALETTE.horizon);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, 330);
  // The sky brushed in horizontal bands: long soft strokes, teal-grey high up warming
  // to ember orange as they near the horizon, plus a few first stars in the upper dark.
  g.save();
  for (let i = 0; i < 90; i += 1) {
    const by = brand() * 322;
    const bx = brand() * W;
    const bl = 60 + brand() * 190;
    const heat = by / 330;
    g.strokeStyle = heat > 0.72 ? 'rgba(255,170,90,1)' : heat > 0.45 ? 'rgba(190,130,110,1)' : 'rgba(140,175,185,1)';
    g.globalAlpha = 0.028 + brand() * 0.045;
    g.lineWidth = 2 + brand() * 5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(bx, by);
    g.lineTo(bx + bl, by + (brand() - 0.5) * 3);
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,246,220,0.75)';
  for (const [sx, sy, sr] of [[150, 34, 1.6], [520, 22, 1.3], [905, 40, 1.5], [1150, 26, 1.2], [700, 52, 1.1], [330, 58, 1.2]]) {
    g.globalAlpha = 0.35 + (sx % 5) * 0.09;
    g.beginPath();
    g.arc(sx, sy, sr, 0, TAU);
    g.fill();
  }
  g.restore();

  // Low sun, half-sunk, with a halo — the lamp's twin outside.
  const sunX = 640;
  const sunY = 296;
  const halo = g.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255,233,168,0.95)');
  halo.addColorStop(0.35, 'rgba(255,179,71,0.55)');
  halo.addColorStop(1, 'rgba(255,179,71,0)');
  g.fillStyle = halo;
  g.fillRect(sunX - 150, sunY - 150, 300, 300);
  g.fillStyle = PALETTE.sunCore;
  g.beginPath();
  g.arc(sunX, sunY, 34, 0, TAU);
  g.fill();
  g.fillStyle = PALETTE.sun;
  g.globalAlpha = 0.85;
  g.beginPath();
  g.arc(sunX, sunY, 40, 0, TAU);
  g.fill();
  g.globalAlpha = 1;

  // Slow dusk clouds built from overlapping puffs: shadowed mauve tops, bellies lit
  // ember-orange by the sun below them, and broken brush texture across each bank.
  g.save();
  for (const [cx, cy, cw, ch, a] of [[210, 84, 190, 22, 0.5], [1010, 60, 230, 26, 0.45], [830, 130, 150, 18, 0.4], [420, 52, 130, 16, 0.4]]) {
    g.globalAlpha = a;
    const puffs = 6;
    for (let p = 0; p < puffs; p += 1) {
      const px = cx - cw / 2 + (p / (puffs - 1)) * cw;
      const pr = (cw / puffs) * (0.72 + ((p * 37) % 10) / 22);
      const py = cy + Math.sin(p * 1.7) * ch * 0.22;
      const cg = g.createLinearGradient(0, py - pr, 0, py + pr);
      cg.addColorStop(0, '#6a5a68');
      cg.addColorStop(0.62, '#9a6a5e');
      cg.addColorStop(1, '#e8823a');
      g.fillStyle = cg;
      g.beginPath();
      g.ellipse(px, py, pr, pr * (ch / cw) * 2.1, 0, 0, TAU);
      g.fill();
    }
    // Lit underside rim and a dark top edge on the whole bank.
    g.globalAlpha = a * 0.8;
    g.strokeStyle = 'rgba(255,170,90,0.8)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(cx, cy + ch * 0.32, cw / 2, ch / 2, 0, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();
    g.strokeStyle = 'rgba(30,30,44,0.55)';
    g.beginPath();
    g.ellipse(cx, cy - ch * 0.3, cw / 2, ch / 2, 0, 1.15 * Math.PI, 1.85 * Math.PI);
    g.stroke();
  }
  g.restore();

  // The teal sea, with an orange road of light under the sun.
  const sea = g.createLinearGradient(0, 300, 0, 432);
  sea.addColorStop(0, PALETTE.seaMid);
  sea.addColorStop(0.5, PALETTE.seaDeep);
  sea.addColorStop(1, '#08222c');
  g.fillStyle = sea;
  g.fillRect(0, 300, W, 132);
  const road = g.createLinearGradient(0, 300, 0, 432);
  road.addColorStop(0, 'rgba(255,179,71,0.75)');
  road.addColorStop(1, 'rgba(255,179,71,0)');
  g.fillStyle = road;
  g.beginPath();
  g.moveTo(560, 302);
  g.lineTo(720, 302);
  g.lineTo(820, 432);
  g.lineTo(460, 432);
  g.closePath();
  g.fill();
  // Wave strokes, teal light on dark water.
  g.save();
  g.strokeStyle = 'rgba(120,200,205,0.35)';
  g.lineWidth = 2;
  for (let i = 0; i < 46; i += 1) {
    const wx = (i * 97 + 31) % 1240 + 20;
    const wy = 312 + ((i * 53) % 108);
    const wl = 26 + ((i * 29) % 44);
    g.globalAlpha = 0.18 + ((i * 7) % 10) / 40;
    g.beginPath();
    g.moveTo(wx, wy);
    g.quadraticCurveTo(wx + wl / 2, wy - 4, wx + wl, wy);
    g.stroke();
  }
  // Dark wave troughs under the lit crests, so the water has body.
  g.strokeStyle = 'rgba(3,18,24,0.6)';
  for (let i = 0; i < 34; i += 1) {
    const wx = (i * 131 + 57) % 1240 + 16;
    const wy = 318 + ((i * 71) % 104);
    const wl = 30 + ((i * 41) % 50);
    g.globalAlpha = 0.16 + ((i * 5) % 10) / 46;
    g.beginPath();
    g.moveTo(wx, wy);
    g.quadraticCurveTo(wx + wl / 2, wy + 4, wx + wl, wy);
    g.stroke();
  }
  g.restore();
  // Sea shimmer: broken dashes of sun glitter, dense on the light road under the sun
  // and sparse elsewhere, each dash catching and dropping the light.
  g.save();
  g.lineCap = 'round';
  for (let i = 0; i < 130; i += 1) {
    const onRoad = i < 82;
    const sy = 306 + brand() * 120;
    const spread = onRoad ? 26 + (sy - 300) * 0.62 : 620;
    const sx = onRoad ? 640 + (brand() - 0.5) * 2 * spread : brand() * W;
    const sl = 3 + brand() * (onRoad ? 15 : 8);
    g.strokeStyle = brand() > 0.3 ? 'rgba(255,196,110,1)' : 'rgba(190,235,235,1)';
    g.globalAlpha = (onRoad ? 0.25 : 0.10) + brand() * 0.4;
    g.lineWidth = 1 + brand() * 1.4;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(sx + sl, sy);
    g.stroke();
  }
  g.restore();

  // The mail ship, small on the horizon but fully drawn: raked hull with a lit sheer
  // line, deckhouse with warm windows, a funnel trailing smoke, masts with rigging,
  // a red ensign, and a foam wake spreading behind her as she steams for the light.
  g.save();
  g.translate(1058, 296);
  // Wake: soft foam V and churned water at the stern.
  g.fillStyle = 'rgba(220,240,240,0.20)';
  g.beginPath();
  g.moveTo(-30, 9);
  g.lineTo(-86, 15);
  g.lineTo(-30, 13);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(230,245,245,0.4)';
  g.lineWidth = 1.4;
  for (const wy of [10, 13]) {
    g.beginPath();
    g.moveTo(-32, wy);
    g.quadraticCurveTo(-58, wy - 2, -84, wy + 2);
    g.stroke();
  }
  // Smoke, drifting back and dissolving.
  for (const [sx, sy, sr, sa] of [[-2, -34, 5, 0.4], [-12, -39, 7, 0.3], [-25, -43, 10, 0.2]]) {
    const sm = g.createRadialGradient(sx, sy, 1, sx, sy, sr);
    sm.addColorStop(0, `rgba(70,64,70,${sa})`);
    sm.addColorStop(1, 'rgba(70,64,70,0)');
    g.fillStyle = sm;
    g.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }
  // Hull with a gradient belly and a warm sheer stripe catching the sunset.
  const hull = g.createLinearGradient(0, -2, 0, 12);
  hull.addColorStop(0, '#16262e');
  hull.addColorStop(1, '#050f14');
  g.fillStyle = hull;
  g.beginPath();
  g.moveTo(-36, -2);
  g.lineTo(30, -2);
  g.quadraticCurveTo(38, 0, 34, 5);
  g.lineTo(24, 11);
  g.lineTo(-27, 11);
  g.quadraticCurveTo(-35, 5, -36, -2);
  g.fill();
  g.strokeStyle = 'rgba(255,170,90,0.75)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(-35, -1);
  g.lineTo(31, -1);
  g.stroke();
  // Deckhouse, funnel and masts.
  g.fillStyle = '#101e26';
  g.fillRect(-16, -17, 24, 15);
  g.fillStyle = '#0a161c';
  g.fillRect(-4, -27, 6, 11);
  g.fillStyle = '#c23b2e';
  g.fillRect(-4, -27, 6, 3);
  g.strokeStyle = '#0a161c';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(20, -2);
  g.lineTo(20, -24);
  g.moveTo(-26, -2);
  g.lineTo(-26, -20);
  g.stroke();
  g.lineWidth = 0.8;
  g.strokeStyle = 'rgba(10,22,28,0.8)';
  g.beginPath();
  g.moveTo(20, -23);
  g.lineTo(-2, -16);
  g.lineTo(-25, -19);
  g.stroke();
  // Lit windows and portholes.
  g.fillStyle = 'rgba(255,220,140,0.95)';
  g.fillRect(-12, -13, 4, 4);
  g.fillRect(-4, -13, 4, 4);
  g.fillRect(4, -13, 4, 4);
  for (const px of [-20, -8, 6, 18]) {
    g.beginPath();
    g.arc(px, 5, 1.5, 0, TAU);
    g.fill();
  }
  // The red ensign at the stern staff.
  g.fillStyle = '#c23b2e';
  g.beginPath();
  g.moveTo(-26, -20);
  g.lineTo(-17, -18);
  g.lineTo(-26, -15);
  g.closePath();
  g.fill();
  // Her reflection, broken in the swell.
  g.fillStyle = 'rgba(255,190,100,0.25)';
  for (const [rx, ry, rw] of [[-24, 17, 34], [-10, 22, 22], [2, 27, 14]]) {
    g.fillRect(rx, ry, rw, 1.6);
  }
  g.restore();

  // The room's back wall: iron-clad panels between the windows, each shaded top-dark
  // to foot-warm, the two centre panels taking the great lamp's warm pool of light,
  // with brushed metal texture, seams and scuffs worked into every panel.
  for (const [px, pw, warm] of [[0, 44, 0.25], [330, 140, 1], [810, 140, 1], [1236, 44, 0.25]]) {
    const panel = g.createLinearGradient(0, 0, 0, 372);
    panel.addColorStop(0, '#16242b');
    panel.addColorStop(0.55, PALETTE.wall);
    panel.addColorStop(1, '#2c2118');
    g.fillStyle = panel;
    g.fillRect(px, 0, pw, 372);
    if (warm > 0) {
      const poolW = g.createRadialGradient(px + pw / 2, 190, 8, px + pw / 2, 190, 190);
      poolW.addColorStop(0, `rgba(255,180,90,${0.20 * warm})`);
      poolW.addColorStop(1, 'rgba(255,180,90,0)');
      g.fillStyle = poolW;
      g.fillRect(px, 0, pw, 372);
      g.save();
      g.beginPath();
      g.rect(px, 0, pw, 372);
      g.clip();
      brushStrokes(g, px, 0, pw, 372, 30);
      // Scuffs and a dripped stain of old lamp oil.
      g.strokeStyle = 'rgba(0,0,0,0.28)';
      g.lineWidth = 1.2;
      for (const [sx, sy, sl] of [[18, 300, 42], [96, 66, 26], [52, 210, 34]]) {
        g.beginPath();
        g.moveTo(px + sx, sy);
        g.lineTo(px + sx + 4, sy + sl);
        g.stroke();
      }
      g.fillStyle = 'rgba(12,10,6,0.20)';
      g.beginPath();
      g.ellipse(px + pw * 0.7, 330, 12, 26, 0.1, 0, TAU);
      g.fill();
      g.restore();
    }
    // Panel inner bevel: a lit left edge, a dark right edge.
    g.fillStyle = 'rgba(200,225,230,0.10)';
    g.fillRect(px, 0, 2, 372);
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.fillRect(px + pw - 2, 0, 2, 372);
  }
  // Wall panel seams and brass rivets.
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 2;
  for (const x of [330, 470, 810, 950]) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 372);
    g.stroke();
  }
  for (const [x, y] of [[352, 40], [352, 330], [448, 40], [448, 330], [832, 40], [832, 330], [928, 40], [928, 330]]) {
    g.fillStyle = PALETTE.brassDark;
    g.beginPath();
    g.arc(x, y, 3, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,235,180,0.8)';
    g.beginPath();
    g.arc(x - 1, y - 1, 1.1, 0, TAU);
    g.fill();
  }

  // Arched window frames and mullions, dark iron with a warm edge.
  function windowFrame(x0, x1) {
    const w = x1 - x0;
    g.save();
    g.strokeStyle = '#101c22';
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(x0, 372);
    g.lineTo(x0, 90);
    g.quadraticCurveTo(x0 + w / 2, -30, x1, 90);
    g.lineTo(x1, 372);
    g.stroke();
    g.strokeStyle = 'rgba(255,190,100,0.25)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0 + 8, 372);
    g.lineTo(x0 + 8, 92);
    g.quadraticCurveTo(x0 + w / 2, -18, x1 - 8, 92);
    g.lineTo(x1 - 8, 372);
    g.stroke();
    // Mullions: one vertical, two cross bars.
    g.strokeStyle = '#101c22';
    g.lineWidth = 7;
    const mx = (x0 + x1) / 2;
    g.beginPath();
    g.moveTo(mx, 30);
    g.lineTo(mx, 372);
    g.moveTo(x0 + 6, 150);
    g.lineTo(x1 - 6, 150);
    g.moveTo(x0 + 6, 260);
    g.lineTo(x1 - 6, 260);
    g.stroke();
    g.restore();
  }
  windowFrame(44, 330);
  windowFrame(470, 810);
  windowFrame(950, 1236);
  // Glass: a faint diagonal sheen across each window and salt-grime gathering in the
  // lower corners, so the panes read as glass between the room and the dusk.
  g.save();
  for (const [x0, x1] of [[44, 330], [470, 810], [950, 1236]]) {
    const sheen = g.createLinearGradient(x0, 40, x0 + 150, 330);
    sheen.addColorStop(0, 'rgba(230,245,250,0.10)');
    sheen.addColorStop(0.45, 'rgba(230,245,250,0.015)');
    sheen.addColorStop(1, 'rgba(230,245,250,0)');
    g.fillStyle = sheen;
    g.beginPath();
    g.moveTo(x0 + 14, 360);
    g.lineTo(x0 + 90, 60);
    g.quadraticCurveTo(x0 + (x1 - x0) / 2, 6, x1 - 60, 52);
    g.lineTo(x0 + 130, 360);
    g.closePath();
    g.fill();
    const grime = g.createRadialGradient(x0 + 16, 366, 2, x0 + 16, 366, 60);
    grime.addColorStop(0, 'rgba(190,200,190,0.16)');
    grime.addColorStop(1, 'rgba(190,200,190,0)');
    g.fillStyle = grime;
    g.fillRect(x0 - 20, 300, 110, 80);
  }
  g.restore();
  // Window sills, warm wood catching the dusk.
  const sill = g.createLinearGradient(0, 366, 0, 384);
  sill.addColorStop(0, PALETTE.woodLight);
  sill.addColorStop(1, PALETTE.woodDark);
  g.fillStyle = sill;
  g.fillRect(36, 366, 302, 16);
  g.fillRect(462, 366, 356, 16);
  g.fillRect(942, 366, 302, 16);

  // Wood floor: two ranks of planks, each plank shaded on its own — lit edge toward
  // the lamp, dark butt joints, grain streaks running the length, and knots.
  const floor = g.createLinearGradient(0, 372, 0, 432);
  floor.addColorStop(0, '#5a3d24');
  floor.addColorStop(1, '#33220f');
  g.fillStyle = floor;
  g.fillRect(0, 372, W, 60);
  for (let row = 0; row < 2; row += 1) {
    const ry = 372 + row * 30;
    for (let x = -40 + (row % 2) * -30; x < W; x += 172) {
      const tone = 0.86 + ((x * 7 + row * 131) % 10) / 34;
      const pg = g.createLinearGradient(0, ry, 0, ry + 30);
      pg.addColorStop(0, `rgba(${Math.round(122 * tone)},${Math.round(84 * tone)},${Math.round(46 * tone)},0.55)`);
      pg.addColorStop(0.5, 'rgba(0,0,0,0)');
      pg.addColorStop(1, 'rgba(10,5,2,0.45)');
      g.fillStyle = pg;
      g.beginPath();
      g.moveTo(x, ry);
      g.lineTo(x + 172, ry);
      g.lineTo(x + 160, ry + 30);
      g.lineTo(x - 12, ry + 30);
      g.closePath();
      g.fill();
    }
  }
  g.save();
  g.beginPath();
  g.rect(0, 372, W, 60);
  g.clip();
  // Grain: long wavy streaks following the planks.
  for (let i = 0; i < 110; i += 1) {
    const gy = 376 + brand() * 52;
    const gx = brand() * W;
    const gl = 30 + brand() * 90;
    g.strokeStyle = brand() > 0.45 ? 'rgba(230,180,110,1)' : 'rgba(20,10,4,1)';
    g.globalAlpha = 0.05 + brand() * 0.09;
    g.lineWidth = 1 + brand() * 1.2;
    g.beginPath();
    g.moveTo(gx, gy);
    g.quadraticCurveTo(gx + gl / 2, gy + (brand() - 0.5) * 3, gx + gl, gy);
    g.stroke();
  }
  g.globalAlpha = 1;
  // Knots: dark rings with a lit lip.
  for (const [kx, ky] of [[240, 392], [700, 416], [1050, 388], [480, 420], [880, 398]]) {
    g.strokeStyle = 'rgba(24,12,4,0.75)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(kx, ky, 6, 3, 0, 0, TAU);
    g.stroke();
    g.beginPath();
    g.ellipse(kx, ky, 3, 1.6, 0, 0, TAU);
    g.stroke();
    g.strokeStyle = 'rgba(235,190,120,0.4)';
    g.beginPath();
    g.ellipse(kx, ky - 1.4, 6, 3, 0, Math.PI * 1.1, Math.PI * 1.9);
    g.stroke();
  }
  g.restore();
  g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.lineWidth = 2;
  for (let x = 0; x <= W; x += 86) {
    g.beginPath();
    g.moveTo(x, 372);
    g.lineTo(x - 24, 432);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(0, 402);
  g.lineTo(W, 402);
  g.stroke();
  const pool = g.createRadialGradient(640, 410, 10, 640, 410, 330);
  pool.addColorStop(0, 'rgba(255,190,100,0.16)');
  pool.addColorStop(1, 'rgba(255,190,100,0)');
  g.fillStyle = pool;
  g.fillRect(0, 372, W, 60);

  // The keeper's desk, left: warm oak, a brass oil lamp unlit, papers, an inkwell.
  const desk = g.createLinearGradient(70, 330, 70, 432);
  desk.addColorStop(0, PALETTE.woodLight);
  desk.addColorStop(1, PALETTE.woodDark);
  g.fillStyle = desk;
  g.fillRect(70, 330, 250, 16);
  g.fillStyle = PALETTE.woodDark;
  g.fillRect(84, 346, 14, 86);
  g.fillRect(292, 346, 14, 86);
  g.fillStyle = PALETTE.wood;
  g.fillRect(96, 372, 196, 34);
  g.strokeStyle = 'rgba(0,0,0,0.4)';
  g.strokeRect(96, 372, 196, 34);
  g.fillStyle = PALETTE.brassDark;
  g.beginPath();
  g.arc(194, 389, 4, 0, TAU);
  g.fill();
  // Wood grain across the desk top and a shadow line under its edge.
  g.save();
  g.beginPath();
  g.rect(70, 330, 250, 16);
  g.clip();
  brushStrokes(g, 70, 330, 250, 16, 22);
  g.restore();
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(70, 346, 250, 3);
  // Papers and inkwell on the desk: a chart sheet with ruled lines and a red course
  // line, a curled corner, and a quill resting in the inkwell.
  g.fillStyle = '#e8d9b0';
  g.save();
  g.translate(120, 322);
  g.rotate(-0.08);
  g.fillRect(0, 0, 46, 30);
  const paperShade = g.createLinearGradient(0, 0, 46, 30);
  paperShade.addColorStop(0, 'rgba(255,255,255,0.25)');
  paperShade.addColorStop(1, 'rgba(120,90,40,0.3)');
  g.fillStyle = paperShade;
  g.fillRect(0, 0, 46, 30);
  g.strokeStyle = 'rgba(70,80,90,0.6)';
  g.lineWidth = 1;
  for (const ly of [8, 14, 20]) {
    g.beginPath();
    g.moveTo(6, ly);
    g.lineTo(40, ly);
    g.stroke();
  }
  g.strokeStyle = 'rgba(194,59,46,0.75)';
  g.beginPath();
  g.moveTo(6, 26);
  g.quadraticCurveTo(22, 18, 40, 24);
  g.stroke();
  g.fillStyle = 'rgba(120,90,40,0.35)';
  g.beginPath();
  g.moveTo(46, 30);
  g.lineTo(38, 30);
  g.lineTo(46, 22);
  g.closePath();
  g.fill();
  g.restore();
  // The quill: a white feather leaning from the inkwell.
  g.save();
  g.translate(272, 318);
  g.rotate(0.5);
  g.fillStyle = '#f4efe4';
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(10, -16, 4, -30);
  g.quadraticCurveTo(-3, -16, 0, 0);
  g.fill();
  g.strokeStyle = 'rgba(150,140,120,0.8)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(3, -28);
  g.stroke();
  g.restore();
  g.fillStyle = '#1a2a30';
  g.beginPath();
  g.arc(272, 320, 9, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255,220,140,0.5)';
  g.beginPath();
  g.arc(272, 318, 4, 0, TAU);
  g.fill();

  finishSprite(g, W, H, 0.04);
  return c;
}

/** The keeper: white beard, navy peacoat, brass lantern in one hand, tall keeper's cap —
 * one recognisable silhouette. Lamp light warms his right side; his left stays teal-dark. */
export function paintKeeper() {
  const W = 190;
  const H = 258;
  const c = canvas(W, H);
  const g = c.getContext('2d');
  const cx = 95;

  // Shadow-side coat first: navy peacoat, flared at the hem, brass buttons.
  const coat = g.createLinearGradient(cx - 52, 0, cx + 52, 0);
  coat.addColorStop(0, '#101c28');
  coat.addColorStop(0.45, '#1d3247');
  coat.addColorStop(0.8, '#2c4a66');
  coat.addColorStop(1, '#3a5c78');
  g.fillStyle = coat;
  g.beginPath();
  g.moveTo(cx - 30, 96);
  g.quadraticCurveTo(cx - 52, 150, cx - 48, 208);
  g.lineTo(cx + 48, 208);
  g.quadraticCurveTo(cx + 52, 150, cx + 30, 96);
  g.closePath();
  g.fill();
  // Coat folds: deep shadow creases running down from the shoulders, warm lit ridges
  // between them on the lamp side, and a soft belly highlight where the cloth rounds.
  g.save();
  g.beginPath();
  g.moveTo(cx - 30, 96);
  g.quadraticCurveTo(cx - 52, 150, cx - 48, 208);
  g.lineTo(cx + 48, 208);
  g.quadraticCurveTo(cx + 52, 150, cx + 30, 96);
  g.closePath();
  g.clip();
  g.strokeStyle = 'rgba(5,12,20,0.5)';
  g.lineWidth = 5;
  for (const fx of [-34, -16, 22, 38]) {
    g.beginPath();
    g.moveTo(cx + fx * 0.6, 100);
    g.quadraticCurveTo(cx + fx, 152, cx + fx * 1.15, 206);
    g.stroke();
  }
  g.strokeStyle = 'rgba(140,180,215,0.28)';
  g.lineWidth = 3;
  for (const fx of [-24, 2, 30]) {
    g.beginPath();
    g.moveTo(cx + fx * 0.6, 102);
    g.quadraticCurveTo(cx + fx, 152, cx + fx * 1.12, 204);
    g.stroke();
  }
  const belly = g.createRadialGradient(cx + 14, 150, 4, cx + 14, 150, 52);
  belly.addColorStop(0, 'rgba(255,205,130,0.20)');
  belly.addColorStop(1, 'rgba(255,205,130,0)');
  g.fillStyle = belly;
  g.fillRect(cx - 54, 92, 108, 120);
  brushStrokes(g, cx - 52, 96, 104, 112, 46);
  // A pocket flap and a worn leather belt line.
  g.fillStyle = 'rgba(10,20,30,0.55)';
  g.fillRect(cx - 40, 168, 24, 9);
  g.fillStyle = 'rgba(70,44,20,0.8)';
  g.fillRect(cx - 48, 196, 96, 5);
  g.restore();
  // Coat hem and collar, with a warm rim on the lamp side.
  g.fillStyle = '#0d1620';
  g.fillRect(cx - 48, 200, 96, 10);
  g.fillStyle = '#16283a';
  g.beginPath();
  g.moveTo(cx - 26, 92);
  g.lineTo(cx, 112);
  g.lineTo(cx + 26, 92);
  g.lineTo(cx + 18, 82);
  g.lineTo(cx, 96);
  g.lineTo(cx - 18, 82);
  g.closePath();
  g.fill();
  // Brass buttons, each with a lit top-left and a dark under-shadow so they sit proud.
  for (const y of [122, 142, 162, 182]) {
    for (const bx of [cx + 8, cx - 8]) {
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.beginPath();
      g.arc(bx, y + 1.6, 3.6, 0, TAU);
      g.fill();
      const bg = g.createRadialGradient(bx - 1.2, y - 1.2, 0.4, bx, y, 3.6);
      bg.addColorStop(0, '#ffeeb0');
      bg.addColorStop(0.55, PALETTE.brassBright);
      bg.addColorStop(1, PALETTE.brassDark);
      g.fillStyle = bg;
      g.beginPath();
      g.arc(bx, y, 3.4, 0, TAU);
      g.fill();
    }
  }
  rimLight(g, [[cx + 46, 108], [cx + 52, 152], [cx + 47, 206]], 'rgba(255,205,110,0.85)', 3);

  // Arms: left arm down at his side, right arm raised holding the lantern.
  g.strokeStyle = '#1d3247';
  g.lineWidth = 17;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - 34, 106);
  g.quadraticCurveTo(cx - 52, 150, cx - 46, 196);
  g.stroke();
  g.beginPath();
  g.moveTo(cx + 34, 106);
  g.quadraticCurveTo(cx + 62, 128, cx + 66, 92);
  g.stroke();
  rimLight(g, [[cx + 40, 112], [cx + 64, 122], [cx + 70, 94]], 'rgba(255,205,110,0.8)', 2);
  // Sleeve shading: a shadow seam where each arm meets the coat, a lit fold along the
  // raised arm, and pale hands at the ends of the sleeves.
  g.strokeStyle = 'rgba(5,12,20,0.55)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx - 38, 104);
  g.quadraticCurveTo(cx - 50, 148, cx - 45, 190);
  g.stroke();
  g.strokeStyle = 'rgba(140,180,215,0.3)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx + 44, 116);
  g.quadraticCurveTo(cx + 60, 124, cx + 64, 100);
  g.stroke();
  g.fillStyle = '#e0a878';
  g.beginPath();
  g.arc(cx - 46, 200, 6, 0, TAU);
  g.fill();
  g.beginPath();
  g.arc(cx + 66, 88, 5.4, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(120,70,40,0.4)';
  g.beginPath();
  g.arc(cx - 44, 202, 2.4, 0, TAU);
  g.fill();

  // Head: weathered skin, white beard, tall keeper's cap.
  const skin = g.createLinearGradient(cx - 24, 0, cx + 24, 0);
  skin.addColorStop(0, '#c98d64');
  skin.addColorStop(0.6, '#e0a878');
  skin.addColorStop(1, '#f2c08e');
  g.fillStyle = skin;
  g.beginPath();
  g.arc(cx, 62, 24, 0, TAU);
  g.fill();
  // Face shading: teal shadow down the far cheek, a warm lit plane on the lamp side,
  // a nose shadow, weather lines and a rosy weather-beaten cheek.
  g.save();
  g.beginPath();
  g.arc(cx, 62, 24, 0, TAU);
  g.clip();
  g.fillStyle = 'rgba(40,80,92,0.35)';
  g.fillRect(cx - 24, 38, 13, 48);
  g.fillStyle = 'rgba(255,230,180,0.35)';
  g.fillRect(cx + 9, 38, 15, 48);
  g.fillStyle = 'rgba(190,90,60,0.28)';
  g.beginPath();
  g.ellipse(cx + 13, 68, 6, 4, 0, 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(120,70,40,0.5)';
  g.lineWidth = 1.3;
  g.beginPath();
  g.moveTo(cx + 1, 56);
  g.quadraticCurveTo(cx + 4, 64, cx + 1, 67);
  g.stroke();
  g.beginPath();
  g.moveTo(cx - 16, 52);
  g.quadraticCurveTo(cx - 10, 50, cx - 5, 52);
  g.stroke();
  brushStrokes(g, cx - 24, 38, 48, 48, 14);
  g.restore();
  // White beard, full and painted in strands.
  g.fillStyle = '#f4efe4';
  g.beginPath();
  g.moveTo(cx - 22, 66);
  g.quadraticCurveTo(cx - 26, 96, cx - 8, 104);
  g.quadraticCurveTo(cx, 112, cx + 8, 104);
  g.quadraticCurveTo(cx + 26, 96, cx + 22, 66);
  g.quadraticCurveTo(cx + 12, 78, cx, 78);
  g.quadraticCurveTo(cx - 12, 78, cx - 22, 66);
  g.fill();
  // Beard painted in strands: grey shadow strands beneath, white lit strands over them,
  // warm lamp tint at the tips on the lamp side.
  g.lineWidth = 1.4;
  for (const dx of [-17, -11, -4, 3, 9, 15]) {
    g.strokeStyle = 'rgba(150,142,124,0.75)';
    g.beginPath();
    g.moveTo(cx + dx, 74);
    g.quadraticCurveTo(cx + dx + 3, 90, cx + dx - 3, 102);
    g.stroke();
    g.strokeStyle = 'rgba(255,252,244,0.9)';
    g.beginPath();
    g.moveTo(cx + dx - 1.6, 74);
    g.quadraticCurveTo(cx + dx + 1, 90, cx + dx - 4, 101);
    g.stroke();
  }
  g.strokeStyle = 'rgba(255,196,110,0.55)';
  for (const dx of [6, 12, 18]) {
    g.beginPath();
    g.moveTo(cx + dx, 84);
    g.quadraticCurveTo(cx + dx + 2, 96, cx + dx - 2, 104);
    g.stroke();
  }
  // A shadow where the beard meets the coat.
  g.fillStyle = 'rgba(90,84,70,0.35)';
  g.beginPath();
  g.ellipse(cx, 106, 13, 4, 0, 0, TAU);
  g.fill();
  // Moustache and kind eyes under bushy white brows.
  g.fillStyle = '#f4efe4';
  g.beginPath();
  g.ellipse(cx - 8, 70, 9, 4, -0.2, 0, TAU);
  g.fill();
  g.beginPath();
  g.ellipse(cx + 8, 70, 9, 4, 0.2, 0, TAU);
  g.fill();
  g.fillStyle = '#2e2118';
  g.beginPath();
  g.arc(cx - 9, 58, 2.4, 0, TAU);
  g.arc(cx + 9, 58, 2.4, 0, TAU);
  g.fill();
  g.fillStyle = '#f4efe4';
  g.fillRect(cx - 15, 50, 12, 4);
  g.fillRect(cx + 3, 50, 12, 4);
  // Tall keeper's cap, navy with a brass badge and warm rim.
  g.fillStyle = '#16283a';
  g.beginPath();
  g.moveTo(cx - 25, 44);
  g.quadraticCurveTo(cx - 24, 12, cx, 10);
  g.quadraticCurveTo(cx + 24, 12, cx + 25, 44);
  g.closePath();
  g.fill();
  // Cap shading: a lit slope on the lamp side and a stitched seam down the crown.
  g.save();
  g.beginPath();
  g.moveTo(cx - 25, 44);
  g.quadraticCurveTo(cx - 24, 12, cx, 10);
  g.quadraticCurveTo(cx + 24, 12, cx + 25, 44);
  g.closePath();
  g.clip();
  const capShade = g.createLinearGradient(cx - 25, 0, cx + 25, 0);
  capShade.addColorStop(0, 'rgba(6,20,34,0.55)');
  capShade.addColorStop(0.6, 'rgba(0,0,0,0)');
  capShade.addColorStop(1, 'rgba(255,205,130,0.30)');
  g.fillStyle = capShade;
  g.fillRect(cx - 25, 8, 50, 38);
  g.strokeStyle = 'rgba(0,0,0,0.4)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(cx, 12);
  g.lineTo(cx, 42);
  g.stroke();
  brushStrokes(g, cx - 24, 10, 48, 34, 12);
  g.restore();
  g.fillStyle = '#0d1620';
  g.beginPath();
  g.ellipse(cx, 44, 28, 7, 0, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255,205,130,0.35)';
  g.beginPath();
  g.ellipse(cx + 8, 42.5, 16, 3.4, 0, 0, TAU);
  g.fill();
  // The cap badge, a tiny lit lamp.
  const badge = g.createRadialGradient(cx - 1.5, 28.5, 0.4, cx, 30, 5.4);
  badge.addColorStop(0, '#fff3c4');
  badge.addColorStop(0.6, PALETTE.brassBright);
  badge.addColorStop(1, PALETTE.brassDark);
  g.fillStyle = badge;
  g.beginPath();
  g.arc(cx, 30, 5, 0, TAU);
  g.fill();
  rimLight(g, [[cx + 24, 16], [cx + 25, 42]], 'rgba(255,205,110,0.9)', 2);

  // Boots and a glimpse of striped trousers, shaded round each leg.
  const legShade = g.createLinearGradient(cx - 26, 0, cx - 4, 0);
  legShade.addColorStop(0, '#18222e');
  legShade.addColorStop(0.6, '#2c3e50');
  legShade.addColorStop(1, '#3c5468');
  g.fillStyle = legShade;
  g.fillRect(cx - 26, 206, 22, 30);
  g.fillRect(cx + 4, 206, 22, 30);
  g.strokeStyle = 'rgba(160,190,210,0.25)';
  g.lineWidth = 1.4;
  for (const lx of [cx - 18, cx - 10, cx + 12, cx + 20]) {
    g.beginPath();
    g.moveTo(lx, 208);
    g.lineTo(lx, 234);
    g.stroke();
  }
  // Boot highlights on the lamp side of each toe.
  g.fillStyle = 'rgba(255,205,130,0.28)';
  g.beginPath();
  g.ellipse(cx + 20, 237, 7, 3, 0, 0, TAU);
  g.ellipse(cx - 9, 237, 6, 3, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#1a140e';
  g.beginPath();
  g.ellipse(cx - 15, 240, 16, 8, 0, 0, TAU);
  g.ellipse(cx + 15, 240, 16, 8, 0, 0, TAU);
  g.fill();

  // The brass hand lantern, glowing warm — his own small light.
  g.save();
  g.translate(cx + 66, 62);
  const lg = g.createRadialGradient(0, 0, 2, 0, 0, 30);
  lg.addColorStop(0, 'rgba(255,220,140,0.9)');
  lg.addColorStop(1, 'rgba(255,180,80,0)');
  g.fillStyle = lg;
  g.fillRect(-30, -30, 60, 60);
  g.fillStyle = PALETTE.brass;
  g.fillRect(-9, -14, 18, 26);
  g.fillStyle = PALETTE.lampHot;
  g.fillRect(-6, -10, 12, 18);
  g.fillStyle = PALETTE.brassDark;
  g.fillRect(-11, -16, 22, 4);
  g.fillRect(-11, 12, 22, 4);
  g.beginPath();
  g.arc(0, -16, 7, Math.PI, 0);
  g.strokeStyle = PALETTE.brassDark;
  g.lineWidth = 3;
  g.stroke();
  // The flame inside the glass, and a bright slash of reflection down the glass.
  g.fillStyle = '#fffbe0';
  g.beginPath();
  g.moveTo(0, 4);
  g.quadraticCurveTo(3.4, -2, 0, -8);
  g.quadraticCurveTo(-3.4, -2, 0, 4);
  g.fill();
  g.fillStyle = 'rgba(255,179,71,0.85)';
  g.beginPath();
  g.ellipse(0, 2, 2.6, 3.6, 0, 0, TAU);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.65)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(-6.5, -9);
  g.lineTo(-6.5, 8);
  g.stroke();
  // Warm light spilling onto the hand and sleeve below the lantern.
  const spill = g.createRadialGradient(0, 16, 2, 0, 16, 26);
  spill.addColorStop(0, 'rgba(255,196,110,0.4)');
  spill.addColorStop(1, 'rgba(255,196,110,0)');
  g.fillStyle = spill;
  g.fillRect(-26, -6, 52, 48);
  g.restore();

  finishSprite(g, W, H, 0.06);
  return c;
}

/** The gull: large, white, yellow beak, one yellow eye — perched, or wings spread in flight. */
export function paintGull(flying) {
  const W = flying ? 190 : 150;
  const H = flying ? 120 : 116;
  const c = canvas(W, H);
  const g = c.getContext('2d');

  const body = g.createLinearGradient(0, 0, W, H);
  body.addColorStop(0, '#ffffff');
  body.addColorStop(0.55, '#f2ede0');
  body.addColorStop(1, '#c9c2ae');
  g.fillStyle = body;
  if (!flying) {
    // Perched body, tail tucked, head up, watching the keeper.
    g.beginPath();
    g.moveTo(28, 78);
    g.quadraticCurveTo(20, 44, 52, 34);
    g.quadraticCurveTo(96, 22, 122, 44);
    g.quadraticCurveTo(138, 62, 128, 84);
    g.quadraticCurveTo(96, 98, 58, 92);
    g.quadraticCurveTo(38, 88, 28, 78);
    g.fill();
    // Folded wing, grey-tipped.
    g.fillStyle = '#d8d2c2';
    g.beginPath();
    g.moveTo(48, 48);
    g.quadraticCurveTo(92, 40, 118, 58);
    g.quadraticCurveTo(112, 78, 84, 82);
    g.quadraticCurveTo(60, 78, 48, 48);
    g.fill();
    g.fillStyle = '#8a8a80';
    g.beginPath();
    g.moveTo(112, 56);
    g.quadraticCurveTo(124, 62, 122, 76);
    g.quadraticCurveTo(112, 78, 104, 72);
    g.fill();
    // Layered feathers: scalloped rows across the folded wing and breast, each row a
    // soft shadow arc with a lit lip, so the plumage reads as feathers, not one fill.
    g.save();
    g.beginPath();
    g.moveTo(48, 48);
    g.quadraticCurveTo(92, 40, 118, 58);
    g.quadraticCurveTo(112, 78, 84, 82);
    g.quadraticCurveTo(60, 78, 48, 48);
    g.clip();
    for (let row = 0; row < 4; row += 1) {
      const fy = 50 + row * 8;
      for (let i = 0; i < 5; i += 1) {
        const fx = 52 + i * 14 + (row % 2) * 7;
        g.strokeStyle = 'rgba(120,116,100,0.55)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(fx, fy, 7, 0.15 * Math.PI, 0.85 * Math.PI);
        g.stroke();
        g.strokeStyle = 'rgba(255,255,250,0.7)';
        g.beginPath();
        g.arc(fx, fy - 1.2, 7, 0.2 * Math.PI, 0.8 * Math.PI);
        g.stroke();
      }
    }
    brushStrokes(g, 44, 40, 80, 44, 18);
    g.restore();
    // Breast shading: warm lamp light on the chest, cool shadow under the belly.
    const breast = g.createRadialGradient(52, 52, 2, 52, 52, 30);
    breast.addColorStop(0, 'rgba(255,214,150,0.35)');
    breast.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = breast;
    g.fillRect(24, 26, 60, 60);
    g.fillStyle = 'rgba(90,110,118,0.30)';
    g.beginPath();
    g.ellipse(76, 90, 34, 7, 0, 0, TAU);
    g.fill();
    // Head, beak, eye.
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(118, 30, 17, 0, TAU);
    g.fill();
    // Beak: a graded bill with a ridge line, a nostril and a darker tip.
    const beak = g.createLinearGradient(132, 22, 152, 34);
    beak.addColorStop(0, '#ffe082');
    beak.addColorStop(0.7, '#f2c94c');
    beak.addColorStop(1, '#d99426');
    g.fillStyle = beak;
    g.beginPath();
    g.moveTo(132, 24);
    g.lineTo(152, 31);
    g.lineTo(132, 37);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(150,100,20,0.7)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(133, 30);
    g.lineTo(150, 31);
    g.stroke();
    g.fillStyle = 'rgba(120,70,10,0.8)';
    g.beginPath();
    g.arc(138, 27, 1.3, 0, TAU);
    g.fill();
    // Head shading: a soft grey cap-shadow and a warm cheek from the lamp.
    g.fillStyle = 'rgba(140,140,128,0.35)';
    g.beginPath();
    g.ellipse(114, 17, 10, 5, -0.3, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,214,150,0.4)';
    g.beginPath();
    g.ellipse(126, 36, 6, 4, 0, 0, TAU);
    g.fill();
    // The eye: dark, ringed in gold skin, with a hard catchlight.
    g.fillStyle = '#e8a33a';
    g.beginPath();
    g.arc(124, 26, 4.6, 0, TAU);
    g.fill();
    g.fillStyle = '#2e2118';
    g.beginPath();
    g.arc(124, 26, 3, 0, TAU);
    g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(125.2, 24.8, 1.2, 0, TAU);
    g.fill();
    // Orange legs on the rail.
    g.strokeStyle = '#e8823a';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(66, 92);
    g.lineTo(66, 106);
    g.moveTo(92, 94);
    g.lineTo(92, 106);
    g.stroke();
    rimLight(g, [[60, 40], [96, 26], [126, 40]], 'rgba(255,205,110,0.85)', 2);
  } else {
    // In flight: wings spread wide, body angled, key in beak when carrying.
    g.save();
    g.translate(95, 58);
    g.rotate(-0.12);
    // Far wing.
    g.fillStyle = '#d8d2c2';
    g.beginPath();
    g.moveTo(-6, -4);
    g.quadraticCurveTo(-52, -34, -88, -26);
    g.quadraticCurveTo(-60, -12, -30, 0);
    g.quadraticCurveTo(-14, 4, -6, 2);
    g.fill();
    // Body.
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(0, 0, 52, 18, 0, 0, TAU);
    g.fill();
    // Near wing, raised.
    g.fillStyle = '#f7f3e8';
    g.beginPath();
    g.moveTo(0, -6);
    g.quadraticCurveTo(30, -52, 78, -58);
    g.quadraticCurveTo(60, -30, 34, -8);
    g.quadraticCurveTo(16, 0, 0, 2);
    g.fill();
    g.fillStyle = '#8a8a80';
    g.beginPath();
    g.moveTo(70, -56);
    g.quadraticCurveTo(80, -58, 82, -50);
    g.quadraticCurveTo(72, -44, 62, -46);
    g.fill();
    // Flight feathers: long separated strokes fanning to the wingtip, shadowed at
    // their roots, and a scalloped feather row down the far wing too.
    g.strokeStyle = 'rgba(130,126,110,0.65)';
    g.lineWidth = 1.6;
    for (const [fx, fy, tx, ty] of [[18, -22, 44, -44], [26, -16, 56, -50], [34, -10, 68, -54], [10, -14, 30, -34]]) {
      g.beginPath();
      g.moveTo(fx, fy);
      g.quadraticCurveTo((fx + tx) / 2, fy - 6, tx, ty);
      g.stroke();
    }
    g.strokeStyle = 'rgba(110,106,94,0.5)';
    for (const [fx, fy] of [[-58, -22], [-44, -16], [-30, -10]]) {
      g.beginPath();
      g.arc(fx, fy, 6, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    }
    // Belly shadow and a warm lamp wash on the breast in flight.
    g.fillStyle = 'rgba(90,110,118,0.30)';
    g.beginPath();
    g.ellipse(0, 10, 40, 6, 0, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,214,150,0.30)';
    g.beginPath();
    g.ellipse(26, -2, 18, 8, 0, 0, TAU);
    g.fill();
    // Head and beak, forward.
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(50, -8, 14, 0, TAU);
    g.fill();
    g.fillStyle = '#f2c94c';
    g.beginPath();
    g.moveTo(62, -12);
    g.lineTo(78, -6);
    g.lineTo(62, -2);
    g.closePath();
    g.fill();
    g.fillStyle = '#2e2118';
    g.beginPath();
    g.arc(54, -11, 2.6, 0, TAU);
    g.fill();
    // Tail feathers.
    g.fillStyle = '#d8d2c2';
    g.beginPath();
    g.moveTo(-46, -2);
    g.lineTo(-72, -10);
    g.lineTo(-70, 2);
    g.lineTo(-48, 8);
    g.closePath();
    g.fill();
    g.restore();
    rimLight(g, [[120, 8], [160, 4], [180, 20]], 'rgba(255,205,110,0.85)', 2);
  }

  finishSprite(g, W, H, 0.05);
  return c;
}

/** The ship's logbook on the desk: leather cover, brass corners, a ribbon. */
export function paintLogbook() {
  const c = canvas(96, 66);
  const g = c.getContext('2d');
  const cover = g.createLinearGradient(0, 0, 96, 66);
  cover.addColorStop(0, '#7a3b22');
  cover.addColorStop(0.6, '#5a2a18');
  cover.addColorStop(1, '#3c1c10');
  g.fillStyle = cover;
  g.beginPath();
  g.moveTo(6, 8);
  g.quadraticCurveTo(48, 0, 90, 8);
  g.lineTo(90, 56);
  g.quadraticCurveTo(48, 64, 6, 56);
  g.closePath();
  g.fill();
  g.fillStyle = '#f3e2b8';
  g.beginPath();
  g.moveTo(12, 12);
  g.quadraticCurveTo(48, 6, 84, 12);
  g.lineTo(84, 52);
  g.quadraticCurveTo(48, 58, 12, 52);
  g.closePath();
  g.fill();
  // Handwriting: ruled lines with ink strokes of uneven weight along them, a page
  // centre gutter in shadow and page edges lit by the lamp.
  g.strokeStyle = 'rgba(60,40,20,0.28)';
  g.lineWidth = 1;
  for (const y of [22, 30, 38, 46]) {
    g.beginPath();
    g.moveTo(20, y + 3);
    g.lineTo(76, y + 3);
    g.stroke();
  }
  g.strokeStyle = 'rgba(43,32,52,0.78)';
  g.lineCap = 'round';
  for (const y of [22, 30, 38, 46]) {
    let ix = 21;
    while (ix < 68) {
      const seg = 3 + ((ix * 13 + y * 7) % 9);
      g.lineWidth = 1 + ((ix + y) % 3) * 0.35;
      g.beginPath();
      g.moveTo(ix, y);
      g.quadraticCurveTo(ix + seg / 2, y - 1.6, ix + seg, y);
      g.stroke();
      ix += seg + 2.4;
    }
  }
  const gutter = g.createLinearGradient(40, 0, 56, 0);
  gutter.addColorStop(0, 'rgba(90,60,20,0)');
  gutter.addColorStop(0.5, 'rgba(90,60,20,0.4)');
  gutter.addColorStop(1, 'rgba(90,60,20,0)');
  g.fillStyle = gutter;
  g.fillRect(40, 8, 16, 48);
  g.strokeStyle = 'rgba(255,214,140,0.5)';
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(13, 13);
  g.quadraticCurveTo(48, 7, 83, 13);
  g.stroke();
  g.fillStyle = PALETTE.brassBright;
  for (const [x, y] of [[8, 10], [88, 10], [8, 54], [88, 54]]) {
    g.beginPath();
    g.arc(x, y, 3, 0, TAU);
    g.fill();
  }
  g.fillStyle = '#c23b2e';
  g.fillRect(44, 52, 8, 12);
  rimLight(g, [[8, 12], [48, 4], [88, 12]], 'rgba(255,205,110,0.8)', 2);
  finishSprite(g, 96, 66, 0.05);
  return c;
}

/** The iron hatch in the floor, closed (brass wheel) or swung open (dark stores below). */
export function paintHatch(open) {
  const c = canvas(240, 96);
  const g = c.getContext('2d');
  if (!open) {
    const iron = g.createLinearGradient(0, 0, 240, 96);
    iron.addColorStop(0, '#4a5a62');
    iron.addColorStop(0.5, '#2e3a40');
    iron.addColorStop(1, '#1c262b');
    g.fillStyle = iron;
    g.beginPath();
    g.moveTo(14, 18);
    g.lineTo(226, 18);
    g.lineTo(236, 78);
    g.lineTo(4, 78);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.lineWidth = 2;
    g.stroke();
    // Brushed iron texture, rust blooming at the corners, and scratches across the plate.
    g.save();
    g.beginPath();
    g.moveTo(14, 18);
    g.lineTo(226, 18);
    g.lineTo(236, 78);
    g.lineTo(4, 78);
    g.closePath();
    g.clip();
    brushStrokes(g, 0, 14, 240, 68, 52, false);
    for (const [rx, ry, rr] of [[16, 74, 22], [228, 72, 26], [220, 20, 16]]) {
      const rust = g.createRadialGradient(rx, ry, 1, rx, ry, rr);
      rust.addColorStop(0, 'rgba(150,80,36,0.4)');
      rust.addColorStop(1, 'rgba(150,80,36,0)');
      g.fillStyle = rust;
      g.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
    }
    g.strokeStyle = 'rgba(200,220,225,0.28)';
    g.lineWidth = 1;
    for (const [sx, sy, ex, ey] of [[40, 34, 88, 40], [150, 62, 205, 56], [60, 68, 104, 64]]) {
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(ex, ey);
      g.stroke();
    }
    g.restore();
    // Rivets and seams, each rivet with a lit top.
    for (const [x, y] of [[30, 30], [210, 30], [24, 66], [216, 66], [120, 26], [120, 70]]) {
      g.fillStyle = '#5d6f78';
      g.beginPath();
      g.arc(x, y, 3.4, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(230,245,250,0.75)';
      g.beginPath();
      g.arc(x - 1, y - 1.2, 1.2, 0, TAU);
      g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.moveTo(120, 18);
    g.lineTo(120, 78);
    g.stroke();
    // Brass wheel in the middle.
    g.save();
    g.translate(120, 48);
    g.strokeStyle = PALETTE.brass;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(0, 0, 20, 0, TAU);
    g.stroke();
    g.strokeStyle = PALETTE.brassBright;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, 0, 20, 0, TAU);
    g.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
      g.stroke();
    }
    g.fillStyle = PALETTE.brassDark;
    g.beginPath();
    g.arc(0, 0, 6, 0, TAU);
    g.fill();
    g.restore();
    rimLight(g, [[16, 20], [120, 18], [224, 20]], 'rgba(255,205,110,0.8)', 2);
  } else {
    // Open: the iron door swung up at the back, black stores below, warm light inside.
    g.fillStyle = '#05090b';
    g.beginPath();
    g.moveTo(14, 18);
    g.lineTo(226, 18);
    g.lineTo(236, 78);
    g.lineTo(4, 78);
    g.closePath();
    g.fill();
    const glow = g.createRadialGradient(120, 50, 4, 120, 50, 90);
    glow.addColorStop(0, 'rgba(255,190,100,0.5)');
    glow.addColorStop(1, 'rgba(255,190,100,0)');
    g.fillStyle = glow;
    g.fillRect(4, 18, 232, 60);
    // The door, swung open and leaning back.
    g.save();
    g.translate(120, 18);
    g.rotate(-0.5);
    g.fillStyle = '#2e3a40';
    g.fillRect(-110, -52, 220, 52);
    g.strokeStyle = 'rgba(0,0,0,0.5)';
    g.strokeRect(-110, -52, 220, 52);
    g.restore();
    g.fillStyle = PALETTE.brass;
    g.beginPath();
    g.arc(20, 24, 4, 0, TAU);
    g.arc(220, 24, 4, 0, TAU);
    g.fill();
  }
  finishSprite(g, 240, 96, 0.05);
  return c;
}

/** The oil can that waits inside the stores hatch. */
export function paintOilCan() {
  const c = canvas(64, 84);
  const g = c.getContext('2d');
  const tin = g.createLinearGradient(0, 0, 64, 0);
  tin.addColorStop(0, '#5d6f78');
  tin.addColorStop(0.5, '#8a9aa2');
  tin.addColorStop(1, '#3a4a52');
  g.fillStyle = tin;
  g.beginPath();
  g.moveTo(12, 22);
  g.lineTo(52, 22);
  g.lineTo(56, 76);
  g.lineTo(8, 76);
  g.closePath();
  g.fill();
  g.fillStyle = '#2e3a40';
  g.fillRect(26, 8, 12, 14);
  g.strokeStyle = '#8a9aa2';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(52, 30);
  g.quadraticCurveTo(62, 34, 58, 48);
  g.stroke();
  g.fillStyle = '#c23b2e';
  g.beginPath();
  g.moveTo(52, 34);
  g.lineTo(62, 30);
  g.lineTo(60, 44);
  g.closePath();
  g.fill();
  // Dents, a drip of oil down the tin, and a hard highlight on the lit edge.
  g.strokeStyle = 'rgba(20,30,36,0.5)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(24, 44, 5, 0.3, 2.4);
  g.stroke();
  g.fillStyle = 'rgba(24,18,8,0.65)';
  g.beginPath();
  g.moveTo(38, 24);
  g.quadraticCurveTo(41, 40, 39, 54);
  g.quadraticCurveTo(37, 40, 38, 24);
  g.fill();
  g.strokeStyle = 'rgba(240,250,252,0.6)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(15, 26);
  g.lineTo(17, 70);
  g.stroke();
  brushStrokes(g, 8, 20, 48, 56, 10, false);
  g.fillStyle = PALETTE.brassBright;
  g.font = 'bold 13px Georgia, serif';
  g.textAlign = 'center';
  g.fillText('OIL', 32, 56);
  rimLight(g, [[12, 24], [12, 74]], 'rgba(255,205,110,0.8)', 2);
  finishSprite(g, 64, 84, 0.05);
  return c;
}

/** The brass key, lying on the rail after the gull drops it. */
export function paintKey() {
  const c = canvas(76, 44);
  const g = c.getContext('2d');
  g.save();
  g.translate(38, 22);
  g.rotate(-0.25);
  const brass = g.createLinearGradient(-30, 0, 30, 0);
  brass.addColorStop(0, PALETTE.brassDark);
  brass.addColorStop(0.5, PALETTE.brassBright);
  brass.addColorStop(1, PALETTE.brass);
  g.fillStyle = brass;
  g.beginPath();
  g.arc(-20, 0, 11, 0, TAU);
  g.fill();
  g.fillStyle = '#2e2118';
  g.beginPath();
  g.arc(-20, 0, 6, 0, TAU);
  g.fill();
  g.fillStyle = brass;
  g.fillRect(-12, -4, 34, 8);
  g.fillRect(14, 4, 6, 10);
  g.fillRect(24, 4, 6, 8);
  // A worn highlight along the shaft and a dark groove in the bow.
  g.fillStyle = 'rgba(255,246,200,0.75)';
  g.fillRect(-12, -3.4, 34, 1.8);
  g.strokeStyle = 'rgba(90,60,14,0.8)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(-20, 0, 8.6, 0, TAU);
  g.stroke();
  g.restore();
  finishSprite(g, 76, 44, 0.06);
  return c;
}

/** The great lamp's brass pedestal and Fresnel lens housing, drawn each frame so the beam
 * and the glow can move; `lit` chooses cold glass or a burning lens. */
export function drawLamp(ctx, t, lit) {
  const cx = 640;
  const lensY = 148;
  // Pedestal: brass column on a round base.
  const ped = ctx.createLinearGradient(cx - 46, 0, cx + 46, 0);
  ped.addColorStop(0, '#6b4a18');
  ped.addColorStop(0.45, PALETTE.brass);
  ped.addColorStop(0.75, PALETTE.brassBright);
  ped.addColorStop(1, '#6b4a18');
  ctx.fillStyle = ped;
  ctx.fillRect(cx - 34, 250, 68, 122);
  // Pedestal panelling: recessed panels, a lit centre ridge, rivets and grime at the foot.
  ctx.strokeStyle = 'rgba(40,24,4,0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 26, 262, 52, 44);
  ctx.strokeRect(cx - 26, 316, 52, 44);
  ctx.strokeStyle = 'rgba(255,230,160,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 25, 263, 52, 44);
  const ridge = ctx.createLinearGradient(cx - 34, 0, cx + 34, 0);
  ridge.addColorStop(0, 'rgba(0,0,0,0)');
  ridge.addColorStop(0.5, 'rgba(255,240,190,0.35)');
  ridge.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ridge;
  ctx.fillRect(cx - 34, 250, 68, 122);
  ctx.fillStyle = 'rgba(30,20,8,0.5)';
  for (const [rx, ry] of [[-28, 256], [28, 256], [-28, 366], [28, 366], [0, 256], [0, 366]]) {
    ctx.beginPath();
    ctx.arc(cx + rx, ry, 2.4, 0, TAU);
    ctx.fill();
  }
  brushStrokes(ctx, cx - 34, 250, 68, 122, 26);
  ctx.fillStyle = '#3a2a10';
  ctx.fillRect(cx - 46, 366, 92, 10);
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.ellipse(cx, 376, 62, 10, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.ellipse(cx, 372, 62, 9, 0, 0, TAU);
  ctx.fill();
  // Crown above the lens.
  ctx.fillStyle = PALETTE.brassDark;
  ctx.beginPath();
  ctx.moveTo(cx - 58, 66);
  ctx.lineTo(cx + 58, 66);
  ctx.lineTo(cx + 44, 46);
  ctx.lineTo(cx - 44, 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.brassBright;
  ctx.beginPath();
  ctx.arc(cx, 42, 7, 0, TAU);
  ctx.fill();

  // The lens: concentric Fresnel rings inside a brass frame.
  const glow = lit ? 0.55 + 0.12 * Math.sin(t * 2.2) : 0.1;
  const halo = ctx.createRadialGradient(cx, lensY, 10, cx, lensY, 150);
  halo.addColorStop(0, `rgba(255,220,140,${glow})`);
  halo.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - 150, lensY - 150, 300, 300);
  const lens = ctx.createRadialGradient(cx - 18, lensY - 22, 6, cx, lensY, 88);
  if (lit) {
    lens.addColorStop(0, '#fffbe0');
    lens.addColorStop(0.4, '#ffe9a8');
    lens.addColorStop(0.8, '#ffb347');
    lens.addColorStop(1, '#e8823a');
  } else {
    lens.addColorStop(0, '#5d7a80');
    lens.addColorStop(0.6, '#33474e');
    lens.addColorStop(1, '#1c2c32');
  }
  ctx.fillStyle = lens;
  ctx.beginPath();
  ctx.arc(cx, lensY, 82, 0, TAU);
  ctx.fill();
  // Fresnel rings.
  ctx.strokeStyle = lit ? 'rgba(255,250,220,0.75)' : 'rgba(180,210,215,0.35)';
  ctx.lineWidth = 2;
  for (const r of [18, 34, 50, 66]) {
    ctx.beginPath();
    ctx.arc(cx, lensY, r, 0, TAU);
    ctx.stroke();
  }
  // Prismatic steps between the rings: alternating lit and shadowed arc segments, the
  // stepped glass of a real Fresnel lens, plus vertical fluting and a hot core bloom.
  for (let ring = 0; ring < 4; ring += 1) {
    const r0 = 12 + ring * 17;
    const r1 = r0 + 13;
    for (let seg = 0; seg < 10; seg += 1) {
      const a0 = (seg / 10) * TAU + ring * 0.31;
      const a1 = a0 + (TAU / 10) * 0.86;
      ctx.fillStyle = (seg + ring) % 2 === 0
        ? (lit ? 'rgba(255,252,230,0.20)' : 'rgba(190,220,225,0.10)')
        : (lit ? 'rgba(190,90,20,0.16)' : 'rgba(4,16,22,0.20)');
      ctx.beginPath();
      ctx.arc(cx, lensY, r1, a0, a1);
      ctx.arc(cx, lensY, r0, a1, a0, true);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, lensY, 80, 0, TAU);
  ctx.clip();
  ctx.strokeStyle = lit ? 'rgba(255,255,244,0.16)' : 'rgba(200,225,230,0.10)';
  ctx.lineWidth = 3;
  for (let fx = -72; fx <= 72; fx += 16) {
    ctx.beginPath();
    ctx.moveTo(cx + fx, lensY - 84);
    ctx.lineTo(cx + fx, lensY + 84);
    ctx.stroke();
  }
  // A bright slash of sky reflection on the cold glass / the bloom on the lit one.
  const sheen = ctx.createLinearGradient(cx - 70, lensY - 70, cx + 20, lensY + 30);
  sheen.addColorStop(0, lit ? 'rgba(255,255,255,0.20)' : 'rgba(220,240,245,0.28)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(cx - 82, lensY - 82, 164, 164);
  ctx.restore();
  if (lit) {
    const bloom = ctx.createRadialGradient(cx, lensY, 2, cx, lensY, 44);
    bloom.addColorStop(0, 'rgba(255,255,246,0.85)');
    bloom.addColorStop(1, 'rgba(255,255,246,0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(cx - 44, lensY - 44, 88, 88);
  }
  // Brass frame and struts.
  ctx.strokeStyle = PALETTE.brassDark;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(cx, lensY, 86, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, lensY, 86, 0, TAU);
  ctx.stroke();
  for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 78, lensY + Math.sin(a) * 78);
    ctx.lineTo(cx + Math.cos(a) * 92, lensY + Math.sin(a) * 92);
    ctx.stroke();
  }
  ctx.fillStyle = lit ? PALETTE.lampHot : '#8aa4a8';
  ctx.beginPath();
  ctx.arc(cx, lensY, 12, 0, TAU);
  ctx.fill();

  // The beam, sweeping slowly over the sea when the lamp burns.
  if (lit) {
    const sweep = Math.sin(t * 0.35) * 0.35;
    ctx.save();
    ctx.translate(cx, lensY);
    ctx.rotate(sweep);
    const beam = ctx.createLinearGradient(0, 0, 640, 0);
    beam.addColorStop(0, 'rgba(255,225,150,0.5)');
    beam.addColorStop(1, 'rgba(255,225,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(640, -110);
    ctx.lineTo(640, 110);
    ctx.lineTo(0, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/** Painted inventory icons, drawn small into the strip. */
export function paintIcon(id) {
  const c = canvas(40, 40);
  const g = c.getContext('2d');
  if (id === 'key') {
    g.save();
    g.translate(20, 20);
    g.rotate(-0.4);
    const brass = g.createLinearGradient(-16, 0, 16, 0);
    brass.addColorStop(0, PALETTE.brassDark);
    brass.addColorStop(0.5, PALETTE.brassBright);
    brass.addColorStop(1, PALETTE.brass);
    g.fillStyle = brass;
    g.beginPath();
    g.arc(-10, 0, 7, 0, TAU);
    g.fill();
    g.fillStyle = '#2e2118';
    g.beginPath();
    g.arc(-10, 0, 3.6, 0, TAU);
    g.fill();
    g.fillStyle = brass;
    g.fillRect(-5, -2.6, 20, 5.2);
    g.fillRect(9, 2.6, 3.6, 6);
    g.fillRect(14, 2.6, 3.6, 5);
    g.restore();
  } else if (id === 'sardines') {
    const tin = g.createLinearGradient(4, 0, 36, 0);
    tin.addColorStop(0, '#5d6f78');
    tin.addColorStop(0.5, '#b9c6cc');
    tin.addColorStop(1, '#3a4a52');
    g.fillStyle = tin;
    g.beginPath();
    g.ellipse(20, 20, 16, 11, 0, 0, TAU);
    g.fill();
    g.strokeStyle = PALETTE.brassDark;
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(20, 20, 16, 11, 0, 0, TAU);
    g.stroke();
    g.fillStyle = '#2e7d8a';
    g.beginPath();
    g.ellipse(20, 20, 11, 7, 0, 0, TAU);
    g.fill();
    // Two little sardines, silver-blue.
    g.fillStyle = '#dfe9ec';
    for (const [x, y, r] of [[15, 18, 0.3], [25, 22, -0.3]]) {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      g.beginPath();
      g.ellipse(0, 0, 7, 2.6, 0, 0, TAU);
      g.fill();
      g.restore();
    }
  } else if (id === 'oil') {
    const tin = g.createLinearGradient(10, 0, 30, 0);
    tin.addColorStop(0, '#5d6f78');
    tin.addColorStop(0.5, '#8a9aa2');
    tin.addColorStop(1, '#3a4a52');
    g.fillStyle = tin;
    g.fillRect(12, 12, 16, 22);
    g.fillStyle = '#2e3a40';
    g.fillRect(17, 6, 6, 6);
    g.strokeStyle = '#8a9aa2';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(28, 16);
    g.quadraticCurveTo(34, 18, 32, 26);
    g.stroke();
    g.fillStyle = PALETTE.brassBright;
    g.font = 'bold 8px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('OIL', 20, 28);
  }
  finishSprite(g, 40, 40, 0.05);
  return c;
}
