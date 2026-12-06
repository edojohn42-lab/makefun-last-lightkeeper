// Input: mouse and keyboard, one job. It turns a pointer position into a hovered hotspot
// (and the contextual cursor that says what answers back), a click into an action, and keys
// into the same actions for players who prefer them. It never decides what an action does —
// scenes.js owns that; this file only reports what the player pointed at and pressed.

import { FIELD } from './config.js';
import { hotspotsFor } from './scenes.js';

/** The inventory strip's hit boxes, in scene coordinates, for the current inventory. */
export function inventorySlots(state) {
  const slots = [];
  let x = 24;
  for (const id of state.inventory.items) {
    slots.push({ id, x, y: FIELD.stripY + 3, w: 150, h: 42 });
    x += 158;
  }
  return slots;
}

/** Convert a pointer event on the canvas to logical scene coordinates. */
export function pointerPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
  const ox = (rect.width - FIELD.width * scale) / 2;
  const oy = (rect.height - FIELD.height * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

function hitTest(list, x, y) {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const h = list[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

/**
 * Wire the canvas and the keyboard. `hooks` gets: onHover(id|null), onHotspot(id),
 * onInventory(id), onAdvance(), onBegin(), onPlayAgain(), onCloseOverlay(), onWalkTo(x).
 * `getState` returns the live game state, so hovering always reads the current scene.
 */
export function createInput(canvas, hooks, getState) {
  let hoverId = null;

  function updateCursor(id) {
    canvas.style.cursor = id ? 'pointer' : 'default';
  }

  function setHover(id) {
    if (id !== hoverId) {
      hoverId = id;
      hooks.onHover(id);
      updateCursor(id);
    }
  }

  canvas.addEventListener('pointermove', (event) => {
    const state = getState();
    if (state.screen !== 'play') {
      setHover(null);
      return;
    }
    const pos = pointerPos(canvas, event);
    if (pos.y >= FIELD.stripY) {
      const slot = hitTest(inventorySlots(state), pos.x, pos.y);
      setHover(slot ? `item:${slot.id}` : null);
      return;
    }
    if (state.dialogue.length > 0 || state.logOpen || state.gullFlight) {
      setHover(null);
      return;
    }
    const hot = hitTest(hotspotsFor(state), pos.x, pos.y);
    setHover(hot ? hot.id : null);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const state = getState();
    hooks.onInteract();
    if (state.screen === 'title') {
      hooks.onBegin();
      return;
    }
    if (state.screen === 'end') {
      hooks.onPlayAgain();
      return;
    }
    if (state.logOpen) {
      hooks.onCloseOverlay();
      return;
    }
    if (state.dialogue.length > 0) {
      hooks.onAdvance();
      return;
    }
    const pos = pointerPos(canvas, event);
    if (pos.y >= FIELD.stripY) {
      const slot = hitTest(inventorySlots(state), pos.x, pos.y);
      if (slot) hooks.onInventory(slot.id);
      return;
    }
    if (state.gullFlight) return;
    const hot = hitTest(hotspotsFor(state), pos.x, pos.y);
    if (hot) hooks.onHotspot(hot);
    else if (pos.y < FIELD.sceneHeight - 8 && pos.y > 360) hooks.onWalkTo(Math.max(140, Math.min(1180, pos.x)));
  });

  document.addEventListener('keydown', (event) => {
    const state = getState();
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (state.screen === 'title') hooks.onBegin();
      else if (state.screen === 'end') hooks.onPlayAgain();
      else if (state.logOpen) hooks.onCloseOverlay();
      else if (state.dialogue.length > 0) hooks.onAdvance();
      else if (hoverId && !hoverId.startsWith('item:')) {
        const hot = hotspotsFor(state).find((h) => h.id === hoverId);
        if (hot) hooks.onHotspot(hot);
      }
      return;
    }
    if (event.key === 'Escape') {
      if (state.logOpen) hooks.onCloseOverlay();
      return;
    }
    if (state.screen !== 'play' || state.dialogue.length > 0 || state.logOpen) return;
    const num = Number.parseInt(event.key, 10);
    if (Number.isInteger(num) && num >= 1) {
      const list = hotspotsFor(state);
      const hot = list[num - 1];
      if (hot) hooks.onHotspot(hot);
    }
  });
}
