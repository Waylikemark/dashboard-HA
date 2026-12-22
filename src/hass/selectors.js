// Helpers that turn Home Assistant data into what the dashboard shows.
import { isStreamer, streamerStatus } from "./appletv.js";

const numberFormat = (n) => new Intl.NumberFormat("nl-NL", { minimumFractionDigits: n, maximumFractionDigits: n });

export const domainOf = (entityId) => entityId.split(".")[0];
export const entityName = (e) => e.attributes.friendly_name || e.entity_id;
export const isOn = (e) => e.state === "on";
export const isUnavailable = (e) => e.state === "unavailable";
// Not a number? Then a dash, never "0".
export const formatNumber = (n, decimals = 1) => (n == null || isNaN(n) ? "–" : numberFormat(decimals).format(n));

// Hidden entities and configuration/diagnostic entities are not listed first when picking.
export function isVisible(hass, entityId) {
  const reg = hass.entities?.[entityId];
  return !reg || (!reg.hidden && !reg.entity_category);
}
export const entitiesIn = (hass, domain) =>
  Object.values(hass.states).filter((e) => domainOf(e.entity_id) === domain && isVisible(hass, e.entity_id));

// ---- Which tile belongs to this entity? ----
const KIND = {
  light: "toggle", switch: "toggle", fan: "toggle", input_boolean: "toggle", automation: "toggle",
  siren: "toggle", humidifier: "toggle", group: "toggle",
  script: "action", scene: "action", button: "action", input_button: "action",
  cover: "cover", climate: "thermostat", media_player: "media", vacuum: "vacuum",
  select: "choice", input_select: "choice",
};
export const kindOf = (entityId) => KIND[domainOf(entityId)] ?? "info";

// ---- What can the device do? (supported_features of Home Assistant) ----
const can = (e, bit) => ((e.attributes.supported_features ?? 0) & bit) !== 0;
export const coverCan = (e) => ({ open: can(e, 1), close: can(e, 2), position: can(e, 4), stop: can(e, 8) });
export const vacuumCan = (e) => ({ pause: can(e, 4), stop: can(e, 8), return_to_base: can(e, 16), start: can(e, 8192) });
export const mediaCan = (e) => ({ volume: can(e, 4), next: can(e, 32), power: can(e, 128) && can(e, 256) });

// A device that never reports back (433 MHz, infrared): Home Assistant then assumes that a command worked, and says that it is an assumption.
export const isAssumed = (e) => e.attributes?.assumed_state === true && e.state !== "unavailable";
// Is a media player on? As in Home Assistant: stand-by and unknown (an Apple TV that is still being connected to) are not "on".
export const isPlayerOn = (e) => !["off", "standby", "unknown", "unavailable"].includes(e.state);
// Louder and softer without knowing how loud: a player that reports no level gets − and + instead of a slider (an Apple TV on a tv, often).
// Only while it is on: a player that is off reports no level either. An assumed "off" may be wrong, so then they stay.
export const stepsVolume = (e) => can(e, 1024) && e.attributes.volume_level == null && (isPlayerOn(e) || isAssumed(e));

// ---- Lamps ----
// On is at least 1%, as in Home Assistant: 0% would say it is off. On without a brightness counts as full, on purpose (choice of the owner):
// an empty slider would contradict "on", and in a group where only a lamp without a dimmer is on, that lamp does burn at full.
export const brightnessPct = (e) => (isOn(e) ? Math.max(1, Math.round((e.attributes.brightness ?? 255) / 2.55)) : 0);
const colorModes = (e) => e.attributes.supported_color_modes ?? [];
export const canDim = (e) => colorModes(e).some((m) => m !== "onoff");
export const canColorTemp = (e) => colorModes(e).includes("color_temp");
export const canColor = (e) => colorModes(e).some((m) => ["hs", "rgb", "xy", "rgbw", "rgbww"].includes(m));
// What the list of effects says: the reported effect, also when it is not in the list itself. "off" is how a lamp reports that there is none.
export const effectText = (effect) => (effect === "off" ? "Geen effect" : effect || "Kies een effect");
// The color [hue 0–360, saturation 0–100] the lamp reports now; null if it gives white or is off.
export const currentColor = (e) =>
  isOn(e) && Array.isArray(e.attributes.hs_color) && !["color_temp", "white", "brightness"].includes(e.attributes.color_mode) ? e.attributes.hs_color : null;
