import { expectState, forget } from "../hass/requested.js";
import { ENTITIES } from "./contract.js";

export const MAX_DELAY = 300; // seconds

// The entities of the delay, looked up through F1 Sensor itself: { delay, calibration, reference, match }, undefined if one is not there.
export const delayEntities = (hass, map) => Object.fromEntries(Object.entries(ENTITIES).map(([k, key]) => [k, hass.states[map?.[key]]]));

// What can be measured now? "session": the moment the session starts (only before that), "lap": the next lap (only in a race or sprint).
export function canMeasure({ phase, name }) {
  if (phase === "pre") return "session";
  return phase === "live" && ["Race", "Sprint"].includes(name) ? "lap" : null;
}

const call = (hass, domain, service, data) => Promise.resolve().then(() => hass.callService(domain, service, data)).then(() => true, (error) => (console.error(`${domain}.${service} failed`, error), false));

let timer = null;
export function setDelay(hass, e, seconds) {
  const id = e.entity_id;
  const value = Math.min(MAX_DELAY, Math.max(0, seconds));
  expectState(id, "value", value);
  clearTimeout(timer); // quick taps become one command
  timer = setTimeout(async () => (await call(hass, "number", "set_value", { entity_id: id, value })) || forget(id, "value"), 700);
}

export async function startMeasuring(hass, { reference, calibration }, what) {
  const option = reference.attributes.options?.find((o) => o.toLowerCase().includes(what));
  if (!option) return false;
  return (reference.state === option || (await call(hass, "select", "select_option", { entity_id: reference.entity_id, option }))) && call(hass, "switch", "turn_on", { entity_id: calibration.entity_id });
}
export const stopMeasuring = (hass, { calibration }) => call(hass, "switch", "turn_off", { entity_id: calibration.entity_id });
export const matchNow = (hass, { match }) => call(hass, "button", "press", { entity_id: match.entity_id });

// How the last measurement ended, as text.
export function outcomeText({ idle_reason: reason, last_result: result }) {
  if (reason === "completed" && result?.seconds != null) return `Gelukt: ${result.seconds} seconden.`;
  return { timeout: "Te lang gewacht. Er is niets gewijzigd.", session_ended: "De sessie is afgelopen. Er is niets gewijzigd.", replay: "Meten kan niet tijdens een herhaling.", unsupported_session: "Meten op een ronde kan alleen tijdens een race of sprint." }[reason] ?? null;
}
