// Which controls a tile can hold ("features" in Home Assistant), and which of them are visible.
//
// Without a choice of your own: every extra row of height shows the next control from the list.
// With your own choice (tile.controls) that list applies, in that order. What does not fit in the height is left out.
import { canDim, canColor, canColorTemp, mediaCan, coverCan, kindOf, vacuumCan } from "../../hass/selectors.js";
import { historyKind } from "../Detail/history.js";
import { FULL_WIDTH, sizeOf } from "./size.js";

export const CONTROLS = {
  brightness: "Helderheid", colorTemp: "Warm of koel wit", swatches: "Kleuren", color: "Kleurbalk", effect: "Effect",
  buttons: "Knoppen", position: "Positie", targetTemp: "Temperatuur − en +", mode: "Modus", volume: "Volume", choice: "Keuzelijst", graph: "Grafiek",
};
// These also fit beside the text, on a one-row tile of full width.
const BESIDE = ["buttons", "targetTemp", "choice"];
// Lamp controls can be put beside the text too, if you choose "inline" (tile.inline), as in Home Assistant.
const INLINE_LAMP = ["brightness", "colorTemp", "swatches", "color", "effect"];
export const canInline = (e) => possibleControls(e).some((b) => INLINE_LAMP.includes(b));
const fitsBeside = (tile, list) =>
  list.length > 0 && (BESIDE.includes(list[0]) || (tile.inline === true && INLINE_LAMP.includes(list[0])));

export function possibleControls(e) {
  if (!e) return [];
  const a = e.attributes;
  const list = {
    toggle: () => e.entity_id.startsWith("light.") && [
      canDim(e) && "brightness", canColor(e) && "swatches", canColorTemp(e) && "colorTemp", canColor(e) && "color",
      a.effect_list?.length > 0 && "effect",
    ],
    cover: () => [Object.values({ ...coverCan(e), position: false }).some(Boolean) && "buttons", coverCan(e).position && "position"],
    vacuum: () => [Object.values(vacuumCan(e)).some(Boolean) && "buttons"],
    thermostat: () => [a.temperature != null && "targetTemp", a.hvac_modes?.length > 1 && "mode"],
    media: () => ["buttons", mediaCan(e).volume && "volume"],
    choice: () => ["choice"],
  }[kindOf(e.entity_id)]?.();
  // Measurements: how the number went (TileGraph.jsx).
  return [...(list || []), historyKind(e) === "graph" && "graph"].filter(Boolean);
}

export function controlLayout(tile, e) {
  const { columns, rows } = sizeOf(tile);
  const possible = possibleControls(e);
  const list = Array.isArray(tile.controls) ? tile.controls.filter((b) => possible.includes(b)) : possible;
  if (rows === 1) return { beside: columns === FULL_WIDTH && fitsBeside(tile, list) ? list[0] : null, below: [] };
  return { beside: null, below: list.slice(0, rows - 1) };
}
export const visibleControls = (tile, e) => {
  const { beside, below } = controlLayout(tile, e);
  return beside ? [beside] : below;
};

// How far back the graph in a tile goes, in hours (tile.graphHours).
export const GRAPH_HOURS = [{ value: 6, label: "6 u" }, { value: 12, label: "12 u" }, { value: 24, label: "24 u" }, { value: 168, label: "7 d" }];
export const graphHoursOf = (tile) => (GRAPH_HOURS.some((h) => h.value === tile?.graphHours) ? tile.graphHours : 24);

// Choose the controls yourself. The height grows or shrinks along, so everything always fits.
export function chooseControls(tile, e, list) {
  const { columns, rows } = sizeOf(tile);
  const previousCount = visibleControls(tile, e).length;
  const beside = rows === 1 && list.length === 1 && columns === FULL_WIDTH && fitsBeside(tile, list);
  let next = rows;
  if (!beside && list.length > rows - 1) next = list.length + 1;
  else if (rows === previousCount + 1 && list.length < previousCount) next = list.length + 1;
  // "Inline" only holds while it is one control beside the text.
  const { controls: _removed, inline: _inline, ...base } = { ...tile, rows: next };
  const automatic = beside && tile.inline ? { ...base, inline: true } : base;
  const custom = { ...automatic, controls: list };
  // If it comes down to the same thing as automatic, it stays automatic.
  return visibleControls(automatic, e).join() === list.join() ? automatic : custom;
}

// Inline or below: inline = one control beside the text (full width, one row); below = under the text, the tile gets a row for it.
export function setInline(tile, e, inline) {
  if (!inline && tile.inline !== true) return tile;
  const { inline: _inline, ...rest } = tile;
  const list = visibleControls(tile, e).length ? visibleControls(tile, e) : possibleControls(e);
  const first = list.find((b) => INLINE_LAMP.includes(b));
  if (inline) return first ? { ...rest, columns: FULL_WIDTH, rows: 1, inline: true, controls: [first] } : rest;
  const { controls: _c, ...automatic } = { ...rest, rows: 2 };
  return visibleControls(automatic, e).join() === (first ?? "") ? automatic : { ...automatic, controls: first ? [first] : [] };
}
