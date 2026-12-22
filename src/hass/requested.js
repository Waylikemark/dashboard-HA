// Commands that Home Assistant has not confirmed yet.
//
// Hard rule of this dashboard: we only show facts. The state of a device (on/off, %, mode,
// position) is always the state Home Assistant reports, never what we expect. What you have just
// requested is kept separately, in entity._requested. Components only use that to show
// that something is pending (soft pulsing, a thin line on a slider), not as a state.
//
// A command disappears as soon as the device has reached the state, when Home Assistant returns an error,
// or when it takes too long. Nothing needs to be rolled back: the real state was there all along.

import { appOf } from "./appletv.js";
import { isPlayerOn, sameColor } from "./selectors.js";

const domainOf = (id) => id.split(".")[0];

// How long we wait for a device to reach the state (ms).
const WAIT = { climate: 20000, cover: 10000 };
const WAIT_DEFAULT = 6000;
const AFTER_MOVING = 5000; // a cover that is still moving gets another 5 s each time…
const MAX_WAIT = 120000; // …but never more than 2 minutes in total

// How to tell that a state has really been reached.
const REACHED = {
  on: (e, w) => (e.state === "on") === w,
  brightness: (e, w) =>
    w <= 0 ? e.state === "off" : e.state === "on" && Math.abs((e.attributes.brightness ?? 255) / 2.55 - w) <= 1.5,
  // Lamps calculate internally in mireds; 2750 K may come back as 2747 K, for example.
  kelvin: (e, w) => Math.abs((e.attributes.color_temp_kelvin ?? 0) - w) <= Math.max(60, w * 0.02),
  color: (e, w) => e.state === "on" && e.attributes.color_mode !== "color_temp" && Array.isArray(e.attributes.hs_color) && sameColor(e.attributes.hs_color, w),
  effect: (e, w) => e.attributes.effect === w,
  source: (e, w) => appOf(e) === w,
  power: (e, w) => isPlayerOn(e) === w,
  temperature: (e, w) => Math.abs((e.attributes.temperature ?? NaN) - w) < 0.05,
  mode: (e, w) => e.state === w,
  position: (e, w) =>
    Math.abs((e.attributes.current_position ?? NaN) - w) <= 1 && e.state !== "opening" && e.state !== "closing",
  volume: (e, w) => Math.abs((e.attributes.volume_level ?? -1) * 100 - w) <= 1.5,
  value: (e, w) => Number(e.state) === w,
  playing: (e, w) => (e.state === "playing") === w,
};

// States that exclude each other: a new brightness replaces a pending "on/off", and vice versa.
const REPLACES = { on: ["brightness"], brightness: ["on"], position: ["mode"], mode: ["position"], color: ["kelvin"], kelvin: ["color"] };

let requests = {}; // entity_id -> { kind: { value, until, begin } }
let version = 0;
const listeners = new Set();
function notify() {
  version++;
  listeners.forEach((f) => f());
  schedule();
}
export const subscribe = (f) => (listeners.add(f), () => listeners.delete(f));
export const getVersion = () => version;

// Let go of the requested state when the waiting time is over.
let timer = null;
function schedule() {
  clearTimeout(timer);
  const first = Math.min(Infinity, ...Object.values(requests).flatMap((s) => Object.values(s).map((g) => g.until)));
  if (first !== Infinity) timer = setTimeout(expire, Math.max(0, first - Date.now()) + 20);
}
function expire() {
  const now = Date.now();
  let anyExpired = false;
  for (const [id, kinds] of Object.entries(requests)) {
    for (const [kind, g] of Object.entries(kinds)) {
      if (g.until <= now) {
        delete kinds[kind];
        anyExpired = true;
      }
    }
    if (!Object.keys(kinds).length) delete requests[id];
  }
  if (anyExpired) {
    requests = { ...requests };
    notify();
  } else schedule();
}

// A new command: shown as "pending" from now on.
export function expectState(entityId, kind, value) {
  const now = Date.now();
  const current = { ...(requests[entityId] ?? {}) };
  for (const s of REPLACES[kind] ?? []) delete current[s];
  current[kind] = { value, begin: now, until: now + (WAIT[domainOf(entityId)] ?? WAIT_DEFAULT) };
  requests = { ...requests, [entityId]: current };
  notify();
}

// Let go of the command (when Home Assistant returned an error, for example).
export function forget(entityId, kind) {
  if (!requests[entityId]?.[kind]) return;
  const { [kind]: _removed, ...rest } = requests[entityId];
  const { [entityId]: _dropped, ...others } = requests;
  requests = Object.keys(rest).length ? { ...others, [entityId]: rest } : others;
  notify();
}

// On every new state from Home Assistant: let go of what has been reached.
export function settle(states) {
  const now = Date.now();
  let anyReached = false;
  const next = {};
  for (const [id, kinds] of Object.entries(requests)) {
    const e = states?.[id];
    const remaining = {};
    for (const [kind, g] of Object.entries(kinds)) {
      if (!e || e.state === "unavailable" || REACHED[kind](e, g.value)) {
        anyReached = true;
        continue;
      }
      // Is the cover still moving? Then be patient a little longer.
      if (kind === "position" && (e.state === "opening" || e.state === "closing")) {
        const until = Math.min(g.begin + MAX_WAIT, Math.max(g.until, now + AFTER_MOVING));
        if (until !== g.until) {
          remaining[kind] = { ...g, until };
          continue;
        }
      }
      remaining[kind] = g;
    }
    if (Object.keys(remaining).length) next[id] = remaining;
  }
  if (anyReached) {
    requests = next;
    notify();
  } else {
    requests = next;
    schedule();
  }
}

// hass, with what is still pending on each entity involved: entity._requested = { on: true }.
// state and attributes are left untouched: they always come straight from Home Assistant.
export function withRequested(hass) {
  if (!hass?.states || !Object.keys(requests).length) return hass;
  const states = { ...hass.states };
  for (const [id, kinds] of Object.entries(requests)) {
    const real = hass.states[id];
    if (!real) continue;
    const open = Object.entries(kinds).filter(([kind, g]) => !REACHED[kind](real, g.value));
    if (open.length) states[id] = { ...real, _requested: Object.fromEntries(open.map(([s, g]) => [s, g.value])) };
  }
  return { ...hass, states };
}
