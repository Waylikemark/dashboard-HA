// Everything that controls something in the house. Every function calls a Home Assistant service.
//
// Every function first records what was requested (requested.js), so the screen can show that something
// is pending. The displayed state itself only changes when Home Assistant reports it.
// Every function returns a promise: true = Home Assistant accepted the command, false = error.
import { expectState, forget } from "./requested.js";

const domainOf = (id) => id.split(".")[0];
const isOn = (e) => e.state === "on";

// For on/off we know exactly what the new state will be, so we send turn_on/turn_off
// instead of toggle. That way two quick taps always cancel each other out.
const ON_OFF_DOMAINS = ["light", "switch", "fan", "input_boolean", "automation", "siren", "humidifier"];

function call(hass, domain, service, data, onError) {
  return Promise.resolve()
    .then(() => hass.callService(domain, service, data))
    .then(() => true)
    .catch((err) => {
      console.error(`${domain}.${service} failed`, data, err);
      onError?.();
      return false;
    });
}

// Quick successive taps (− and +) become one command, once you pause.
const queue = new Map();
function debounce(key, ms, fn) {
  clearTimeout(queue.get(key));
  queue.set(key, setTimeout(() => (queue.delete(key), fn()), ms));
}

export function toggle(hass, e) {
  if (!ON_OFF_DOMAINS.includes(domainOf(e.entity_id))) return call(hass, "homeassistant", "toggle", { entity_id: e.entity_id });
  return turn(hass, e, !(e._requested?.on ?? isOn(e))); // second tap while the first is pending: reverse that one
}

// On or off, whatever it is now.
export function turn(hass, e, on) {
  const id = e.entity_id;
  const own = domainOf(id);
  const domain = ON_OFF_DOMAINS.includes(own) ? own : "homeassistant";
  expectState(id, "on", on);
  return call(hass, domain, on ? "turn_on" : "turn_off", { entity_id: id }, () => forget(id, "on"));
}

export function setBrightness(hass, e, pct) {
  const id = e.entity_id;
  const p = Math.max(0, Math.round(pct));
  expectState(id, "brightness", p);
  const release = () => forget(id, "brightness");
  return p <= 0
    ? call(hass, "light", "turn_off", { entity_id: id }, release)
    : call(hass, "light", "turn_on", { entity_id: id, brightness_pct: p }, release);
}

export function setColorTemp(hass, e, kelvin) {
  const id = e.entity_id;
  const k = Math.round(kelvin);
  expectState(id, "kelvin", k);
  return call(hass, "light", "turn_on", { entity_id: id, color_temp_kelvin: k }, () => forget(id, "kelvin"));
}

// color: [hue 0–360, saturation 0–100]. Home Assistant converts it to what the lamp understands.
export function setColor(hass, e, color) {
  const id = e.entity_id;
  const hs = color.map(Math.round);
  expectState(id, "color", hs);
  return call(hass, "light", "turn_on", { entity_id: id, hs_color: hs }, () => forget(id, "color"));
}

export function setEffect(hass, e, effect) {
  const id = e.entity_id;
  expectState(id, "effect", effect);
  return call(hass, "light", "turn_on", { entity_id: id, effect }, () => forget(id, "effect"));
}

// Thermostat: the command is only sent once you have not tapped for 0.7 s.
export function setTargetTemp(hass, e, value) {
  const id = e.entity_id;
  const temperature = Math.round(value * 100) / 100; // 18.6 + 0.3 = 18.900000000000002

  expectState(id, "temperature", temperature);
  debounce(`${id}|temperature`, 700, () =>
    call(hass, "climate", "set_temperature", { entity_id: id, temperature }, () => forget(id, "temperature"))
  );
}

export function setMode(hass, e, mode) {
  const id = e.entity_id;
  expectState(id, "mode", mode);
  return call(hass, "climate", "set_hvac_mode", { entity_id: id, hvac_mode: mode }, () => forget(id, "mode"));
}

export function setPosition(hass, e, position) {
  const id = e.entity_id;
  const p = Math.round(position);
  expectState(id, "position", p);
  return call(hass, "cover", "set_cover_position", { entity_id: id, position: p }, () => forget(id, "position"));
}

export function playPause(hass, e) {
  const id = e.entity_id;
  expectState(id, "playing", !(e._requested?.playing ?? e.state === "playing"));
  return call(hass, "media_player", "media_play_pause", { entity_id: id }, () => forget(id, "playing"));
}
export const nextTrack = (hass, e) => call(hass, "media_player", "media_next_track", { entity_id: e.entity_id });
export const previousTrack = (hass, e) => call(hass, "media_player", "media_previous_track", { entity_id: e.entity_id });

// Streaming box (Apple TV): choose an app, and the buttons of the remote entity.
export function selectSource(hass, e, source) {
  const id = e.entity_id;
  expectState(id, "source", source);
  return call(hass, "media_player", "select_source", { entity_id: id, source }, () => forget(id, "source"));
}
// One remote button. options: { hold, repeat } (hold = seconds).
export function sendRemote(hass, remoteId, command, { hold, repeat } = {}) {
  const data = { entity_id: remoteId, command };
  if (hold) data.hold_secs = hold;
  if (repeat > 1) data.num_repeats = repeat;
  return call(hass, "remote", "send_command", data);
}
// On/off of a media player. For an Apple TV this really switches the box on or to sleep. Pending until the state is no longer (or is again) "off".
export function setPower(hass, e, on) {
  const id = e.entity_id;
  expectState(id, "power", on);
  return call(hass, "media_player", on ? "turn_on" : "turn_off", { entity_id: id }, () => forget(id, "power"));
}
// Text in the on-screen keyboard (only works while the keyboard is in view on the Apple TV).
export const typeText = (hass, configEntryId, text) => call(hass, "apple_tv", "set_keyboard_text", { config_entry_id: configEntryId, text });

export function setVolume(hass, e, pct) {
  const id = e.entity_id;
  const p = Math.round(pct);
  expectState(id, "volume", p);
  return call(hass, "media_player", "volume_set", { entity_id: id, volume_level: p / 100 }, () => forget(id, "volume"));
}

// One step louder or softer. Nothing to wait for: the player does not say how loud it is.
export const stepVolume = (hass, e, up) => call(hass, "media_player", up ? "volume_up" : "volume_down", { entity_id: e.entity_id });

// Cover with buttons: "open", "close" or "stop".
export function moveCover(hass, e, command) {
  const id = e.entity_id;
  const release = () => ["position", "mode"].forEach((s) => forget(id, s));
  if (command === "stop") {
    release();
    return call(hass, "cover", "stop_cover", { entity_id: id });
  }
  if (e.attributes.current_position != null) expectState(id, "position", command === "open" ? 100 : 0);
  else expectState(id, "mode", command === "open" ? "open" : "closed");
  return call(hass, "cover", command === "open" ? "open_cover" : "close_cover", { entity_id: id }, release);
}

// Vacuum: "start", "pause", "stop" or "return_to_base".
export const sendVacuum = (hass, e, service) => call(hass, "vacuum", service, { entity_id: e.entity_id });

// Pick list (select, input_select).
export function selectOption(hass, e, option) {
  const id = e.entity_id;
  expectState(id, "mode", option);
  return call(hass, domainOf(id), "select_option", { entity_id: id, option }, () => forget(id, "mode"));
}

// Script, button or scene: run once.
const PRESS = { script: "turn_on", scene: "turn_on", button: "press", input_button: "press" };
export function execute(hass, e) {
  const domain = domainOf(e.entity_id);
  return call(hass, domain, PRESS[domain], { entity_id: e.entity_id });
}
