import { domainOf, entityName } from "./selectors.js";

// The room (area) of an entity: its own, otherwise the one of its device. null = none.
export function roomOf(hass, entityId) {
  const reg = hass.entities?.[entityId];
  const id = reg?.area_id ?? hass.devices?.[reg?.device_id]?.area_id ?? null;
  return hass.areas?.[id] ? id : null;
}

// What you operate first, then the measurements.
const ORDER = ["light", "switch", "cover", "climate", "media_player", "fan", "vacuum", "lock", "scene", "script", "button", "input_button", "select", "input_select", "input_boolean", "person", "weather", "sensor", "binary_sensor"];
const rank = (e) => (ORDER.indexOf(domainOf(e.entity_id)) + 1 || ORDER.length + 1);
const byName = (a, b) => entityName(a).localeCompare(entityName(b), "nl");

// Entities per room, in the order of Home Assistant; what is in no room comes last (id null). Empty rooms are left out.
export function byRoom(hass, entities) {
  const rooms = new Map([...Object.keys(hass.areas ?? {}), null].map((id) => [id, []]));
  for (const e of entities) rooms.get(roomOf(hass, e.entity_id)).push(e);
  return [...rooms]
    .filter(([, list]) => list.length)
    .map(([id, list]) => ({ id, name: id === null ? "Zonder ruimte" : hass.areas[id].name, entities: list.sort((a, b) => rank(a) - rank(b) || byName(a, b)) }));
}

// Our own icon that fits the name of a room (ids of icons/index.js).
const ROOM_ICONS = [
  [/bijkeuken|wasruimte|washok/i, "washer"], [/keuken/i, "kitchen"], [/woon|zit/i, "couch"], [/baby|kinder/i, "baby"], [/slaap|logeer/i, "bed"], [/bad|douche/i, "bath"], [/\bwc\b|toilet/i, "toilet"],
  [/kantoor|werk|studeer|bureau/i, "desk"], [/garage/i, "garage"], [/tuin|balkon|terras|buiten/i, "plant"], [/hal|gang|overloop|trap/i, "stairs"], [/zolder|berging|schuur|meterkast/i, "squares"],
];
export const roomIcon = (name) => ROOM_ICONS.find(([re]) => re.test(name))?.[1] ?? "house";
