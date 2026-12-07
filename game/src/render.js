// The renderer: one draw of the whole frame, every frame, from the painted sprites art.js
// pre-rendered. Order is depth: room, lamp and beam, hatch, logbook, key and oil, keeper,
// gull, glints, then the interface — objective, dialogue, logbook overlay, inventory strip,
// title and ending screens. Nothing here holds game rules; it only shows the state.

import { CHOICE_LAYOUT, FIELD, FINALE_BUTTONS, FONT, FONT_UI, INVENTORY_LAYOUT, KEEPER, MENU_LAYOUT, PALETTE, SETTINGS_LAYOUT, TITLE_MENU_LAYOUT, VERB_LAYOUT, inventoryPanelHeight } from './config.js';
import { drawGlint, drawLamp, groundShadow, paintCaptain, paintIcon, paintPortrait, paintRain, paintRopeCoil, paintSailor, paintWreck } from './art.js';
import { choiceRects, currentChoice, glintFor, gullFlightPos, hotspotsFor, objectiveText } from './scenes.js';
import { NIGHT_TITLES } from './nights.js';
import { ITEM_DEFS } from './inventory.js';
import { MEMORY_LINE_GROUPS, MEMORY_LINE_TOTAL, N4_ENDING_NARRATION, logbookText } from './dialogue.js';

const TAU = Math.PI * 2;

/* ——— CREAM & BRONZE (Cio's palette steering, 2026-12-07) ———
 * The banners and information surfaces are CREAM-led: cream paper (#F5EDD8,
 * bright #FFFAEA), ink-brown text, bronze rules and borders, dark-amber
 * accents — the combination built around cream for the dusk-lighthouse
 * fiction. Teal stays where it belongs: the world art. */
const CC_INK = '#2E2118';
const CC_BRONZE = '#8C6A2F';
const CC_AMBER = '#B07C1E';

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

/** Chamfered-corner panel path — the banner family's silhouette: clipped
 * corners instead of plain rounded rectangles, one crafted shape language
 * for every banner, plaque and card in the game. */
