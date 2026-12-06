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

/** Grain + a soft warm wash clipped to whatever was just painted on `ctx`. */
export function finishSprite(ctx, w, h, warmAlpha = 0.05) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = ctx.createPattern(noiseCanvas(), 'repeat');
  ctx.fillRect(0, 0, w, h);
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

  // A few slow dusk clouds, brushed orange underneath.
  g.save();
  for (const [cx, cy, cw, ch, a] of [[210, 84, 190, 22, 0.5], [1010, 60, 230, 26, 0.45], [830, 130, 150, 18, 0.4], [420, 52, 130, 16, 0.4]]) {
    g.globalAlpha = a;
    const cg = g.createLinearGradient(0, cy - ch, 0, cy + ch);
    cg.addColorStop(0, '#7a6a72');
    cg.addColorStop(1, '#e8823a');
    g.fillStyle = cg;
    g.beginPath();
    g.ellipse(cx, cy, cw / 2, ch / 2, 0, 0, TAU);
    g.fill();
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
  g.restore();

  // The mail ship, small on the horizon, steaming for the light.
  g.save();
  g.translate(1058, 296);
  g.fillStyle = '#0a1c24';
  g.beginPath();
  g.moveTo(-34, 0);
  g.lineTo(34, 0);
  g.lineTo(24, 10);
  g.lineTo(-26, 10);
  g.closePath();
  g.fill();
  g.fillRect(-14, -16, 22, 16);
  g.fillRect(-4, -26, 5, 10);
  g.fillStyle = 'rgba(255,220,140,0.9)';
  g.fillRect(-10, -12, 4, 4);
  g.fillRect(-2, -12, 4, 4);
  g.restore();

  // The room's back wall: deep teal panels between the windows, warm where the lamp will shine.
  g.fillStyle = PALETTE.wall;
  g.fillRect(0, 0, 44, 372);
  g.fillRect(330, 0, 140, 372);
  g.fillRect(810, 0, 140, 372);
  g.fillRect(1236, 0, 44, 372);
  g.fillStyle = PALETTE.wallWarm;
  g.fillRect(330, 0, 140, 372);
  g.fillRect(810, 0, 140, 372);
  // Wall panel seams and brass rivets.
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 2;
  for (const x of [330, 470, 810, 950]) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 372);
    g.stroke();
  }
  g.fillStyle = PALETTE.brassDark;
  for (const [x, y] of [[352, 40], [352, 330], [448, 40], [448, 330], [832, 40], [832, 330], [928, 40], [928, 330]]) {
    g.beginPath();
    g.arc(x, y, 3, 0, TAU);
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
  // Window sills, warm wood catching the dusk.
  const sill = g.createLinearGradient(0, 366, 0, 384);
  sill.addColorStop(0, PALETTE.woodLight);
  sill.addColorStop(1, PALETTE.woodDark);
  g.fillStyle = sill;
  g.fillRect(36, 366, 302, 16);
  g.fillRect(462, 366, 356, 16);
  g.fillRect(942, 366, 302, 16);

  // Wood floor: planks with warm grain, a pool of light waiting for the lamp.
  const floor = g.createLinearGradient(0, 372, 0, 432);
  floor.addColorStop(0, '#5a3d24');
  floor.addColorStop(1, '#33220f');
  g.fillStyle = floor;
  g.fillRect(0, 372, W, 60);
  g.strokeStyle = 'rgba(0,0,0,0.4)';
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
  // Papers and inkwell on the desk.
  g.fillStyle = '#e8d9b0';
  g.save();
  g.translate(120, 322);
  g.rotate(-0.08);
  g.fillRect(0, 0, 46, 30);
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
  g.fillStyle = PALETTE.brassBright;
  for (const y of [122, 142, 162, 182]) {
    g.beginPath();
    g.arc(cx + 8, y, 3.4, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(cx - 8, y, 3.4, 0, TAU);
    g.fill();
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

  // Head: weathered skin, white beard, tall keeper's cap.
  const skin = g.createLinearGradient(cx - 24, 0, cx + 24, 0);
  skin.addColorStop(0, '#c98d64');
  skin.addColorStop(0.6, '#e0a878');
  skin.addColorStop(1, '#f2c08e');
  g.fillStyle = skin;
  g.beginPath();
  g.arc(cx, 62, 24, 0, TAU);
  g.fill();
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
  g.strokeStyle = 'rgba(180,170,150,0.7)';
  g.lineWidth = 1.4;
  for (const dx of [-14, -6, 2, 10]) {
    g.beginPath();
    g.moveTo(cx + dx, 76);
    g.quadraticCurveTo(cx + dx + 2, 90, cx + dx - 2, 100);
    g.stroke();
  }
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
  g.fillStyle = '#0d1620';
  g.beginPath();
  g.ellipse(cx, 44, 28, 7, 0, 0, TAU);
  g.fill();
  g.fillStyle = PALETTE.brassBright;
  g.beginPath();
  g.arc(cx, 30, 5, 0, TAU);
  g.fill();
  rimLight(g, [[cx + 24, 16], [cx + 25, 42]], 'rgba(255,205,110,0.9)', 2);

  // Boots and a glimpse of striped trousers.
  g.fillStyle = '#233140';
  g.fillRect(cx - 26, 206, 22, 30);
  g.fillRect(cx + 4, 206, 22, 30);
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
    // Head, beak, eye.
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(118, 30, 17, 0, TAU);
    g.fill();
    g.fillStyle = '#f2c94c';
    g.beginPath();
    g.moveTo(132, 24);
    g.lineTo(152, 31);
    g.lineTo(132, 37);
    g.closePath();
    g.fill();
    g.fillStyle = '#2e2118';
    g.beginPath();
    g.arc(124, 26, 3, 0, TAU);
    g.fill();
    g.fillStyle = '#f2c94c';
    g.beginPath();
    g.arc(124, 26, 1.4, 0, TAU);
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
  g.strokeStyle = 'rgba(60,40,20,0.5)';
  g.lineWidth = 1.4;
  for (const y of [22, 30, 38, 46]) {
    g.beginPath();
    g.moveTo(20, y);
    g.lineTo(76, y);
    g.stroke();
  }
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
    // Rivets and seams.
    g.fillStyle = '#5d6f78';
    for (const [x, y] of [[30, 30], [210, 30], [24, 66], [216, 66], [120, 26], [120, 70]]) {
      g.beginPath();
      g.arc(x, y, 3.4, 0, TAU);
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
