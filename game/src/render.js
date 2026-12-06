// The renderer: one draw of the whole frame, every frame, from the painted sprites art.js
// pre-rendered. Order is depth: room, lamp and beam, hatch, logbook, key and oil, keeper,
// gull, glints, then the interface — objective, dialogue, logbook overlay, inventory strip,
// title and ending screens. Nothing here holds game rules; it only shows the state.

import { FIELD, FONT, FONT_UI, KEEPER, PALETTE } from './config.js';
import { drawGlint, drawLamp, groundShadow, paintIcon } from './art.js';
import { glintFor, gullFlightPos, hotspotsFor, objectiveText } from './scenes.js';
import { ITEM_DEFS } from './inventory.js';
import { logbookText } from './dialogue.js';

const TAU = Math.PI * 2;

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

function plaque(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#1a3038');
  g.addColorStop(0.5, '#12242c');
  g.addColorStop(1, '#0b181e');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  // A warm sheen along the top edge, as if the lamp light catches the plaque.
  ctx.globalAlpha = alpha * 0.5;
  ctx.fillStyle = '#ffcf7a';
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 2, w - 6, 3, 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(217,164,65,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.stroke();
  ctx.restore();
}

/* Deterministic parchment grain so the panels never shimmer between frames. */
let parchSeed = 424243;
function prand() {
  parchSeed = (parchSeed * 1103515245 + 12345) & 0x7fffffff;
  return parchSeed / 0x7fffffff;
}

function parchmentPanel(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#f7e9c2');
  g.addColorStop(1, '#d9bd85');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.clip();
  // Fibres and age spots in the paper, a darker toasted edge, and a lamp-lit top.
  ctx.lineCap = 'round';
  for (let i = 0; i < Math.round((w * h) / 2600); i += 1) {
    const fx = x + prand() * w;
    const fy = y + prand() * h;
    ctx.strokeStyle = prand() > 0.5 ? 'rgba(150,110,50,1)' : 'rgba(255,252,240,1)';
    ctx.globalAlpha = 0.05 + prand() * 0.06;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + 4 + prand() * 9, fy + (prand() - 0.5) * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const [sx, sy, sr] of [[0.12, 0.8, 26], [0.86, 0.2, 20], [0.7, 0.9, 30]]) {
    const stain = ctx.createRadialGradient(x + w * sx, y + h * sy, 1, x + w * sx, y + h * sy, sr);
    stain.addColorStop(0, 'rgba(160,110,45,0.13)');
    stain.addColorStop(1, 'rgba(160,110,45,0)');
    ctx.fillStyle = stain;
    ctx.fillRect(x, y, w, h);
  }
  const edge = ctx.createLinearGradient(0, y, 0, y + h);
  edge.addColorStop(0, 'rgba(255,255,248,0.35)');
  edge.addColorStop(0.12, 'rgba(255,255,248,0)');
  edge.addColorStop(0.88, 'rgba(120,80,30,0)');
  edge.addColorStop(1, 'rgba(120,80,30,0.28)');
  ctx.fillStyle = edge;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = '#8a6420';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(138,100,32,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 6, y + 6, w - 12, h - 12, 7);
  ctx.stroke();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const icons = {};

  function icon(id) {
    if (!icons[id]) icons[id] = paintIcon(id);
    return icons[id];
  }

  function drawDialogue(state) {
    const line = state.dialogue[0];
    if (!line) return;
    const x = 380;
    const y = 296;
    const w = 520;
    const h = 132;
    parchmentPanel(ctx, x, y, w, h);
    ctx.fillStyle = '#8a6420';
    ctx.font = `bold 15px ${FONT_UI}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(line.speaker, x + 22, y + 28);
    if (line.memory) {
      ctx.fillStyle = '#0f5a52';
      ctx.font = `bold 12px ${FONT_UI}`;
      ctx.textAlign = 'right';
      ctx.fillText('✦ THE GULL REMEMBERS ✦', x + w - 22, y + 28);
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = '#2e2118';
    ctx.font = `20px ${FONT}`;
    const lines = wrapText(ctx, line.text, w - 44);
    lines.forEach((ln, i) => ctx.fillText(ln, x + 22, y + 58 + i * 26));
    ctx.fillStyle = '#8a6420';
    ctx.font = `12px ${FONT_UI}`;
    ctx.textAlign = 'right';
    ctx.fillText(state.dialogue.length > 1 ? 'click to continue ▸' : 'click to continue', x + w - 18, y + h - 12);
    ctx.textAlign = 'left';
  }

  function drawLogbook(state) {
    const x = 330;
    const y = 44;
    const w = 620;
    const h = 356;
    ctx.save();
    ctx.fillStyle = 'rgba(6,18,22,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    ctx.restore();
    parchmentPanel(ctx, x, y, w, h);
    ctx.fillStyle = '#5a2a18';
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('— SHIP’S LOG —', x + w / 2, y + 38);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2e2118';
    ctx.font = `17px ${FONT}`;
    let cy = y + 68;
    for (const ln of logbookText(state)) {
      if (ln === '') {
        cy += 12;
        continue;
      }
      for (const wrapped of wrapText(ctx, ln, w - 56)) {
        ctx.fillText(wrapped, x + 28, cy);
        cy += 23;
      }
    }
    ctx.fillStyle = '#8a6420';
    ctx.font = `13px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('— click anywhere to close the logbook —', x + w / 2, y + h - 16);
    ctx.textAlign = 'left';
  }

  function drawInventory(state) {
    const y = FIELD.stripY;
    const wood = ctx.createLinearGradient(0, y, 0, y + 48);
    wood.addColorStop(0, '#7a5632');
    wood.addColorStop(0.5, '#5a3d24');
    wood.addColorStop(1, '#3a2812');
    ctx.fillStyle = wood;
    ctx.fillRect(0, y, FIELD.width, 48);
    // Wood grain along the strip and a knot, so the bar reads as the desk's own timber.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y + 4, FIELD.width, 44);
    ctx.clip();
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i += 1) {
      const gy = y + 6 + prand() * 40;
      const gx = prand() * FIELD.width;
      const gl = 40 + prand() * 120;
      ctx.strokeStyle = prand() > 0.45 ? 'rgba(235,190,120,1)' : 'rgba(22,12,4,1)';
      ctx.globalAlpha = 0.05 + prand() * 0.08;
      ctx.lineWidth = 1 + prand();
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + gl / 2, gy + (prand() - 0.5) * 2.4, gx + gl, gy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(24,12,4,0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(1120, y + 26, 6, 3.4, 0, 0, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(0, y, FIELD.width, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(0, y + 3, FIELD.width, 2);

    let x = 24;
    for (const id of state.inventory.items) {
      const selected = state.inventory.selected === id;
      ctx.save();
      if (selected) {
        ctx.fillStyle = 'rgba(242,201,76,0.28)';
        ctx.beginPath();
        ctx.roundRect(x - 6, y + 3, 150, 42, 8);
        ctx.fill();
        ctx.strokeStyle = PALETTE.brassBright;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x - 6, y + 3, 150, 42, 8);
        ctx.stroke();
      }
      ctx.drawImage(icon(id), x, y + 4, 40, 40);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `bold 14px ${FONT_UI}`;
      ctx.textAlign = 'left';
      ctx.fillText(ITEM_DEFS[id].name, x + 46, y + 21);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `11px ${FONT_UI}`;
      ctx.fillText(selected ? 'selected — click a hotspot' : 'click to select', x + 46, y + 37);
      ctx.restore();
      x += 158;
    }

    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT_UI}`;
    ctx.textAlign = 'right';
    ctx.fillText(`MOVES  ${state.moves}`, FIELD.width - 24, y + 20);
    ctx.fillText('Click a glowing object — or press 1–4', FIELD.width - 24, y + 37);
    ctx.textAlign = 'left';
  }

  function drawTitle(state, t) {
    ctx.fillStyle = 'rgba(6,18,24,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    // Title crest: the great lamp in miniature — brass ring, Fresnel circles, hot core,
    // with a halo and two short rays.
    ctx.save();
    ctx.translate(640, 78);
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 52);
    halo.addColorStop(0, 'rgba(255,220,140,0.55)');
    halo.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-52, -52, 104, 104);
    ctx.strokeStyle = 'rgba(255,220,140,0.65)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const a of [-0.5, 0.5, Math.PI - 0.5, Math.PI + 0.5]) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
      ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.brassDark;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.brassBright;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, TAU);
    ctx.fill();
    const core = ctx.createRadialGradient(-5, -6, 1, 0, 0, 19);
    core.addColorStop(0, '#fffbe0');
    core.addColorStop(0.6, PALETTE.lampHot);
    core.addColorStop(1, '#ffb347');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,252,230,0.8)';
    ctx.lineWidth = 1.4;
    for (const r of [6, 11, 15]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2c94c';
    ctx.font = `bold 58px ${FONT}`;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 12;
    ctx.fillText('THE LAST LIGHTKEEPER', 640, 150);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 21px ${FONT}`;
    ctx.fillText('One lighthouse. One gull. One last light before the mail ship comes.', 640, 184);

    parchmentPanel(ctx, 380, 208, 520, 128);
    ctx.fillStyle = '#2e2118';
    ctx.font = `18px ${FONT}`;
    ctx.fillText('HOW TO PLAY', 640, 236);
    ctx.font = `16px ${FONT}`;
    const howto = [
      'Click a glowing object to walk to it and use it.',
      'Feed the gull sardines — she remembers kindness.',
      'Find the brass key, open the hatch, light the lamp.',
      'Mouse and keyboard: press 1–4 to use a hotspot.',
    ];
    howto.forEach((ln, i) => ctx.fillText(ln, 640, 262 + i * 20));
    ctx.textAlign = 'left';

    const pulse = 0.75 + 0.25 * Math.sin(t * 3);
    ctx.save();
    ctx.globalAlpha = pulse;
    plaque(ctx, 520, 352, 240, 44, 0.95);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `bold 20px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText('CLICK TO BEGIN', 640, 381);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function drawEnding(state, t) {
    ctx.fillStyle = 'rgba(6,18,24,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.font = `bold 54px ${FONT}`;
    ctx.shadowColor = 'rgba(255,180,80,0.8)';
    ctx.shadowBlur = 18;
    ctx.fillText('THE LIGHT IS LIT', 640, 140);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 22px ${FONT}`;
    ctx.fillText('Out on the black water, the mail ship turns toward the beam —', 640, 180);
    ctx.fillText('safe passage, safe harbour, and a warm bed for the night.', 640, 208);
    ctx.font = `19px ${FONT}`;
    ctx.fillStyle = '#f2c94c';
    ctx.fillText('The gull remembers. And so, tonight, does the whole coast.', 640, 244);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT_UI}`;
    const best = state.bestMoves > 0 ? ` · fewest moves ${state.bestMoves}` : '';
    ctx.fillText(`Finished in ${state.moves} moves${best} — thank you for keeping the light.`, 640, 286);
    const pulse = 0.75 + 0.25 * Math.sin(t * 3);
    ctx.save();
    ctx.globalAlpha = pulse;
    plaque(ctx, 520, 312, 240, 44, 0.95);
    ctx.fillStyle = PALETTE.brassBright;
    ctx.font = `bold 20px ${FONT_UI}`;
    ctx.fillText('PLAY AGAIN', 640, 341);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  /** Paint one frame. `sprites` holds the pre-rendered painted art; `t` is seconds. */
  function draw(state, sprites, t) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    ctx.drawImage(sprites.background, 0, 0);

    // The great lamp, centre frame, with its beam when it burns.
    drawLamp(ctx, t, state.lampLit);

    // The iron hatch in the floor, closed or swung open.
    ctx.drawImage(state.hatchOpen ? sprites.hatchOpen : sprites.hatchClosed, 1004, 362, 232, 70);
    // The oil can, waiting in the open hatch.
    if (state.hatchOpen && state.inventory.items.indexOf('oil') === -1) {
      ctx.drawImage(sprites.oilCan, 962, 368, 45, 59);
    }
    // The brass key the gull dropped on the rail.
    if (state.keyOnRail) {
      ctx.drawImage(sprites.key, 900, 318, 76, 44);
    }
    // The ship's logbook on the desk.
    ctx.drawImage(sprites.logbook, 150, 296, 96, 66);

    // The keeper, with a walking bob when he is on his way somewhere.
    const bob = state.walking ? Math.abs(Math.sin(state.walkPhase)) * 4 : Math.sin(t * 1.4) * 1.5;
    groundShadow(ctx, state.keeperX, KEEPER.feetY + 4, 62, 10, 0.4);
    ctx.drawImage(sprites.keeper, state.keeperX - 95, KEEPER.feetY - 258 - bob, 190, 258);

    // The gull: flying on its errand, loyal on the keeper's shoulder, or perched watching.
    const flight = state.gullFlight ? gullFlightPos(state) : null;
    if (flight) {
      ctx.drawImage(sprites.gullFlying, flight.x - 95, flight.y - 60, 190, 120);
      if (flight.key) ctx.drawImage(sprites.key, flight.x + 8, flight.y - 46, 46, 27);
    } else if (state.gullShoulder) {
      ctx.drawImage(sprites.gullPerched, state.keeperX + 8, KEEPER.feetY - 258 - bob - 26, 82, 63);
    } else {
      groundShadow(ctx, 936, 372, 52, 7, 0.3);
      ctx.drawImage(sprites.gullPerched, 862, 262, 150, 116);
    }

    // Scene cohesion: the whole room sits in the lamp's warm air — a soft glow pooled
    // around the great lamp (stronger when it burns, ember-faint from the keeper's
    // lantern when it does not) and a gentle darkening at the frame's edges.
    ctx.save();
    const air = ctx.createRadialGradient(640, 170, 30, 640, 170, 560);
    air.addColorStop(0, state.lampLit ? 'rgba(255,196,105,0.20)' : 'rgba(255,180,95,0.08)');
    air.addColorStop(0.6, 'rgba(255,170,85,0.03)');
    air.addColorStop(1, 'rgba(4,14,20,0.20)');
    ctx.fillStyle = air;
    ctx.fillRect(0, 0, FIELD.width, FIELD.sceneHeight);
    ctx.restore();

    // Golden glints on every hotspot that can be used right now.
    if (state.screen === 'play' && !state.logOpen && state.dialogue.length === 0 && !state.gullFlight) {
      for (const hot of hotspotsFor(state)) {
        const gl = glintFor(hot.id);
        const pulse = 0.55 + 0.45 * Math.sin(t * 2.4 + hot.x);
        drawGlint(ctx, gl.x, gl.y, state.hover === hot.id ? 13 : 9, pulse);
      }
    }

    // Hover: a ring and the action's name, so the cursor says what answers back.
    if (state.hover && !state.hover.startsWith('item:') && state.screen === 'play') {
      const hot = hotspotsFor(state).find((h) => h.id === state.hover);
      if (hot) {
        ctx.save();
        ctx.strokeStyle = 'rgba(242,201,76,0.95)';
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
        const ly = Math.max(8, hot.y - 32);
        plaque(ctx, lx, ly, lw, 26, 0.9);
        ctx.fillStyle = PALETTE.brassBright;
        ctx.font = `bold 15px ${FONT_UI}`;
        ctx.textAlign = 'center';
        ctx.fillText(label, lx + lw / 2, ly + 18);
        ctx.textAlign = 'left';
      }
    }

    // The keeper's errand, top left.
    if (state.screen === 'play') {
      ctx.font = `bold 13px ${FONT_UI}`;
      const obj = objectiveText(state);
      const ow = ctx.measureText(obj).width + 28;
      plaque(ctx, 12, 10, ow, 26, 0.78);
      ctx.fillStyle = '#f2c94c';
      ctx.font = `bold 13px ${FONT_UI}`;
      ctx.fillText(obj, 26, 28);
    }

    if (state.dialogue.length > 0) drawDialogue(state);
    if (state.logOpen) drawLogbook(state);
    drawInventory(state);
    if (state.screen === 'title') drawTitle(state, t);
    if (state.screen === 'end') drawEnding(state, t);
  }

  return { draw };
}