function panelPath(ctx, x, y, w, h, cut) {
  const c = Math.min(cut, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w - c, y);
  ctx.lineTo(x + w, y + c);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x + c, y + h);
  ctx.lineTo(x, y + h - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function plaque(ctx, x, y, w, h, alpha = 0.82) {
  // THE CREAM-PANEL SIGNATURE: every information surface in the game is a
  // cream panel with clipped corners, a bronze border, bronze corner studs
  // and a stitched inner rule, ink-brown text on top — information on cream,
  // dark text, legible at a glance.
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#F5EDD8';
  panelPath(ctx, x, y, w, h, Math.min(7, h / 3));
  ctx.fill();
  ctx.strokeStyle = CC_BRONZE;
  ctx.lineWidth = 1.5;
  panelPath(ctx, x, y, w, h, Math.min(7, h / 3));
  ctx.stroke();
  if (w >= 90 && h >= 34) {
    ctx.strokeStyle = 'rgba(140,106,47,0.45)';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    panelPath(ctx, x + 5, y + 5, w - 10, h - 10, Math.min(5, h / 3));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = CC_BRONZE;
  ctx.fillRect(x + 8, y + 6, 3, 3);
  ctx.fillRect(x + w - 11, y + 6, 3, 3);
  ctx.fillRect(x + 8, y + h - 9, 3, 3);
  ctx.fillRect(x + w - 11, y + h - 9, 3, 3);
  ctx.restore();
}

/** The night ribbon: a true ribbon silhouette in the same cream & bronze
 * family — a folded left tip and a swallowtail notch at the right end,
 * stitched rules along both edges. */
function ribbonPanel(ctx, x, y, w, h) {
  const notch = 11;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w - notch, y + h / 2);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = '#F5EDD8';
  ctx.fill();
  ctx.strokeStyle = CC_BRONZE;
  ctx.lineWidth = 2;
  ctx.stroke();
  // The fold: a dim-cream wedge at the left tip, ruled in bronze.
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 9, y + h / 2);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fillStyle = '#DFCDA0';
  ctx.fill();
  ctx.strokeStyle = CC_BRONZE;
  ctx.lineWidth = 1;
  ctx.stroke();
  // Stitched rules along the top and bottom edges.
  ctx.strokeStyle = 'rgba(140,106,47,0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x + 15, y + 4);
  ctx.lineTo(x + w - notch - 6, y + 4);
  ctx.moveTo(x + 15, y + h - 4);
  ctx.lineTo(x + w - notch - 6, y + h - 4);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/* Deterministic parchment grain so the panels never shimmer between frames. */
let parchSeed = 424243;
function prand() {
  parchSeed = (parchSeed * 1103515245 + 12345) & 0x7fffffff;
  return parchSeed / 0x7fffffff;
}

function parchmentPanel(ctx, x, y, w, h) {
  // Cream panel — the game's one information surface: a clean cream fill,
  // clipped corners, a bronze border, and a stitched bronze inner rule.
  // No grain, no stains.
  ctx.fillStyle = '#F5EDD8';
  panelPath(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = CC_BRONZE;
  ctx.lineWidth = 2.5;
  panelPath(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140,106,47,0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 4]);
  panelPath(ctx, x + 6, y + 6, w - 12, h - 12, 7);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const icons = {};

  function icon(id) {
    if (!icons[id]) icons[id] = paintIcon(id);
    return icons[id];
  }

  const portraits = {};
  function portrait(speaker) {
    const key = ['KEEPER', 'GULL', 'SAILOR', 'CAPTAIN'].includes(speaker) ? speaker : 'KEEPER';
    if (!portraits[key]) portraits[key] = paintPortrait(key);
    return portraits[key];
  }

  function titleCase(name) {
    return String(name ?? '').toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  }

  /* =================================================================================
   * THE LIVING FRAME — dynamic light, parallax, character animation, atmosphere and
   * a cinematic camera, all layered over the painted plates. Everything below is a
   * pure function of the state and the frame time `t` (deterministic hashes, never
   * Math.random), so staged screenshots stay byte-identical across double draws.
   * The interaction plane is never transformed: parallax moves only the far plate
   * and the foreground silhouettes, and the camera push-in runs only during story
   * beats (dialogue, the gull's flight, an ending's first seconds), when clicks
   * advance dialogue or are inert — it always settles back to the neutral frame.
   * ================================================================================= */
  let prevLampLit = null;
  let flareStart = -10;
  let beat = null;
  let beatKey = null;
  let endingKey = null;

  const det01 = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v));

  /** Watch the state for story beats and the lamp's ignition; returns the live
   * camera move (or null). First sight of a beat starts it part-way in, so a
   * staged frame (fixed t) shows the same mid-beat moment on every load. */
  function currentBeat(state, t) {
    if (state.screen === 'play') {
      if (state.lampLit && prevLampLit === false) flareStart = t - 0.25;
      if (state.lampLit && prevLampLit === null) flareStart = t - 0.55;
      const front = state.dialogue[0];
      if (front && /crack/i.test(front.text)) {
        if (beatKey !== 'crack') { beatKey = 'crack'; beat = { start: t - 0.9, dur: 3.0, fx: 640, fy: 339, s: 1.05 }; }
      } else if (state.gullFlight) {
        if (beatKey !== 'flight') { beatKey = 'flight'; beat = { start: t - 0.4, dur: 2.4, fx: 980, fy: 435, s: 1.04 }; }
      } else if (beatKey === 'flight') {
        beatKey = 'keydrop'; beat = { start: t - 0.2, dur: 1.6, fx: 936, fy: 557, s: 1.045 };
      } else if (state.lampLit && prevLampLit === false) {
        beatKey = 'ignite'; beat = { start: t - 0.5, dur: 2.4, fx: 640, fy: 339, s: 1.055 };
      }
    }
    if (state.screen === 'end') {
      const key = state.ending ? state.ending.id : 'lit';
      if (endingKey !== key) {
        endingKey = key;
        beatKey = 'ending';
        beat = { start: t - 1.0, dur: 2.6, fx: state.ending ? 430 : 640, fy: state.ending ? 500 : 300, s: 1.04 };
      }
    }
    prevLampLit = state.lampLit;
    if (!beat) return null;
    const p = (t - beat.start) / beat.dur;
    if (p > 1) { beat = null; return null; }
    const env = Math.sin(Math.PI * clampN(p, 0, 1));
    return { scale: 1 + (beat.s - 1) * env, fx: beat.fx, fy: beat.fy, env };
  }

  function applyBeatCam(b) {
    ctx.translate(b.fx, b.fy);
    ctx.scale(b.scale, b.scale);
    ctx.translate(-b.fx, -b.fy);
  }

  function drawLetterbox(env) {
    if (env <= 0.01) return;
    const h = 30 * env;
    ctx.fillStyle = 'rgba(7,39,43,0.92)';
    ctx.fillRect(0, 0, FIELD.width, h);
    ctx.fillRect(0, FIELD.sceneHeight - h, FIELD.width, h);
  }

  /** The far layer: the painted plate drawn with a small bleed, drifting a few
   * pixels against the keeper and breathing on its own slow cycle. */
  function drawPlate(img, t, focusX = 640, full = false) {
    const H = full ? FIELD.height : FIELD.sceneHeight;
    const ox = Math.sin(t * 0.19) * 1.8 + clampN((640 - focusX) * 0.004, -2.5, 2.5);
    const oy = Math.cos(t * 0.15) * 1.3;
    ctx.drawImage(img, -9 + ox, -7 + oy, FIELD.width + 18, H + 14);
  }

  /** The keeper, alive: walk-cycle frames while he walks (with bob and a coat-sway
   * rotation), a breathing idle otherwise, and his hand lantern — a flickering
   * warm glow that follows him, pools on the floor, and rises when he lifts it
   * to look at something. Returns the bob so the shoulder gull can ride it. */
  function drawKeeperAlive(state, sprites, t) {
    const frames = sprites.keeperFrames || [sprites.keeper];
    const walking = !!state.walking;
    let img = frames[1] || sprites.keeper;
    if (walking && frames.length > 1) {
      img = frames[Math.floor(Math.abs(state.walkPhase) / (Math.PI / 2)) % frames.length];
    }
    const feetY = KEEPER.feetY;
    const bob = walking ? Math.abs(Math.sin(state.walkPhase)) * 7 : Math.sin(t * 1.4) * 2.6;
    const sway = walking ? Math.sin(state.walkPhase) * 3 : Math.sin(t * 0.9) * 1.6;
    const cyc = t % 8;
    const raise = (!walking && cyc > 5.2 && cyc < 6.1) ? Math.sin(((cyc - 5.2) / 0.9) * Math.PI) * 19 : 0;
    const lx = state.keeperX + 64 + sway * 0.7;
    const ly = feetY - 150 - raise + (walking ? Math.abs(Math.sin(state.walkPhase)) * 3.5 : 0);
    const flick = 0.82 + 0.10 * Math.sin(t * 11.3) + 0.08 * Math.sin(t * 23.7 + 1.3);
    // The glow, behind him and spilling past his silhouette.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(lx, ly, 3, lx, ly, 150 * flick + 45);
    glow.addColorStop(0, 'rgba(245,237,216,0.50)');
    glow.addColorStop(0.35, 'rgba(245,237,216,0.18)');
    glow.addColorStop(1, 'rgba(245,237,216,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 226, ly - 226, 452, 452);
    ctx.restore();
    // Its pool on the floorboards.
    ctx.save();
    ctx.translate(state.keeperX + 31, feetY + 5);
    ctx.scale(1, 0.22);
    const pool = ctx.createRadialGradient(0, 0, 7, 0, 0, 191);
    pool.addColorStop(0, `rgba(245,237,216,${0.16 * flick})`);
    pool.addColorStop(1, 'rgba(245,237,216,0)');
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.arc(0, 0, 191, 0, TAU);
    ctx.fill();
    ctx.restore();
    groundShadow(ctx, state.keeperX, feetY + 7, 108, 17, 0.4);
    ctx.save();
    ctx.translate(state.keeperX, feetY - bob);
    ctx.rotate(walking ? Math.sin(state.walkPhase) * 0.012 : Math.sin(t * 1.4) * 0.0035);
    ctx.scale(1, walking ? 1 : 1 + 0.004 * Math.sin(t * 1.4));
    ctx.drawImage(img, -165, -449, 331, 449);
    ctx.restore();
    // The lantern itself, swinging gently from his hand.
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(sway * 0.012);
    ctx.strokeStyle = '#0C3B40';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, -12);
    ctx.stroke();
    ctx.strokeRect(-8, -9, 16, 21);
    ctx.fillStyle = '#07272B';
    ctx.fillRect(-9, -12, 18, 4);
    ctx.fillRect(-9, 11, 18, 4);
    const core = ctx.createRadialGradient(0, 1, 0.5, 0, 1, 7);
    core.addColorStop(0, 'rgba(255,250,234,0.98)');
    core.addColorStop(1, 'rgba(245,237,216,0.15)');
    ctx.fillStyle = core;
    ctx.fillRect(-6, -7, 12, 17);
    ctx.restore();
    return bob;
  }

  /** The perched gull, alive: a slow head-tilt, an occasional hop, and a brief
   * wing flutter every few seconds (a painted wing shape lifting off her back). */
  function drawGullPerchedAlive(img, x, y, w, h, t, seed = 0) {
    const cyc = (t + seed * 1.37) % 6.5;
    const hop = cyc < 0.38 ? Math.sin((cyc / 0.38) * Math.PI) * 6 : 0;
    const tilt = Math.sin(t * 0.8 + seed) * 0.025
      + (cyc > 3.1 && cyc < 3.5 ? Math.sin(((cyc - 3.1) / 0.4) * Math.PI) * -0.06 : 0);
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    ctx.rotate(tilt);
    ctx.drawImage(img, -w / 2, -h - hop, w, h);
    const f = (t + seed * 2.11) % 7.3;
    if (f > 5.6 && f < 6.15) {
      const a = Math.sin(((f - 5.6) / 0.55) * Math.PI);
      ctx.save();
      ctx.translate(-w * 0.05, -h * 0.62 - hop);
      ctx.rotate(-0.5 * a);
      ctx.fillStyle = 'rgba(238,236,226,0.85)';
      ctx.beginPath();
      ctx.ellipse(0, 0, w * 0.30, h * 0.13, -0.35, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(127,168,160,0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /** The flying gull: wings beating (a vertical squash at wingbeat rate), body
   * pitched along her path, bobbing between beats. x/y are her centre. */
  function drawGullFlyingAlive(img, x, y, w, h, t, phase) {
    const flap = 1 - 0.16 * Math.abs(Math.sin(t * 9));
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 4.5) * 3);
    ctx.rotate(phase === 'out' ? -0.06 : 0.04);
    ctx.scale(1, flap);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  /** The sailor: a gentle sway, and — once rescued, at full size — a waving arm
   * (a painted sleeve stroke with a hand) that rises and waves in long cycles. */
  function drawSailorAlive(img, x, y, w, h, t, wave) {
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    ctx.rotate(Math.sin(t * 1.1 + x) * 0.006);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
    if (!wave) return;
    const cyc = t % 4.2;
    if (cyc >= 2.4) return;
    const sx = x + w * 0.70;
    const sy = y + h * 0.34;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.7 + Math.sin(t * 7) * 0.28);
    ctx.strokeStyle = '#0C3B40';
    ctx.lineWidth = Math.max(5, w * 0.075);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.16, -h * 0.20);
    ctx.stroke();
    ctx.fillStyle = '#F5EDD8';
    ctx.beginPath();
    ctx.arc(w * 0.17, -h * 0.21, Math.max(3, w * 0.045), 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  /** Dust motes drifting in warm light around (cx, cy). */
  function drawDust(t, cx, cy, r, n = 18) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i += 1) {
      const px = cx + Math.sin(t * 0.11 * (1 + det01(i) * 0.7) + i * 2.39) * r * (0.35 + det01(i + 9) * 0.65);
      const py = cy + Math.cos(t * 0.09 + i * 1.71) * r * 0.55 + Math.sin(t * 0.23 + i) * 6;
      const a = 0.05 + 0.10 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1));
      ctx.fillStyle = `rgba(245,237,216,${a})`;
      ctx.beginPath();
      ctx.arc(px, py, 1 + det01(i + 4) * 1.6, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Sun/moon glitter shimmering on a sea region. */
  function drawSeaSparkle(t, x0, x1, y0, y1, n = 34, pale = false) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i += 1) {
      const px = x0 + det01(i + 21) * (x1 - x0);
      const py = y0 + det01(i + 22) * (y1 - y0);
      const tw = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.93);
      ctx.strokeStyle = pale ? `rgba(245,237,216,${0.08 + 0.24 * tw})` : `rgba(255,250,234,${0.10 + 0.30 * tw})`;
      ctx.lineWidth = 1.2;
      const len = 4 + det01(i + 23) * 10 * (0.5 + tw * 0.5);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + len, py);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Slow cloud drift: soft warm (or moonlit) banks crossing the sky. */
  function drawCloudDrift(t, night = false) {
    ctx.save();
    for (let k = 0; k < 3; k += 1) {
      const cx = ((det01(k + 31) * 900 + t * (6 + k * 2)) % 1500) - 110;
      const cy = 40 + k * 46 + Math.sin(t * 0.3 + k) * 3;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 90 + k * 30);
      g.addColorStop(0, night ? 'rgba(245,237,216,0.05)' : 'rgba(245,237,216,0.05)');
      g.addColorStop(1, 'rgba(245,237,216,0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.32);
      ctx.beginPath();
      ctx.arc(0, 0, 90 + k * 30, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Distant birds crossing, one small flight every long cycle. */
  function drawBirds(t) {
    const lt = t % 27;
    if (lt >= 9) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(7,39,43,0.55)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let b = 0; b < 3; b += 1) {
      const bx = -60 + lt * 95 - b * 46;
      const by = 64 + b * 22 + Math.sin(t * 2 + b) * 4;
      const flap = Math.sin(t * 6 + b * 1.4) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + flap * 0.4);
      ctx.quadraticCurveTo(bx - 4, by - 3 - flap, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 3 - flap, bx + 9, by + flap * 0.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Sea spray lifting off the gallery rail's seaward side. */
  function drawSpray(t) {
    ctx.save();
    for (let i = 0; i < 16; i += 1) {
      const p = (t * 0.35 + det01(i + 41)) % 1;
      const px = 180 + det01(i + 42) * 920;
      const py = 748 - p * 80;
      ctx.fillStyle = `rgba(245,237,216,${(1 - p) * 0.25})`;
      ctx.beginPath();
      ctx.arc(px, py, 1.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Steam wisps rising and swaying over the cottage pot. */
  function drawSteamWisps(t, cx, cy) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k += 1) {
      const p = (t * 0.22 + k / 3) % 1;
      const x = cx + Math.sin(t * 1.3 + k * 2.1) * 8 * p;
      const y = cy - p * 94;
      ctx.strokeStyle = `rgba(245,240,228,${(1 - p) * 0.20})`;
      ctx.lineWidth = 2 + p * 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(t * 1.3 + k * 2.1) * 2, cy);
      ctx.quadraticCurveTo(x - 6, y + 16, x, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Animated storm rain: two fixed-streak layers sliding past each other, plus
   * droplet trails running down the lamp-room glass. */
  function drawRainAlive(t) {
    for (const off of [0, 47]) {
      ctx.save();
      ctx.translate(-((t * 36 + off) % 28), ((t * 54 + off) % 28));
      paintRain(ctx, FIELD.width + 40, FIELD.sceneHeight + 40, off === 0 ? 80 : 50);
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = 'rgba(165,195,185,0.5)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 14; i += 1) {
      const px = 60 + det01(i + 61) * 1160;
      const py = ((det01(i + 62) * 520 + t * (18 + det01(i + 63) * 20)) % 520) + 28;
      ctx.globalAlpha = 0.25 + det01(i + 64) * 0.3;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 1, py + 9 + det01(i + 65) * 8);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Lightning on a slow deterministic schedule: a double flash, long quiet
   * between. (At the staged storm frame's t it is quiet, as before.) */
  function lightningAlpha(t) {
    const c = t % 13;
    if (c < 0.10) return Math.sin((c / 0.10) * Math.PI) * 0.22;
    if (c > 0.24 && c < 0.36) return Math.sin(((c - 0.24) / 0.12) * Math.PI) * 0.16;
    return 0;
  }

  /** The lamp's ignition flare: a bloom and an expanding ring that settle. */
  function drawLampFlare(t) {
    const p = (t - flareStart) / 1.4;
    if (p < 0 || p > 1) return;
    const cx = 640;
    const cy = 355;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bloom = ctx.createRadialGradient(cx, cy, 3, cx, cy, 104 + p * 226);
    bloom.addColorStop(0, `rgba(255,250,230,${0.55 * (1 - p)})`);
    bloom.addColorStop(1, 'rgba(245,237,216,0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(cx - 348, cy - 348, 696, 696);
    ctx.strokeStyle = `rgba(255,250,234,${0.35 * (1 - p)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 35 + p * 209, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  /** Foreground silhouettes — the near layer of the parallax, drifting against
   * the far plate. Side corners and edges only: the play plane stays clear. */
  function drawForeground(state, t) {
    const cam = Math.sin(t * 0.23) * 2 + clampN((640 - (state.keeperX ?? 640)) * 0.01, -4, 4);
    ctx.save();
    if (state.location === 'gallery') {
      ctx.fillStyle = 'rgba(7,39,43,0.5)';
      for (const gx of [-6, 1246]) {
        ctx.fillRect(gx + cam * 2, 619, 17, 132);
        ctx.beginPath();
        ctx.arc(gx + cam * 2 + 9, 612, 14, 0, TAU);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(7,39,43,0.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i += 1) {
        const bx = 20 + i * 108 + cam * 2;
        ctx.beginPath();
        ctx.moveTo(bx, 752);
        ctx.quadraticCurveTo(bx + Math.sin(t * 1.6 + i) * 3, 720, bx + 2 + Math.sin(t * 1.6 + i) * 5, 700 + det01(i + 71) * 17);
        ctx.stroke();
      }
    } else if (state.location === 'cottage') {
      // Hanging herb bundles in the top corners, swaying.
      ctx.strokeStyle = 'rgba(7,39,43,0.55)';
      ctx.lineWidth = 2;
      for (const hx of [28, 1224]) {
        const sw = Math.sin(t * 1.1 + hx) * 4;
        ctx.beginPath();
        ctx.moveTo(hx, 0);
        ctx.lineTo(hx + sw, 59);
        ctx.stroke();
        ctx.fillStyle = 'rgba(7,39,43,0.55)';
        for (let lf = 0; lf < 5; lf += 1) {
          ctx.beginPath();
          ctx.ellipse(hx + sw + (lf - 2) * 7, 70 + Math.abs(lf - 2) * 5, 7, 16, (lf - 2) * 0.3, 0, TAU);
          ctx.fill();
        }
      }
    } else if (state.location === 'stair') {
      // The banister's near silhouette down the right edge.
      ctx.strokeStyle = 'rgba(7,39,43,0.55)';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(1252 + cam * 2, 104);
      ctx.lineTo(1176 + cam * 2, 752);
      ctx.stroke();
      ctx.lineWidth = 12;
      for (let i = 0; i < 4; i += 1) {
        const px = 1236 + cam * 2 - i * 33;
        ctx.beginPath();
        ctx.moveTo(px, 226 + i * 146);
        ctx.lineTo(px - 14, 341 + i * 146);
        ctx.stroke();
      }
    } else {
      // Lamp room: a hanging chain in the top-right corner, swaying almost
      // imperceptibly, and the desk's near edge darkening the bottom corners.
      ctx.strokeStyle = 'rgba(7,39,43,0.5)';
      ctx.lineWidth = 3;
      const sw = Math.sin(t * 0.9) * 3;
      for (let i = 0; i < 7; i += 1) {
        ctx.beginPath();
        ctx.ellipse(1246 + sw * (i / 7), 14 + i * 23, 5.9, 9.4, 0, 0, TAU);
        ctx.stroke();
      }
      const edge = ctx.createLinearGradient(0, 689, 0, 752);
      edge.addColorStop(0, 'rgba(7,39,43,0)');
      edge.addColorStop(1, 'rgba(7,39,43,0.30)');
      ctx.fillStyle = edge;
      ctx.fillRect(0, 689, FIELD.width, 63);
    }
    ctx.restore();
  }

  function divider(cx, y) {
    ctx.save();
    ctx.strokeStyle = 'rgba(140,106,47,0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 92, y);
    ctx.lineTo(cx - 10, y);
    ctx.moveTo(cx + 10, y);
    ctx.lineTo(cx + 92, y);
    ctx.stroke();
    ctx.fillStyle = CC_BRONZE;
    ctx.beginPath();
    ctx.moveTo(cx, y - 5);
    ctx.lineTo(cx + 5, y);
    ctx.lineTo(cx, y + 5);
    ctx.lineTo(cx - 5, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Night 3 location props, painted once and cached like the icons (main.js's
  // sprite table is frozen, so the renderer owns these).
  const props = {};
  function prop(name) {
    if (!props[name]) {
      props[name] = name === 'sailor' ? paintSailor()
        : name === 'captain' ? paintCaptain()
          : name === 'wreck' ? paintWreck() : paintRopeCoil();
    }
    return props[name];
  }

  function drawDialogue(state) {
    const line = state.dialogue[0];
    if (!line) return;
    const { x, y, w, h } = CHOICE_LAYOUT;
    plaque(ctx, x, y, w, h, 1);
    // Circular speaker portrait with a brass ring, left of the bar.
    ctx.save();
    ctx.beginPath();
    ctx.arc(72, 690, 38, 0, TAU);
    ctx.clip();
    ctx.drawImage(portrait(line.speaker), 34, 652, 76, 76);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = CC_BRONZE;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(72, 690, 38, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 14px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(line.speaker, 126, 658);
    if (line.memory) {
      ctx.fillStyle = CC_AMBER;
      ctx.font = `bold 12px ${FONT_UI}`;
      ctx.textAlign = 'right';
      ctx.fillText('✦ THE GULL REMEMBERS ✦', x + w - 20, 658);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = CC_INK;
    ctx.font = `19px ${FONT}`;
    const lines = wrapText(ctx, line.text, w - 126 - 20);
    // With choice buttons along the bar's foot, the text rides one line
    // higher and a touch tighter, so a two-line prompt clears the buttons.
    const choice = currentChoice(state);
    const baseY = choice ? 678 : 686;
    const stepY = choice ? 23 : 25;
    lines.forEach((ln, i) => ctx.fillText(ln, x + 126, baseY + i * stepY));
    if (choice) {
      // Branching choice: one painted button per option (hit boxes: scenes.choiceRects).
      const rects = choiceRects(line.choice.length);
      rects.forEach((r, i) => {
        const hovered = state.hover === `choice:${i}`;
        ctx.fillStyle = hovered ? CC_BRONZE : CC_INK;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 7);
        ctx.fill();
        ctx.strokeStyle = CC_BRONZE;
        ctx.lineWidth = hovered ? 2.4 : 1.4;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 7);
        ctx.stroke();
        ctx.fillStyle = '#F5EDD8';
        ctx.font = `bold 14px ${FONT_UI}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${i + 1}. ${line.choice[i].label}`, r.x + r.w / 2, r.y + 22);
        ctx.textAlign = 'left';
      });
      return;
    }
    ctx.fillStyle = CC_BRONZE;
    ctx.font = `11.5px ${FONT_UI}`;
    ctx.textAlign = 'right';
    ctx.fillText(state.dialogue.length > 1 ? 'click to continue ▸' : 'click to continue', x + w - 16, y + h - 10);
    ctx.textAlign = 'left';
  }

  function drawLogbook(state) {
    const x = 330;
    const y = 146;
    const w = 620;
    const h = 470;
    ctx.save();
    ctx.fillStyle = 'rgba(7,39,43,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    ctx.restore();
    parchmentPanel(ctx, x, y, w, h);
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('— SHIP’S LOG —', x + w / 2, y + 38);
    ctx.textAlign = 'left';
    // As the campaign logbook accumulates entries, the hand shrinks a step so every
    // entry still fits the page (Night 1 alone keeps the original 17px hand).
    const rawLines = logbookText(state);
    const dense = rawLines.length > 12;
    ctx.fillStyle = CC_INK;
    ctx.font = `${dense ? 14.5 : 17}px ${FONT}`;
    let cy = y + 68;
    for (const ln of rawLines) {
      if (ln === '') {
        cy += dense ? 8 : 12;
        continue;
      }
      for (const wrapped of wrapText(ctx, ln, w - 56)) {
        ctx.fillText(wrapped, x + 28, cy);
        cy += dense ? 18.5 : 23;
      }
    }
    if ((state.nightsDone ?? []).length > 0 || state.night > 1) {
      ctx.fillStyle = CC_AMBER;
      ctx.font = `bold 12.5px ${FONT_UI}`;
      ctx.textAlign = 'right';
      ctx.fillText(`GULL’S TRUST  ${state.trust ?? 30} / 100`, x + w - 28, y + 38);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = CC_BRONZE;
    ctx.font = `13px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('— click anywhere to close the logbook —', x + w / 2, y + h - 16);
    ctx.textAlign = 'left';
  }

  function drawBand(state) {
    const y = FIELD.stripY;
    // The band is an information surface too: a flat cream strip with
    // deep-teal text — MOVES on the left, the gull's TRUST and the night
    // count on the right, so a screenshot carries the numbers on its surface.
    ctx.fillStyle = '#F5EDD8';
    ctx.fillRect(0, y, FIELD.width, 48);
    ctx.fillStyle = CC_BRONZE;
    ctx.fillRect(0, y, FIELD.width, 3);
    ctx.fillStyle = 'rgba(140,106,47,0.35)';
    ctx.fillRect(0, y + 3, FIELD.width, 2);
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 12px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.fillText(`MOVES  ${state.moves}`, 24, y + 20);
    ctx.fillStyle = CC_BRONZE;
    ctx.font = `12px ${FONT_UI}`;
    ctx.fillText('Click a glowing object — or press 1–4', 24, y + 37);
    if (state.screen === 'play' && typeof state.trust === 'number') {
      // Right-aligned to end just left of the verb bar, which owns the corner.
      ctx.fillStyle = CC_INK;
      ctx.font = `bold 12px ${FONT_UI}`;
      ctx.textAlign = 'right';
      ctx.fillText(`GULL TRUST  ${state.trust} / 100`, FIELD.width - 404, y + 20);
      ctx.fillStyle = CC_BRONZE;
      ctx.font = `12px ${FONT_UI}`;
      ctx.fillText(`NIGHT ${state.night} OF 4`, FIELD.width - 404, y + 37);
      ctx.textAlign = 'left';
    }
  }

  function drawInventory(state) {
    const L = INVENTORY_LAYOUT;
    const h = inventoryPanelHeight(state.inventory.items.length);
    ctx.save();
    ctx.fillStyle = 'rgba(245,237,216,0.96)';
    panelPath(ctx, L.x, L.y, L.w, h, 8);
    ctx.fill();
    ctx.strokeStyle = CC_BRONZE;
    ctx.lineWidth = 1.5;
    panelPath(ctx, L.x, L.y, L.w, h, 8);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = CC_INK;
    ctx.font = `15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Inventory', L.x + L.w / 2, L.y + L.pad + 17);
    ctx.textAlign = 'left';
    state.inventory.items.forEach((id, i) => {
      const col = i % L.cols;
      const row = Math.floor(i / L.cols);
      const sx = L.x + L.pad + col * (L.slot + L.gap);
      const sy = L.y + L.pad + L.headerH + row * (L.slot + L.gap);
      const selected = state.inventory.selected === id;
      const hovered = state.hover === `item:${id}`;
      ctx.save();
      ctx.fillStyle = 'rgba(18,84,91,0.92)';
      ctx.beginPath();
      ctx.roundRect(sx, sy, L.slot, L.slot, 5);
      ctx.fill();
      if (selected) {
        ctx.fillStyle = 'rgba(255,250,234,0.35)';
        ctx.beginPath();
        ctx.roundRect(sx, sy, L.slot, L.slot, 5);
        ctx.fill();
      }
      ctx.strokeStyle = selected ? CC_BRONZE : hovered ? CC_AMBER : '#7FA8A0';
      ctx.lineWidth = selected ? 2 : hovered ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect(sx, sy, L.slot, L.slot, 5);
      ctx.stroke();
      ctx.restore();
      ctx.drawImage(icon(id), sx + 3, sy + 3, 34, 34);
    });
    // Name plaque under the panel for the selected (or hovered) item.
    const hoveredId = typeof state.hover === 'string' && state.hover.startsWith('item:') ? state.hover.slice(5) : null;
    const focusId = state.inventory.selected ?? (hoveredId && ITEM_DEFS[hoveredId] ? hoveredId : null);
    if (focusId && ITEM_DEFS[focusId]) {
      const label = `${ITEM_DEFS[focusId].name} — ${ITEM_DEFS[focusId].verb}`;
      ctx.font = `bold 12px ${FONT_UI}`;
      const pw = Math.min(L.w + 40, ctx.measureText(label).width + 22);
      const px = L.x + L.w - pw;
      const py = L.y + h + 6;
      plaque(ctx, px, py, pw, 24, 0.9);
      ctx.fillStyle = CC_INK;
      ctx.font = `bold 12px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText(label, px + pw / 2, py + 16);
      ctx.textAlign = 'left';
    }
  }

  function drawVerbIcon(id, cx, cy, colour) {
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    if (id === 'look') {
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 2, 6, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 3, cy + 3);
      ctx.lineTo(cx + 8, cy + 8);
      ctx.stroke();
    } else if (id === 'take') {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx, cy + 4);
      ctx.moveTo(cx - 4, cy);
      ctx.lineTo(cx, cy + 5);
      ctx.lineTo(cx + 4, cy);
      ctx.moveTo(cx - 8, cy + 8);
      ctx.lineTo(cx + 8, cy + 8);
      ctx.stroke();
    } else if (id === 'use') {
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * TAU;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 6.5, cy + Math.sin(a) * 6.5);
        ctx.lineTo(cx + Math.cos(a) * 9.5, cy + Math.sin(a) * 9.5);
        ctx.stroke();
      }
    } else if (id === 'talk') {
      ctx.beginPath();
      ctx.roundRect(cx - 9, cy - 7, 18, 13, 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy + 6);
      ctx.lineTo(cx - 3, cy + 10);
      ctx.lineTo(cx + 3, cy + 6);
      ctx.stroke();
    } else {
      for (const dy of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy + dy);
        ctx.lineTo(cx + 8, cy + dy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawVerbBar(state) {
    for (const b of VERB_LAYOUT.buttons) {
      const active = b.id !== 'menu' && state.verb === b.id;
      const hovered = state.hover === `verb:${b.id}`;
      plaque(ctx, b.x, b.y, b.w, b.h, 0.94);
      if (active) {
        ctx.save();
        ctx.fillStyle = 'rgba(176,124,30,0.20)';
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 8);
        ctx.fill();
        ctx.strokeStyle = CC_BRONZE;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 8);
        ctx.stroke();
        ctx.restore();
      } else if (hovered) {
        ctx.save();
        ctx.strokeStyle = CC_BRONZE;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 8);
        ctx.stroke();
        ctx.restore();
      }
      drawVerbIcon(b.id, b.x + b.w / 2, b.y + 14, active ? CC_INK : CC_BRONZE);
      ctx.fillStyle = active ? CC_INK : CC_BRONZE;
      ctx.font = `bold 10px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + 34);
      ctx.textAlign = 'left';
    }
  }

  function drawMenuGlyph(id, cx, cy, colour) {
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.fillStyle = colour;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (id === 'new') {
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 9);
      ctx.lineTo(cx - 6, cy + 9);
      ctx.lineTo(cx + 9, cy);
      ctx.closePath();
      ctx.fill();
    } else if (id === 'continue') {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx - 3 + s * 2, cy - 8);
        ctx.lineTo(cx + 5 + s * 2, cy);
        ctx.lineTo(cx - 3 + s * 2, cy + 8);
        ctx.stroke();
      }
    } else if (id === 'settings') {
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * TAU;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7);
        ctx.lineTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
        ctx.stroke();
      }
    } else {
      // Quit: an arrow leaving through a door line.
      ctx.beginPath();
      ctx.moveTo(cx + 7, cy - 10);
      ctx.lineTo(cx + 7, cy + 10);
      ctx.moveTo(cx - 9, cy);
      ctx.lineTo(cx + 3, cy);
      ctx.moveTo(cx - 1, cy - 5);
      ctx.lineTo(cx + 4, cy);
      ctx.lineTo(cx - 1, cy + 5);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTitle(state, t) {
    void t;
    // The title treatment sits on its own cream banner — the game's
    // letterpress signature: the illustrated world behind, the words on
    // cream paper in ink-brown with a bronze tagline.
    parchmentPanel(ctx, 46, 56, 528, 170);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 54px ${FONT}`;
    ctx.shadowColor = 'rgba(140,106,47,0.35)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    ctx.fillText('The Last', 70, 118);
    ctx.fillText('Lightkeeper', 70, 176);
    ctx.restore();
    ctx.fillStyle = CC_BRONZE;
    ctx.font = `italic 19px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('One lighthouse. Four nights. Three possible endings.', 70, 212);

    const hasProgress = (state.nightsDone ?? []).length > 0;
    // The menu sits on its own cream card — the letterpress signature: the
    // world's teal behind, the information on cream.
    parchmentPanel(ctx, 54, 470, 332, 206);
    for (const item of TITLE_MENU_LAYOUT.items) {
      const hovered = state.hover === `menu:${item.id}`;
      const dimmed = item.id === 'continue' && !hasProgress;
      ctx.save();
      if (dimmed) ctx.globalAlpha = 0.45;
      if (hovered && !dimmed) {
        ctx.fillStyle = 'rgba(245,237,216,0.42)';
        ctx.beginPath();
        ctx.roundRect(item.x - 8, item.y, item.w, item.h, 7);
        ctx.fill();
        ctx.strokeStyle = 'rgba(140,106,47,0.6)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(item.x - 8, item.y, item.w, item.h, 7);
        ctx.stroke();
      }
      drawMenuGlyph(item.id, item.x + 16, item.y + item.h / 2, CC_INK);
      ctx.fillStyle = CC_INK;
      ctx.font = `20px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(item.label, item.x + 38, item.y + 26);
      ctx.restore();
    }
    ctx.fillStyle = CC_BRONZE;
    ctx.font = `italic 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('Click a glowing object to walk to it and use it — the lamp must burn before the mail ship comes.', 70, 452);
    if (hasProgress) {
      const unlocked = Math.min(4, Math.max(...state.nightsDone) + 1);
      const label = `NIGHT SELECT — press 1–${unlocked} to start a night · G — THE GULL REMEMBERS (${(state.memoryLines ?? []).length} lines)`;
      ctx.font = `13px ${FONT_UI}`;
      const lw = ctx.measureText(label).width + 28;
      // Centred in the open water right of the menu card, so the strip never
      // crowds the card's lower corner.
      plaque(ctx, 833 - lw / 2, 712, lw, 26, 0.88);
      ctx.fillStyle = CC_BRONZE;
      ctx.font = `13px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText(label, 833, 730);
      ctx.textAlign = 'left';
    }
    // The game's size, stated on the hero frame: a cream plaque on the cliff
    // face, its counts taken from the real content constants.
    const volume = `4 NIGHTS · ${Object.keys(ITEM_DEFS).length} ITEMS · ${MEMORY_LINE_TOTAL} REMEMBRANCES · 3 ENDINGS`;
    ctx.font = `bold 13px ${FONT_UI}`;
    const vw = ctx.measureText(volume).width + 30;
    plaque(ctx, 1210 - vw, 648, vw, 28, 0.95);
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(volume, 1210 - vw / 2, 667);
    ctx.textAlign = 'left';
  }

  function woodButton(r, label, hovered) {
    // Letterpress button: dim-cream fill, bronze border, ink-brown text.
    ctx.fillStyle = hovered ? '#F5EDD8' : '#DFCDA0';
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    ctx.strokeStyle = CC_BRONZE;
    ctx.lineWidth = hovered ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 7);
    ctx.stroke();
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 14px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 5);
    ctx.textAlign = 'left';
  }

  function drawSettings(state) {
    const P = SETTINGS_LAYOUT.panel;
    ctx.fillStyle = 'rgba(7,39,43,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    parchmentPanel(ctx, P.x, P.y, P.w, P.h);
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('— SETTINGS —', P.x + P.w / 2, P.y + 38);
    ctx.fillStyle = CC_INK;
    ctx.font = `17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('Sound', P.x + 30, SETTINGS_LAYOUT.soundBtn.y + 23);
    woodButton(SETTINGS_LAYOUT.soundBtn, state.soundOff ? 'OFF' : 'ON', state.hover === 'settings:sound');
    ctx.fillStyle = CC_BRONZE;
    ctx.font = `bold 14px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('HOW TO PLAY', P.x + P.w / 2, P.y + 108);
    ctx.fillStyle = CC_INK;
    ctx.font = `13.5px ${FONT}`;
    const lines = [
      'Click a glowing object to walk to it and use it.',
      'Feed the gull sardines — she remembers kindness.',
      'Find the brass key, open the hatch, light the lamp.',
      'Mouse and keyboard: press 1–4 to use a hotspot.',
      'Verbs: Look examines · Take picks up · Use works · Talk speaks · Menu pauses.',
    ];
    lines.forEach((ln, i) => ctx.fillText(ln, P.x + P.w / 2, P.y + 132 + i * 18));
    woodButton(SETTINGS_LAYOUT.closeBtn, 'Close', state.hover === 'settings:close');
    ctx.textAlign = 'left';
  }

  function drawQuitOverlay(state) {
    void state;
    const x = 440;
    const y = 344;
    const w = 400;
    const h = 112;
    ctx.fillStyle = 'rgba(7,39,43,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    parchmentPanel(ctx, x, y, w, h);
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 21px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('The keeper rests.', x + w / 2, y + 46);
    ctx.font = `italic 14px ${FONT}`;
    ctx.fillText('The light will wait for you — click anywhere to return.', x + w / 2, y + 76);
    ctx.textAlign = 'left';
  }

  function drawMenuOverlay(state) {
    const P = MENU_LAYOUT.panel;
    ctx.fillStyle = 'rgba(7,39,43,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    parchmentPanel(ctx, P.x, P.y, P.w, P.h);
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 19px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('— THE KEEPER’S MENU —', P.x + P.w / 2, P.y + 40);
    ctx.textAlign = 'left';
    for (const b of MENU_LAYOUT.buttons) woodButton(b, b.label, state.hover === `pause:${b.id}`);
  }

  function drawNightcard(state, t) {
    ctx.fillStyle = 'rgba(7,39,43,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 17px ${FONT_UI}`;
    ctx.fillText(`NIGHT ${state.nextNight}`, 640, 328);
    ctx.fillStyle = '#FFFAEA';
    ctx.font = `bold 52px ${FONT}`;
    ctx.shadowColor = 'rgba(7,39,43,0.7)';
    ctx.shadowBlur = 12;
    ctx.fillText(NIGHT_TITLES[state.nextNight] ?? 'Another Night', 640, 388);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 19px ${FONT}`;
    ctx.fillText(state.nextNight === 2 ? 'A storm is coming, and the glass is not ready for it.' : state.nextNight === 3 ? 'Dawn after the storm — and something on the rocks below.' : state.nextNight === 4 ? 'The last mail ship of the season — and a choice twenty years in the making.' : 'The light must burn again.', 640, 424);
    const pulse = 0.75 + 0.25 * Math.sin(t * 3);
    ctx.save();
    ctx.globalAlpha = pulse;
    plaque(ctx, 520, 462, 240, 44, 0.95);
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 20px ${FONT_UI}`;
    ctx.fillText('BEGIN THE NIGHT', 640, 491);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function drawGallery(state) {
    ctx.fillStyle = 'rgba(7,39,43,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    parchmentPanel(ctx, 90, 70, 1100, 660);
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('— THE GULL REMEMBERS —', 640, 106);
    ctx.fillStyle = CC_AMBER;
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.fillText(`GULL’S TRUST  ${state.trust ?? 30} / 100`, 640, 128);
    ctx.textAlign = 'left';
    // Every unlocked memory line, grouped by the night that earned it (the group
    // index lives in dialogue.js), flowed down two columns so a full campaign's
    // worth of remembrances still fits the page.
    const unlocked = state.memoryLines ?? [];
    const rows = [];
    for (const group of MEMORY_LINE_GROUPS) {
      const mine = group.texts.filter((text) => unlocked.includes(text));
      if (mine.length === 0) continue;
      rows.push({ heading: group.label });
      for (const text of mine) rows.push({ text });
    }
    const stray = unlocked.filter((text) => !MEMORY_LINE_GROUPS.some((g) => g.texts.includes(text)));
    if (stray.length > 0) {
      rows.push({ heading: 'EVERY NIGHT' });
      for (const text of stray) rows.push({ text });
    }
    if (rows.length === 0) {
      ctx.fillStyle = CC_INK;
      ctx.font = `16px ${FONT}`;
      ctx.fillText('Nothing yet. Feed her, help her, be remembered.', 122, 164);
    } else {
      // Three columns, so even a complete collection (every remembrance there
      // is, gathered across replays) fits the page. Measure at the comfortable
      // hand first and shrink a step only if the whole collection needs it.
      const colX = [118, 478, 838];
      const colW = 330;
      const top = 156;
      const bottom = 686;
      const heightAt = (size) => {
        ctx.font = `${size}px ${FONT}`;
        const lh = size * 1.22;
        let total = 0;
        for (const row of rows) total += row.heading ? lh * 1.5 : wrapText(ctx, `✦ ${row.text}`, colW).length * lh + 3;
        return total;
      };
      const capacity = colX.length * (bottom - top);
      const size = heightAt(12.5) <= capacity ? 12.5 : 11.5;
      const lh = size * 1.22;
      ctx.font = `${size}px ${FONT}`;
      let col = 0;
      let cy = top;
      for (const row of rows) {
        if (row.heading) {
          if (cy > top && cy + lh * 1.5 > bottom && col < colX.length - 1) { col += 1; cy = top; }
          cy += 5;
          ctx.fillStyle = CC_BRONZE;
          ctx.font = `bold ${size - 0.5}px ${FONT_UI}`;
          ctx.fillText(row.heading, colX[col], cy);
          cy += lh * 1.5 - 5;
          ctx.fillStyle = CC_INK;
          ctx.font = `${size}px ${FONT}`;
          continue;
        }
        const wrapped = wrapText(ctx, `✦ ${row.text}`, colW);
        if (cy + wrapped.length * lh > bottom && col < colX.length - 1) { col += 1; cy = top; }
        for (const ln of wrapped) {
          ctx.fillText(ln, colX[col], cy);
          cy += lh;
        }
        cy += 3;
      }
    }
    ctx.fillStyle = CC_BRONZE;
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${unlocked.length} OF ${MEMORY_LINE_TOTAL} REMEMBRANCES`, 640, 694);
    ctx.font = `12px ${FONT_UI}`;
    ctx.fillText('— click anywhere to return —', 640, 711);
    ctx.textAlign = 'left';
  }

  function drawFinale(state, t) {
    // The campaign's end screen (Night 4): a parchment card over the painted
    // ending scene — the ending's name, its narration, the campaign's totals,
    // and the logbook's last page, with Play Again / Main Menu below.
    const cx = 1040;
    parchmentPanel(ctx, 830, 90, 420, 470);
    ctx.textAlign = 'center';
    ctx.fillStyle = CC_BRONZE;
    ctx.font = `bold 13px ${FONT_UI}`;
    ctx.fillText('E n d i n g   A c h i e v e d', cx, 126);
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 31px ${FONT}`;
    ctx.fillText(titleCase(state.ending.name), cx, 164);
    divider(cx, 182);
    ctx.font = `italic 16.5px ${FONT}`;
    const narration = (N4_ENDING_NARRATION[state.ending.id] ?? []).flatMap((ln) => wrapText(ctx, ln, 356));
    narration.slice(0, 3).forEach((ln, i) => ctx.fillText(ln, cx, 210 + i * 24));
    divider(cx, 300);
    ctx.font = `17px ${FONT}`;
    ctx.fillText(`Total Steps : ${state.campaignMoves ?? state.moves}`, cx, 326);
    ctx.fillText(`Gull Trust : ${state.trust ?? 30}`, cx, 352);
    divider(cx, 366);
    ctx.fillStyle = CC_BRONZE;
    ctx.font = `bold 11.5px ${FONT_UI}`;
    ctx.fillText('— THE LOGBOOK’S LAST PAGE —', cx, 378);
    const entry = (state.logEntries ?? []).slice(-1)[0] ?? '';
    ctx.fillStyle = CC_INK;
    ctx.font = `italic 13.5px ${FONT}`;
    wrapText(ctx, entry, 356).slice(0, 3).forEach((ln, i) => ctx.fillText(ln, cx, 400 + i * 18));
    ctx.textAlign = 'left';
    // Buttons: dark plaques with brass borders; Play Again's border pulses.
    for (const [key, r, label] of [['again', FINALE_BUTTONS.again, 'Play Again'], ['menu', FINALE_BUTTONS.menu, 'Main Menu']]) {
      const hovered = state.hover === `finale:${key}`;
      plaque(ctx, r.x, r.y, r.w, r.h, 0.95);
      if (key === 'again') {
        ctx.save();
        ctx.globalAlpha = 0.45 + 0.35 * Math.sin(t * 3);
        ctx.strokeStyle = CC_AMBER;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 8);
        ctx.stroke();
        ctx.restore();
        // Circular-arrow glyph.
        ctx.save();
        ctx.strokeStyle = CC_INK;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        const gx = r.x + 30;
        const gy = r.y + r.h / 2;
        ctx.beginPath();
        ctx.arc(gx, gy, 7, 0.6, 5.4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(gx + 8, gy - 5);
        ctx.lineTo(gx + 9, gy + 1);
        ctx.lineTo(gx + 3, gy - 1);
        ctx.stroke();
        ctx.restore();
      }
      if (hovered) {
        ctx.save();
        ctx.strokeStyle = CC_BRONZE;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.roundRect(r.x, r.y, r.w, r.h, 8);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = hovered ? CC_AMBER : CC_INK;
      ctx.font = `bold 16px ${FONT_UI}`;
      ctx.textAlign = 'center';
      ctx.fillText(label, r.x + r.w / 2 + (key === 'again' ? 8 : 0), r.y + 26);
      ctx.textAlign = 'left';
    }
  }

  function drawEnding(state, t) {
    if (state.ending) {
      drawFinale(state, t);
      return;
    }
    ctx.fillStyle = 'rgba(7,39,43,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFAEA';
    ctx.font = `bold 54px ${FONT}`;
    ctx.shadowColor = 'rgba(255,250,234,0.8)';
    ctx.shadowBlur = 18;
    ctx.fillText('THE LIGHT IS LIT', 640, 310);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 22px ${FONT}`;
    ctx.fillText('Out on the black water, the mail ship turns toward the beam —', 640, 350);
    ctx.fillText('safe passage, safe harbour, and a warm bed for the night.', 640, 378);
    ctx.font = `19px ${FONT}`;
    ctx.fillStyle = '#FFFAEA';
    ctx.fillText('The gull remembers. And so, tonight, does the whole coast.', 640, 414);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT_UI}`;
    const best = state.bestMoves > 0 ? ` · fewest moves ${state.bestMoves}` : '';
    ctx.fillText(`Finished in ${state.moves} moves${best} — thank you for keeping the light.`, 640, 456);
    if ((state.nightsDone ?? []).length > 0) {
      // Campaign record (only after a campaign night — the staged Night 1 end frame,
      // whose state has no finished nights, is unchanged).
      ctx.fillStyle = '#DFCDA0';
      ctx.font = `14px ${FONT_UI}`;
      const done = state.nightsDone.slice().sort((a, b) => a - b).join(' · ');
      ctx.fillText(`Campaign — nights kept: ${done} · total moves ${state.campaignMoves ?? state.moves} · gull’s trust ${state.trust ?? 30}/100`, 640, 476);
    }
    const pulse = 0.75 + 0.25 * Math.sin(t * 3);
    ctx.save();
    ctx.globalAlpha = pulse;
    plaque(ctx, 520, 482, 240, 44, 0.95);
    ctx.fillStyle = CC_INK;
    ctx.font = `bold 20px ${FONT_UI}`;
    ctx.fillText('PLAY AGAIN', 640, 511);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  /** Paint one frame. `sprites` holds the pre-rendered painted art; `t` is seconds. */
  function draw(state, sprites, t) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    // Reset the parchment grain each frame: every panel's texture is a pure
    // function of the frame, so repeated draws of one state are identical.
    parchSeed = 424243;
    const beat = currentBeat(state, t);
    if (state.screen === 'title') {
      drawPlate(sprites.titleScene || sprites.background, t, 640, true);
      drawCloudDrift(t);
      drawSeaSparkle(t, 0, 760, 520, 782, 34);
      drawBirds(t);
      // Foreground grass on the cliff edge, swaying — the near parallax layer.
      ctx.save();
      ctx.strokeStyle = 'rgba(7,39,43,0.5)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 16; i += 1) {
        const bx = 12 + i * 82 + Math.sin(t * 0.23) * 4;
        ctx.beginPath();
        ctx.moveTo(bx, 800);
        ctx.quadraticCurveTo(bx + Math.sin(t * 1.6 + i) * 3, 778, bx + 2 + Math.sin(t * 1.6 + i) * 5, 766 + det01(i + 71) * 20);
        ctx.stroke();
      }
      ctx.restore();
      drawTitle(state, t);
      if (state.settingsOpen) drawSettings(state);
      if (state.quitOpen) drawQuitOverlay(state);
      return;
    }
    if (state.screen === 'end' && state.ending) {
      ctx.save();
      if (beat) applyBeatCam(beat);
      drawPlate(sprites.endingScene || sprites.background, t, 430, true);
      // The ending plate's beam, live: a wedge from the lamp room that breathes
      // and sways over the moonlit water, catching sparkle as it passes.
      ctx.save();
      ctx.translate(1085, 130);
      ctx.rotate(Math.sin(t * 0.35) * 0.05);
      ctx.fillStyle = 'rgba(245,237,216,0.16)';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(-960, -117);
      ctx.lineTo(-960, 183);
      ctx.lineTo(0, 17);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,250,234,0.18)';
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(-960, -50);
      ctx.lineTo(-960, 117);
      ctx.lineTo(0, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawSeaSparkle(t, 0, 760, 520, 782, 30, true);
      drawCloudDrift(t, true);
      ctx.restore();
      // No letterbox on the finale: the screen is full-height (800) and its
      // buttons sit where the scene-height bars would fall. The push-in and
      // the live beam carry the beat on their own.
      drawFinale(state, t);
      return;
    }
    const inLamp = !state.location || state.location === 'lamp';
    ctx.save();
    if (beat) applyBeatCam(beat);
    if (inLamp) {
      drawPlate(sprites.background, t, state.keeperX);
    } else {
      // Another location: its own painted background, the keeper, and (on the
      // gallery) the gull perched on the rail by her nest.
      const bg = state.location === 'gallery'
        ? (state.flags?.storm && sprites.backgroundGalleryStorm ? sprites.backgroundGalleryStorm : sprites.backgroundGallery)
        : state.location === 'stair' ? sprites.backgroundStair : sprites.backgroundCottage;
      drawPlate(bg || sprites.background, t, state.keeperX);
      // Night 3 location props: the wreck on the rocks below the gallery rail
      // (the sailor waving from it until he is rescued, gone from it after),
      // the rescued sailor resting on the deck, and the cottage rope coil.
      if (state.night === 3 && state.location === 'gallery') {
        groundShadow(ctx, 770, 738, 150, 16, 0.35);
        ctx.drawImage(prop('wreck'), 630, 543, 487, 209);
        if (!state.flags?.sailorRescued) {
          drawSailorAlive(prop('sailor'), 738, 466, 94, 132, t, false);
        } else if (!(state.flags?.sailorTreated && state.flags?.letterChoice)) {
          // On the deck until the letter's business is settled; then he goes
          // below to the cottage (drawn there instead — see the cottage block).
          groundShadow(ctx, 361, 748, 90, 14, 0.4);
          drawSailorAlive(prop('sailor'), 286, 386, 261, 366, t, true);
        }
      }
      // Captain Hale ashore at the gallery: Night 2 ahead of the storm, Night 4
      // before the last sailing — standing clear of the rail's work, watching
      // the weather the way captains do.
      if ((state.night === 2 || state.night === 4) && state.location === 'gallery') {
        groundShadow(ctx, 559, 748, 90, 14, 0.4);
        drawSailorAlive(prop('captain'), 430, 392, 258, 360, t, false);
      }
      if (state.night === 3 && state.location === 'cottage' && !state.flags?.ropeTaken) {
        groundShadow(ctx, 1150, 741, 90, 10, 0.3);
        ctx.drawImage(prop('ropecoil'), 1090, 628, 185, 118);
      }
      // The sailor by the cottage stove: Night 3's evening guest (once he has
      // come below), and Night 4's dawn guest until the morning boat takes him.
      if (state.location === 'cottage'
        && ((state.night === 3 && state.flags?.sailorTreated && state.flags?.letterChoice)
          || (state.night === 4 && state.flags?.sailorStayed && !state.flags?.sailorDeparted))) {
        groundShadow(ctx, 456, 744, 90, 12, 0.4);
        drawSailorAlive(prop('sailor'), 388, 404, 240, 336, t, false);
      }
      drawKeeperAlive(state, sprites, t);
      if (state.location === 'gallery' && !state.gullFlight && !(state.night === 4 && state.flags?.gullWaryN4)) {
        groundShadow(ctx, 920, 508, 90, 12, 0.3);
        drawGullPerchedAlive(sprites.gullPerched, 830, 300, 261, 202, t, 1);
      }
      // Location air: steam and dust in the cottage, spray and glitter on the
      // gallery, dust hanging in the stair's light shaft.
      if (state.location === 'cottage') {
        drawSteamWisps(t, 302, 345);
        drawDust(t, 790, 374, 110, 12);
      } else if (state.location === 'gallery') {
        drawSpray(t);
        drawSeaSparkle(t, 120, 1120, 553, 682, 22);
        drawCloudDrift(t);
      } else if (state.location === 'stair') {
        drawDust(t, 620, 296, 200, 14);
      }
      const vig = ctx.createRadialGradient(640, 348, 348, 640, 348, 1253);
      vig.addColorStop(0, 'rgba(245,237,216,0.05)');
      vig.addColorStop(1, 'rgba(7,39,43,0.22)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    }

    if (inLamp) {
    // The great lamp, centre frame, with its beam when it burns.
    drawLamp(ctx, t, state.lampLit);
    drawLampFlare(t);
    if (state.lampLit) {
      // The beam made visible: fog banks drifting through it and the sea
      // glittering where the sweep passes over the windows.
      ctx.save();
      for (let i = 0; i < 3; i += 1) {
        const fx = 790 + i * 150 + Math.sin(t * 0.4 + i * 2.2) * 22;
        const fy = 322 + i * 45 + Math.cos(t * 0.3 + i) * 14;
        const fg = ctx.createRadialGradient(fx, fy, 2, fx, fy, 74);
        fg.addColorStop(0, 'rgba(245,237,216,0.10)');
        fg.addColorStop(1, 'rgba(245,237,216,0)');
        ctx.fillStyle = fg;
        ctx.fillRect(fx - 74, fy - 74, 148, 148);
      }
      ctx.restore();
      drawSeaSparkle(t, 700, 1250, 209, 522, 24);
    }

    // The iron hatch in the floor, closed or swung open.
    ctx.drawImage(state.hatchOpen ? sprites.hatchOpen : sprites.hatchClosed, 1004, 630, 404, 122);
    // The oil can, waiting in the open hatch.
    if (state.hatchOpen && state.inventory.items.indexOf('oil') === -1) {
      ctx.drawImage(sprites.oilCan, 962, 641, 78, 103);
    }
    // The brass key the gull dropped on the rail. (On Night 4 the gull's flight
    // carries the trimmer instead — a story flag, never this sprite.)
    if (state.keyOnRail && state.night !== 4) {
      ctx.drawImage(sprites.key, 900, 553, 132, 77);
    }
    // The ship's logbook on the desk.
    ctx.drawImage(sprites.logbook, 48, 477, 160, 110);

    // The keeper, walking or breathing, his lantern light travelling with him.
    const bob = drawKeeperAlive(state, sprites, t);

    // The gull: flying on its errand, loyal on the keeper's shoulder, or perched watching.
    const flight = state.gullFlight ? gullFlightPos(state) : null;
    if (flight) {
      drawGullFlyingAlive(sprites.gullFlying, flight.x, flight.y, 331, 209, t, flight.phase);
      if (flight.key) ctx.drawImage(sprites.key, flight.x + 14, flight.y - 80, 80, 47);
    } else if (state.gullShoulder) {
      drawGullPerchedAlive(sprites.gullPerched, state.keeperX + 14, KEEPER.feetY - 449 - bob - 45, 143, 110, t, 2);
    } else if (!(state.night === 4 && state.flags?.gullWaryN4)) {
      // On Night 4, after Night 3's fish was kept, the rail stays empty: no gull.
      groundShadow(ctx, 936, 647, 90, 12, 0.3);
      drawGullPerchedAlive(sprites.gullPerched, 862, 456, 261, 202, t, 0);
    }

    }
    // (End of the lamp-room-only props.)

    // Storm weather over the lamp room and gallery on Night 2: fixed rain streaks,
    // and a lightning flash on a slow deterministic cycle (never in staged frames,
    // which freeze t at 1.0).
    if (state.flags?.storm && state.screen === 'play' && (inLamp || state.location === 'gallery')) {
      drawRainAlive(t);
      const li = lightningAlpha(t);
      if (li > 0) {
        // The flash lands through the glass first: the upper room (the panes)
        // flares brightest, the whole scene lifts a step behind it.
        ctx.fillStyle = `rgba(255,250,234,${li})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
        const pane = ctx.createLinearGradient(0, 0, 0, 522);
        pane.addColorStop(0, `rgba(255,250,234,${li * 0.9})`);
        pane.addColorStop(1, 'rgba(255,250,234,0)');
        ctx.fillStyle = pane;
        ctx.fillRect(0, 0, FIELD.width, 522);
      }
    }

    // Scene cohesion: the whole room sits in the lamp's warm air — a soft glow pooled
    // around the great lamp (stronger when it burns, ember-faint from the keeper's
    // lantern when it does not) and a gentle darkening at the frame's edges.
    if (inLamp) ctx.save();
    const air = ctx.createRadialGradient(640, 296, 52, 640, 296, 975);
    air.addColorStop(0, state.lampLit ? 'rgba(245,237,216,0.20)' : 'rgba(245,237,216,0.08)');
    air.addColorStop(0.6, 'rgba(245,237,216,0.03)');
    air.addColorStop(1, 'rgba(7,39,43,0.20)');
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    ctx.restore();
    // The dusk itself breathing, and dust hanging in the lamp room's warm air.
    ctx.fillStyle = `rgba(245,237,216,${0.020 + 0.012 * Math.sin(t * 0.45)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    if (inLamp) drawDust(t, 640, 331, 435, 18);

    // The near layer of the parallax, then the camera settles back to neutral
    // and the letterbox (if a beat is running) closes over the scene only.
    drawForeground(state, t);
    ctx.restore();
    if (beat) drawLetterbox(beat.env);

    // Golden glints on every hotspot that can be used right now.
    if (state.screen === 'play' && !state.logOpen && state.dialogue.length === 0 && !state.gullFlight) {
      for (const hot of hotspotsFor(state)) {
        // The sailor's glint follows him: the shared table holds his gallery
        // place; by the cottage stove he stands further right and lower.
        const gl = hot.id === 'sailor' && state.location === 'cottage' ? { x: 456, y: 421 } : glintFor(hot.id);
        const pulse = 0.55 + 0.45 * Math.sin(t * 2.4 + hot.x);
        drawGlint(ctx, gl.x, gl.y, state.hover === hot.id ? 13 : 9, pulse);
      }
    }

    // Hover: a ring and the action's name, so the cursor says what answers back.
    if (state.hover && !state.hover.startsWith('item:') && state.screen === 'play') {
      const hot = hotspotsFor(state).find((h) => h.id === state.hover);
      if (hot) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,250,234,0.95)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.roundRect(hot.x - 4, hot.y - 4, hot.w + 8, hot.h + 8, 10);
        ctx.stroke();
        ctx.restore();
        const label = hot.label;
        ctx.font = `bold 15px ${FONT_UI}`;
        const lw = ctx.measureText(label).width + 24;
        const lx = Math.max(8, Math.min(FIELD.width - lw - 8, hot.x + hot.w / 2 - lw / 2));
        let ly = Math.max(8, hot.y - 32);
        // Keep the label clear of the ribbon/objective banners (top-left):
        // below the hotspot instead of underneath the plaques.
        if (lx < 400 && ly < 84) ly = Math.min(FIELD.sceneHeight - 34, hot.y + hot.h + 8);
        plaque(ctx, lx, ly, lw, 26, 0.9);
        ctx.fillStyle = CC_INK;
        ctx.font = `bold 15px ${FONT_UI}`;
        ctx.textAlign = 'center';
        ctx.fillText(label, lx + lw / 2, ly + 18);
        ctx.textAlign = 'left';
      }
    }

    // The wood band underlay (the desk's timber) under every scene screen.
    drawBand(state);

    if (state.screen === 'play') {
      // Night ribbon: a parchment strip naming the night, top left.
      const ribbon = `Malam ${state.night} — ${NIGHT_TITLES[state.night] ?? ''}`;
      ctx.font = `bold 15px ${FONT}`;
      const rw = ctx.measureText(ribbon).width + 40;
      ribbonPanel(ctx, 12, 10, rw + 14, 30);
      ctx.fillStyle = CC_INK;
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(ribbon, 36, 31);
      // The keeper's errand, below the ribbon.
      ctx.font = `bold 13px ${FONT_UI}`;
      const obj = objectiveText(state);
      const ow = ctx.measureText(obj).width + 28;
      plaque(ctx, 12, 50, ow, 26, 0.95);
      ctx.fillStyle = CC_INK;
      ctx.font = `bold 13px ${FONT_UI}`;
      ctx.fillText(obj, 26, 68);
    }

    if (state.dialogue.length > 0) drawDialogue(state);
    if (state.logOpen) drawLogbook(state);
    if (state.screen === 'play') {
      drawInventory(state);
      drawVerbBar(state);
      if (state.menuOpen) drawMenuOverlay(state);
    }
    if (state.screen === 'end') drawEnding(state, t);
    if (state.screen === 'nightcard') drawNightcard(state, t);
    if (state.screen === 'gallery') drawGallery(state);
  }

  return { draw };
}
