// Which controls a tile can hold ("features" in Home Assistant), and which of them are visible.
//
// Without a choice of your own: every extra row of height shows the next control from the list.
// With your own choice (tile.controls) that list applies, in that order. What does not fit in the height is left out.
import { canDim, canColor, canColorTemp, mediaCan, coverCan, kindOf, vacuumCan } from "../../hass/selectors.js";
import { FULL_WIDTH, sizeOf } from "./size.js";

export const CONTROLS = {
  brightness: "Helderheid", colorTemp: "Warm of koel wit", swatches: "Kleuren", color: "Kleurbalk", effect: "Effect",
  buttons: "Knoppen", position: "Positie", targetTemp: "Temperatuur − en +", mode: "Modus", volume: "Volume", choice: "Keuzelijst",
};
// These also fit beside the text, on a one-row tile of full width.
const BESIDE = ["buttons", "targetTemp", "choice"];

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
  return (list || []).filter(Boolean);
}

export function controlLayout(tile, e) {
  const { columns, rows } = sizeOf(tile);
  const possible = possibleControls(e);
  const list = Array.isArray(tile.controls) ? tile.controls.filter((b) => possible.includes(b)) : possible;
  if (rows === 1) return { beside: columns === FULL_WIDTH && BESIDE.includes(list[0]) ? list[0] : null, below: [] };
  return { beside: null, below: list.slice(0, rows - 1) };
}
export const visibleControls = (tile, e) => {
  const { beside, below } = controlLayout(tile, e);
  return beside ? [beside] : below;
};

// Choose the controls yourself. The height grows or shrinks along, so everything always fits.
export function chooseControls(tile, e, list) {
  const { columns, rows } = sizeOf(tile);
  const previousCount = visibleControls(tile, e).length;
  const fitsBeside = rows === 1 && list.length === 1 && columns === FULL_WIDTH && BESIDE.includes(list[0]);
  let next = rows;
  if (!fitsBeside && list.length > rows - 1) next = list.length + 1;
  else if (rows === previousCount + 1 && list.length < previousCount) next = list.length + 1;
  const { controls: _removed, ...automatic } = { ...tile, rows: next };
  const custom = { ...automatic, controls: list };
  // If it comes down to the same thing as automatic, it stays automatic.
  return visibleControls(automatic, e).join() === list.join() ? automatic : custom;
}
