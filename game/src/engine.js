// Input: mouse and keyboard, one job. It turns a pointer position into a hovered hotspot
// (and the contextual cursor that says what answers back), a click into an action, and keys
// into the same actions for players who prefer them. It never decides what an action does —
// scenes.js owns that; this file only reports what the player pointed at and pressed.

import { FIELD, FINALE_BUTTONS, INVENTORY_LAYOUT, MENU_LAYOUT, SETTINGS_LAYOUT, TITLE_MENU_LAYOUT, VERB_LAYOUT } from './config.js';
import { choiceRects, currentChoice, hotspotsFor } from './scenes.js';

/** The inventory panel's hit boxes, in scene coordinates, for the current inventory. */
export function inventorySlots(state) {
  const L = INVENTORY_LAYOUT;
  return state.inventory.items.map((id, i) => {
    const col = i % L.cols;
    const row = Math.floor(i / L.cols);
    return { id, x: L.x + L.pad + col * (L.slot + L.gap), y: L.y + L.pad + L.headerH + row * (L.slot + L.gap), w: L.slot, h: L.slot };
  });
}

function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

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
 * onInventory(id), onAdvance(), onBegin(), onPlayAgain(), onCloseOverlay(), onWalkTo(x),
 * plus the campaign hooks (all optional): onChoice(index) for a dialogue choice button,
 * onBeginNight(n) for title night-select, onGallery() / onCloseGallery() for the
 * memory gallery, and onNightcard() to leave the between-nights card.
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
    const pos = pointerPos(canvas, event);
    if (state.screen === 'title') {
      if (state.quitOpen) { setHover(null); return; }
      if (state.settingsOpen) {
        if (inRect(pos.x, pos.y, SETTINGS_LAYOUT.soundBtn)) setHover('settings:sound');
        else if (inRect(pos.x, pos.y, SETTINGS_LAYOUT.closeBtn)) setHover('settings:close');
        else setHover(null);
        return;
      }
      const item = TITLE_MENU_LAYOUT.items.find((it) => inRect(pos.x, pos.y, it));
      setHover(item ? `menu:${item.id}` : null);
      return;
    }
    if (state.screen === 'end') {
      if (state.ending) {
        if (inRect(pos.x, pos.y, FINALE_BUTTONS.again)) setHover('finale:again');
        else if (inRect(pos.x, pos.y, FINALE_BUTTONS.menu)) setHover('finale:menu');
        else setHover(null);
      } else setHover(null);
      return;
    }
    if (state.screen !== 'play') {
      setHover(null);
      return;
    }
    if (state.menuOpen) {
      const btn = MENU_LAYOUT.buttons.find((b) => inRect(pos.x, pos.y, b));
      setHover(btn ? `pause:${btn.id}` : null);
      return;
    }
    const choice = currentChoice(state);
    if (choice) {
      const rects = choiceRects(choice.choice.length);
      const idx = rects.findIndex((r) => pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h);
      setHover(idx >= 0 ? `choice:${idx}` : null);
      return;
    }
    if (state.dialogue.length > 0 || state.logOpen || state.gullFlight) {
      setHover(null);
      return;
    }
    // Verb bar and inventory slots come before hotspots; the rest of the
    // inventory panel is click-transparent (falls through to hotspots).
    const verb = VERB_LAYOUT.buttons.find((b) => inRect(pos.x, pos.y, b));
    if (verb) { setHover(`verb:${verb.id}`); return; }
    const slot = hitTest(inventorySlots(state), pos.x, pos.y);
    if (slot) { setHover(`item:${slot.id}`); return; }
    const hot = hitTest(hotspotsFor(state), pos.x, pos.y);
    setHover(hot ? hot.id : null);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const state = getState();
    hooks.onInteract();
    const pos = pointerPos(canvas, event);
    if (state.screen === 'title') {
      if (state.quitOpen) { hooks.onDismissQuit?.(); return; }
      if (state.settingsOpen) {
        if (inRect(pos.x, pos.y, SETTINGS_LAYOUT.soundBtn)) hooks.onSettingsAction?.('sound');
        else if (inRect(pos.x, pos.y, SETTINGS_LAYOUT.closeBtn)) hooks.onSettingsAction?.('close');
        return;
      }
      const item = TITLE_MENU_LAYOUT.items.find((it) => inRect(pos.x, pos.y, it));
      if (item) hooks.onTitleMenu?.(item.id);
      return;
    }
    if (state.screen === 'nightcard') {
      hooks.onNightcard?.();
      return;
    }
    if (state.screen === 'gallery') {
      hooks.onCloseGallery?.();
      return;
    }
    if (state.screen === 'end') {
      if (state.ending) {
        if (inRect(pos.x, pos.y, FINALE_BUTTONS.again)) hooks.onFinaleButton?.('again');
        else if (inRect(pos.x, pos.y, FINALE_BUTTONS.menu)) hooks.onFinaleButton?.('menu');
        return;
      }
      hooks.onPlayAgain();
      return;
    }
    if (state.menuOpen) {
      const btn = MENU_LAYOUT.buttons.find((b) => inRect(pos.x, pos.y, b));
      if (btn) hooks.onMenuAction?.(btn.id);
      return;
    }
    if (state.logOpen) {
      hooks.onCloseOverlay();
      return;
    }
    const choiceDown = currentChoice(state);
    if (choiceDown) {
      const rects = choiceRects(choiceDown.choice.length);
      const idx = rects.findIndex((r) => pos.x >= r.x && pos.x <= r.x + r.w && pos.y >= r.y && pos.y <= r.y + r.h);
      if (idx >= 0) hooks.onChoice?.(idx);
      return;
    }
    if (state.dialogue.length > 0) {
      hooks.onAdvance();
      return;
    }
    const verb = VERB_LAYOUT.buttons.find((b) => inRect(pos.x, pos.y, b));
    if (verb) {
      if (verb.id === 'menu') hooks.onMenuButton?.();
      else hooks.onVerb?.(verb.id);
      return;
    }
    const slot = hitTest(inventorySlots(state), pos.x, pos.y);
    if (slot) { hooks.onInventory(slot.id); return; }
    if (state.gullFlight) return;
    const hot = hitTest(hotspotsFor(state), pos.x, pos.y);
    if (hot) hooks.onHotspot(hot);
    else if (pos.y < FIELD.sceneHeight - 8 && pos.y > FIELD.sceneHeight - 72) hooks.onWalkTo(Math.max(140, Math.min(1180, pos.x)));
  });

  document.addEventListener('keydown', (event) => {
    const state = getState();
    if (state.screen === 'title' && hooks.onBeginNight && /^[1-4]$/.test(event.key)) {
      hooks.onBeginNight(Number.parseInt(event.key, 10));
      return;
    }
    if (state.screen === 'title' && (event.key === 'g' || event.key === 'G') && hooks.onGallery) {
      hooks.onGallery();
      return;
    }
    // While a choice is showing, 1/2 pick an option instead of using a hotspot.
    const choiceKey = state.screen === 'play' ? currentChoice(state) : null;
    if (choiceKey && /^[1-9]$/.test(event.key)) {
      const idx = Number.parseInt(event.key, 10) - 1;
      if (idx < choiceKey.choice.length) hooks.onChoice?.(idx);
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (state.menuOpen) return;
      if (state.screen === 'title') hooks.onBegin();
      else if (state.screen === 'nightcard') hooks.onNightcard?.();
      else if (state.screen === 'gallery') hooks.onCloseGallery?.();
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
      else if (state.screen === 'gallery') hooks.onCloseGallery?.();
      else if (state.menuOpen) hooks.onMenuAction?.('resume');
      else if (state.screen === 'play') hooks.onMenuButton?.();
      return;
    }
    if (state.screen !== 'play' || state.dialogue.length > 0 || state.logOpen || state.menuOpen) return;
    const verbKey = { l: 'look', t: 'take', u: 'use', k: 'talk' }[event.key.toLowerCase()];
    if (verbKey) { hooks.onVerb?.(verbKey); return; }
    if (event.key.toLowerCase() === 'm') { hooks.onMenuButton?.(); return; }
    const num = Number.parseInt(event.key, 10);
    if (Number.isInteger(num) && num >= 1) {
      const list = hotspotsFor(state);
      const hot = list[num - 1];
      if (hot) hooks.onHotspot(hot);
    }
  });
}
