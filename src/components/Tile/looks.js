// The looks you can choose from when you add a device: ready-made combinations of size and controls. Only what this device can do.
// Everything can still be changed afterwards, these are just good starting points.
import { canColor, canColorTemp, canDim, kindOf } from "../../hass/selectors.js";
import { possibleControls, setInline } from "./controls.js";
import { FULL_WIDTH, hasButtons } from "./size.js";

const SHAPE = ["columns", "rows", "controls", "inline"]; // the options that make up a look
const shapeOf = (tile) => Object.fromEntries(SHAPE.filter((k) => tile?.[k] !== undefined).map((k) => [k, tile[k]]));

// [{ label, options }], the first one is the standard tile. options: goes into the tile as it is.
export function looksOf(e) {
  const tile = { entity: e.entity_id };
  const can = possibleControls(e);
  const kind = kindOf(e.entity_id);
  const full = { columns: FULL_WIDTH };
  if (hasButtons(tile)) {
    const beside = { cover: "Knoppen ernaast", thermostat: "Temperatuur ernaast", media: "Knoppen ernaast", vacuum: "Knoppen ernaast", choice: "Keuzelijst ernaast" }[kind];
    const plain = ["buttons", "targetTemp", "choice"].includes(can[0]); // without buttons there is nothing beside it
    return [
      { label: plain ? beside : "Breed", options: {} },
      { label: "Compact", options: { columns: 6 } },
      can.includes("position") && { label: "Schuif eronder", options: { rows: 2, controls: ["position"] } },
      can.length > 1 && { label: { cover: "Knoppen en schuif eronder", thermostat: "Temperatuur en modus eronder", media: "Knoppen en volume eronder" }[kind] ?? "Alles eronder", options: { rows: 3 } },
    ].filter(Boolean);
  }
  const lamp = e.entity_id.startsWith("light.") && canDim(e);
  const second = lamp && (canColor(e) ? "swatches" : canColorTemp(e) && "colorTemp");
  return [
    { label: "Compact", options: {} },
    { label: "Breed", options: full },
    lamp && { label: "Dimmer ernaast", options: shapeOf(setInline(tile, e, true)) },
    lamp && { label: "Dimmer eronder", options: { rows: 2 } },
    second && { label: second === "swatches" ? "Dimmer en kleuren" : "Dimmer en warm of koel wit", options: { ...full, rows: 3, controls: ["brightness", second] } },
    can.includes("graph") && { label: "Met grafiek", options: { rows: 2 } },
    can.includes("graph") && { label: "Grote grafiek", options: { ...full, rows: 3 } },
    !can.length && { label: "Hoog", options: { rows: 2 } },
  ].filter(Boolean);
}

// Another look for a tile that is already there: everything else (name, color, actions…) stays.
export function withLook(tile, options) {
  const rest = { ...tile };
  for (const k of SHAPE) delete rest[k];
  return { ...rest, ...options };
}
export const hasLook = (tile, { options }) => {
  const [a, b] = [shapeOf(tile), shapeOf(options)];
  return SHAPE.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));
};
