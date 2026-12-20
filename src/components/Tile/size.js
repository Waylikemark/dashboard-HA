// How large a tile is, as in Home Assistant: a grid of twelve columns; one row is the height of one regular tile.
import { kindOf } from "../../hass/selectors.js";

export const COLUMNS = [
  { value: 3, label: "¼" }, { value: 4, label: "⅓" }, { value: 6, label: "½" },
  { value: 8, label: "⅔" }, { value: 9, label: "¾" }, { value: 12, label: "Vol" },
];
export const FULL_WIDTH = 12;
export const MAX_ROWS = 6;

export const kindOfTile = (tile) => (tile.members ? "bundle" : kindOf(tile.entity));
// These have buttons beside the text and are therefore full width by default.
const WITH_BUTTONS = ["cover", "thermostat", "media", "vacuum", "choice", "bundle"];
export const hasButtons = (tile) => WITH_BUTTONS.includes(kindOfTile(tile));

export function sizeOf(tile) {
  const columns = COLUMNS.some((k) => k.value === tile.columns) ? tile.columns : hasButtons(tile) ? FULL_WIDTH : 6;
  return { columns, rows: Math.min(MAX_ROWS, Math.max(1, Math.round(tile.rows) || 1)) };
}

// The nearest column size for a fraction (0–1) of the width.
export const columnsNear = (fraction) =>
  COLUMNS.reduce((best, { value }) => (Math.abs(value / FULL_WIDTH - fraction) < Math.abs(best / FULL_WIDTH - fraction) ? value : best), FULL_WIDTH);
