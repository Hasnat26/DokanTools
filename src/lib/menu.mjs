// Editable shop menu. For shop type "food" the menu is seeded ONCE from the preset catalogue by COPYING it into the
// local store (never a live reference). Presets carry no prices: seeded items have needs_price=true until the owner
// enters a price. Invoices keep their own line snapshot, so editing/deleting menu items never changes past invoices.
import { isPrintableEnglish } from "./legacy-draft-memo-pdf.mjs";
import { validateLocalUnitPrice } from "./local-first-invoice.mjs";

const clean = v => String(v ?? "").trim().replace(/\s+/g, " ");

export function seedRecordsFromPresets(workspaceId, presets, makeId = () => globalThis.crypto.randomUUID()) {
  return presets.map(p => ({
    id: makeId(), workspace_id: workspaceId, name: p.name, english_name: p.english_name, unit: p.unit, english_unit: p.english_unit,
    unitPrice: "", needs_price: true, active: true, preset_key: p.english_name, source: "preset",
  }));
}

/** Validation for one menu item. Returns { valid, reason } with a stable machine reason code. */
export function validateMenuItem(item) {
  if (!clean(item?.name)) return { valid: false, reason: "NAME_REQUIRED" };
  const en = clean(item.english_name);
  if (!en) return { valid: false, reason: "ENGLISH_NAME_REQUIRED" };
  if (!isPrintableEnglish(en)) return { valid: false, reason: "ENGLISH_NAME_NOT_ENGLISH" };
  if (!clean(item.unit)) return { valid: false, reason: "UNIT_REQUIRED" };
  const enUnit = clean(item.english_unit);
  if (!enUnit) return { valid: false, reason: "ENGLISH_UNIT_REQUIRED" };
  if (!isPrintableEnglish(enUnit)) return { valid: false, reason: "ENGLISH_UNIT_NOT_ENGLISH" };
  if (item.needs_price && clean(item.unitPrice) === "") return { valid: true, reason: null };
  if (!validateLocalUnitPrice(item.unitPrice).valid) return { valid: false, reason: "INVALID_PRICE" };
  return { valid: true, reason: null };
}

/** Normalised copy of an item as edited by the owner; a valid price clears needs_price. */
export function normalizeMenuItem(item) {
  const priced = clean(item.unitPrice) !== "";
  return { ...item, name: clean(item.name), english_name: clean(item.english_name), unit: clean(item.unit), english_unit: clean(item.english_unit), unitPrice: clean(item.unitPrice), needs_price: priced ? false : item.needs_price === true };
}

/** Auto-fill of the English name: preset match on the Bangla (or English) name; null when unknown (UI must ask). */
export function suggestEnglishName(name, lookup) { return clean(name) ? (lookup(clean(name)) || null) : null; }

/**
 * "Restore defaults": preset-derived items are reset to the preset text and re-activated (their prices are kept);
 * missing presets are re-added without a price. Custom items (no preset_key) are never touched.
 */
export function planRestoreDefaults(existing, presets, workspaceId, makeId = () => globalThis.crypto.randomUUID()) {
  const byKey = new Map(existing.filter(i => i.preset_key).map(i => [i.preset_key, i]));
  const toPut = [];
  for (const p of presets) {
    const have = byKey.get(p.english_name);
    if (have) {
      const next = { ...have, name: p.name, english_name: p.english_name, unit: p.unit, english_unit: p.english_unit, active: true };
      if (JSON.stringify(next) !== JSON.stringify(have)) toPut.push(next);
    } else toPut.push(seedRecordsFromPresets(workspaceId, [p], makeId)[0]);
  }
  return toPut;
}

/** An item can be put on an invoice only if active and priced. */
export const isOrderable = item => item.active !== false && item.needs_price !== true && validateLocalUnitPrice(item.unitPrice).valid;
