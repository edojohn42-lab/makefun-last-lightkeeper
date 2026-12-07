// The inventory strip: the two painted items the keeper carries (a brass key and a tin of
// sardines — a third, the oil can, joins them once the hatch is open), which item is
// selected, and the strip's painted icons. Items are taken and used by the story, never by
// trying every combination: the sardines feed the gull, the key opens the hatch, the oil
// relights the lamp.

export const ITEM_SARDINES = 'sardines';
export const ITEM_KEY = 'key';
export const ITEM_OIL = 'oil';
/* Campaign items (Nights 2–4). Appended only — the three Night 1 items above are
 * untouched. Rope, Compass and the rest are defined now so later nights only add
 * story, never item plumbing; Night 2 uses lens, cloth, nails and fish. */
export const ITEM_LENS = 'lens';
export const ITEM_ROPE = 'rope';
export const ITEM_COMPASS = 'compass';
export const ITEM_PHOTO = 'photo';
export const ITEM_AID = 'aid';
export const ITEM_CLOTH = 'cloth';
export const ITEM_NAILS = 'nails';
export const ITEM_FISH = 'fish';

export const ITEM_DEFS = {
  [ITEM_SARDINES]: { name: 'Tin of Sardines', verb: 'Offer' },
  [ITEM_KEY]: { name: 'Brass Key', verb: 'Unlock' },
  [ITEM_OIL]: { name: 'Oil Can', verb: 'Fill Lamp' },
  [ITEM_LENS]: { name: 'Spare Lens', verb: 'Fit Lens' },
  [ITEM_ROPE]: { name: 'Rope', verb: 'Lower' },
  [ITEM_COMPASS]: { name: 'Compass', verb: 'Read' },
  [ITEM_PHOTO]: { name: 'Old Photo', verb: 'Look' },
  [ITEM_AID]: { name: 'First-Aid Kit', verb: 'Open' },
  [ITEM_CLOTH]: { name: 'Sail Cloth', verb: 'Patch' },
  [ITEM_NAILS]: { name: 'Nails', verb: 'Nail' },
  [ITEM_FISH]: { name: 'Fish', verb: 'Offer' },
};

/** A fresh inventory: the keeper starts the night with only the sardines. */
export function createInventory() {
  return { items: [ITEM_SARDINES], selected: null };
}

export function hasItem(inventory, id) {
  return inventory.items.indexOf(id) !== -1;
}

export function addItem(inventory, id) {
  if (!hasItem(inventory, id)) inventory.items.push(id);
}

export function removeItem(inventory, id) {
  const at = inventory.items.indexOf(id);
  if (at !== -1) inventory.items.splice(at, 1);
  if (inventory.selected === id) inventory.selected = null;
}

export function toggleSelect(inventory, id) {
  inventory.selected = inventory.selected === id ? null : id;
}