export const sameColor = (a, b) => {
  const hue = Math.abs(a[0] - b[0]) % 360;
  return Math.min(hue, 360 - hue) * (b[1] / 100) <= 8 && Math.abs(a[1] - b[1]) <= 8;
};
export const hsColor = ([h, s]) => {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return `rgb(${f(5)}, ${f(3)}, ${f(1)})`;
};
export const kelvinRange = (e) => [e.attributes.min_color_temp_kelvin ?? 2200, e.attributes.max_color_temp_kelvin ?? 6500];
// null: the lamp reports no color temperature right now (off, or it shows a color).
export const kelvin = (e) => (isOn(e) ? e.attributes.color_temp_kelvin ?? null : null);

// The color of the light as the lamp reports it now: white from warm to cool, or the chosen color.
export function lightColor(e) {
  const a = e.attributes;
  if (a.color_temp_kelvin != null && (!a.color_mode || a.color_mode === "color_temp")) {
    const [warm, cool] = [[255, 176, 82], [196, 220, 255]];
    const f = Math.min(1, Math.max(0, (a.color_temp_kelvin - 2200) / 4300));
    return `rgb(${warm.map((w, i) => Math.round(w + (cool[i] - w) * f)).join(", ")})`;
  }
  if (Array.isArray(a.rgb_color) && a.color_mode !== "brightness") return `rgb(${a.rgb_color.join(", ")})`;
  return "rgb(255, 196, 77)"; // reports no color: ordinary lamp light
}

// Text and icons on that color: dark on light, white on a deep color.
export function textOnLight(e) {
  const [r, g, b] = lightColor(e).match(/\d+/g).map(Number);
  return r * 0.299 + g * 0.587 + b * 0.114 > 125 ? "#3a2600" : "#fff";
}
export const lampStyle = (e) => ({ "--light": lightColor(e), "--on-light": textOnLight(e) });

// ---- Thermostat ----
export const HVAC_TEXT = {
  heat: "Verwarmen", cool: "Koelen", heat_cool: "Automatisch", auto: "Automatisch", dry: "Drogen",
  fan_only: "Ventileren", off: "Uit",
};
export const ACTION_TEXT = {
  heating: "Verwarmt", cooling: "Koelt", idle: "In rust", off: "Uit", preheating: "Warmt op",
  defrosting: "Ontdooit", drying: "Ontvochtigt", fan: "Ventileert",
};
const ACTION_COLOR = { heating: "orange", cooling: "blue" };

// What the thermostat really does now, based on hvac_action only. The mode (entity.state) only says
// what it is allowed to do: "heat" does not mean the boiler is burning. If the thermostat reports no
// hvac_action, we show the mode as a mode, without color.
export function thermostatNow(e) {
  if (isUnavailable(e)) return { heating: false, color: "gray", text: "Niet bereikbaar" };
  if (e.state === "unknown") return { heating: false, color: "gray", text: "Onbekend" };
  const action = e.attributes.hvac_action;
  return {
    heating: action === "heating",
    color: ACTION_COLOR[action] ?? "gray",
    text: ACTION_TEXT[action] ?? (e.state === "off" ? "Uit" : `Stand: ${(HVAC_TEXT[e.state] ?? e.state).toLowerCase()}`),
  };
}

// ---- Alarm: only if the sensor really reports it now ----
const ALARM = ["smoke", "gas", "moisture", "carbon_monoxide", "safety", "problem"];
export const isAlarm = (e) =>
  domainOf(e.entity_id) === "binary_sensor" && isOn(e) && ALARM.includes(e.attributes.device_class);

// ---- Status text ----
const STATE_TEXT = {
  open: "Open", closed: "Dicht", opening: "Gaat open", closing: "Gaat dicht", stopped: "Gestopt",
  playing: "Speelt", paused: "Gepauzeerd", idle: "Niet actief", standby: "Stand-by", buffering: "Laadt",
  docked: "In het station", cleaning: "Maakt schoon", returning: "Gaat terug", error: "Storing",
  home: "Thuis", not_home: "Weg", on: "Aan", off: "Uit",
};
const SENSOR_TEXT = {
  smoke: ["Rook!", "Geen rook"], gas: ["Gas!", "Geen gas"], moisture: ["Lekkage!", "Droog"],
  carbon_monoxide: ["Koolmonoxide!", "Geen CO"], door: ["Open", "Dicht"], window: ["Open", "Dicht"],
  garage_door: ["Open", "Dicht"], opening: ["Open", "Dicht"], motion: ["Beweging", "Geen beweging"],
  occupancy: ["Aanwezig", "Niemand"], problem: ["Probleem", "In orde"], battery: ["Bijna leeg", "In orde"],
};

const hourMinute = (d) => d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });

// A moment as text. Future: "over 1 u 25 min". Past: the time itself.
export function momentText(iso, now = new Date()) {
  const d = new Date(iso);
  if (isNaN(d)) return null;
  const min = Math.round((d - now) / 60000);
  if (min > 0 && min < 24 * 60) {
    const u = Math.floor(min / 60);
    return `over ${[u && `${u} u`, min % 60 && `${min % 60} min`].filter(Boolean).join(" ")}`;
  }
  if (d.toDateString() === now.toDateString()) return `om ${hourMinute(d)}`;
  return `${d.toLocaleDateString("nl-NL", { day: "numeric", month: "short" })} ${hourMinute(d)}`;
}

export function statusText(hass, e, now = new Date()) {
  if (isUnavailable(e)) return "Niet bereikbaar";
  const domain = domainOf(e.entity_id);
  const a = e.attributes;
  if (a.device_class === "timestamp") return momentText(e.state, now) ?? "Geen tijd bekend";
  if (domain === "climate") return thermostatNow(e).text;
  if (e.state === "unknown") return "Onbekend";
  if (domain === "media_player" && isStreamer(hass, e)) { const text = streamerStatus(e); if (text) return text; }
  if (domain === "light" && isOn(e) && a.brightness != null) return `${brightnessPct(e)}%`;
  if (domain === "cover") {
    const p = a.current_position;
    return `${STATE_TEXT[e.state] ?? e.state}${p > 0 && p < 100 ? ` · ${Math.round(p)}%` : ""}`;
  }
  if (domain === "binary_sensor" && SENSOR_TEXT[a.device_class]) return SENSOR_TEXT[a.device_class][isOn(e) ? 0 : 1];
  if (kindOf(e.entity_id) === "toggle" || domain === "vacuum" || domain === "binary_sensor") return STATE_TEXT[e.state] ?? e.state;
  // Home Assistant translates the rest itself (units, decimals, custom translations).
  try {
    if (hass.formatEntityState) return hass.formatEntityState(e);
  } catch {
    /* fall back */
  }
  const unit = a.unit_of_measurement;
  if (unit && !isNaN(parseFloat(e.state))) return `${String(e.state).replace(".", ",")} ${unit}`;
  return STATE_TEXT[e.state] ?? e.state;
}

// ---- Weather, people, name ----
export const WEATHER_TEXT = {
  "clear-night": "Helder", cloudy: "Bewolkt", exceptional: "Uitzonderlijk", fog: "Mist", hail: "Hagel",
  lightning: "Onweer", "lightning-rainy": "Onweersbuien", partlycloudy: "Half bewolkt", pouring: "Stortregen",
  rainy: "Regen", snowy: "Sneeuw", "snowy-rainy": "Natte sneeuw", sunny: "Zonnig", windy: "Winderig",
  "windy-variant": "Winderig",
};
// Chosen: only that one, never another in its place. Not chosen ("Automatisch"): the first one there is.
export const weather = (hass, selected) => (selected ? hass.states[selected] : entitiesIn(hass, "weather")[0]);
export const firstName = (hass) => hass.user?.name?.split(" ")[0] || "";
