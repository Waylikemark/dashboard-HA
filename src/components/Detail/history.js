// What the detail sheet shows besides the controls: history, activity, details. Which of it fits depends on the entity.
// History comes from Home Assistant (websocket `history/history_during_period` and `logbook/get_events`). If that
// fails we show nothing made up, only that it is unavailable.
import { domainOf, kindOf } from "../../hass/selectors.js";

// ---- What fits this entity? ----
const NO_HISTORY = new Set(["weather", "sun", "calendar", "update", "todo", "event", "image"]);
const numeric = (e) => e.attributes.unit_of_measurement != null || e.attributes.state_class != null;

// "graph" for numbers, "climate" for a thermostat (several lines in one graph), "timeline" for states (on/off, up/down...),
// null for what has no useful history.
export function historyKind(e) {
  const domain = domainOf(e.entity_id);
  if (domain === "climate") return "climate";
  if (kindOf(e.entity_id) === "action" || NO_HISTORY.has(domain) || e.attributes.device_class === "timestamp") return null;
  if (["sensor", "input_number", "number", "counter"].includes(domain) && numeric(e)) return "graph";
  return "timeline";
}
// The logbook leaves out measurements, so for those there is no activity either.
export const hasActivity = (e) => historyKind(e) !== "graph" && !NO_HISTORY.has(domainOf(e.entity_id)) && e.attributes.device_class !== "timestamp";

// ---- Reading the answers of Home Assistant ----
// Times are seconds (sometimes milliseconds) since 1970; we always use milliseconds.
const ms = (t) => (t > 1e11 ? t : t * 1000);

// [{ t, s }] sorted, with the first point moved to the start of the period.
export function parseHistory(raw, start) {
  const list = (Array.isArray(raw) ? raw : []).map((p) => ({ t: ms(p.lc ?? p.lu ?? p.last_changed ?? 0), s: String(p.s ?? p.state) })).filter((p) => p.t > 0);
  list.sort((a, b) => a.t - b.t);
  return list.map((p, i) => (i === 0 && p.t < start ? { ...p, t: start } : p));
}

// Stretches of the same state: [{ state, from, to }] from `start` to `end`.
export function timeline(points, start, end) {
  const out = [];
  const ordered = points.filter((p) => Number.isFinite(p.t)).slice().sort((a, b) => a.t - b.t);
  if (!ordered.length) return out;
  const previous = ordered.filter((p) => p.t <= start).at(-1);
  const active = [
    ...(previous ? [{ ...previous, t: start }] : []),
    ...ordered.filter((p) => p.t > start && p.t < end),
  ];
  const append = (state, from, to) => {
    if (to <= from) return;
    if (out.at(-1)?.state === state) out.at(-1).to = to;
    else out.push({ state, from, to });
  };
  if (!active.length) append(null, start, end);
  else {
    if (active[0].t > start) append(null, start, active[0].t);
    active.forEach((p, i) => append(p.s, Math.max(p.t, start), Math.min(active[i + 1]?.t ?? end, end)));
  }
  return out;
}

// How much of the time was every state? [{ state, share }] largest first. Shares add up to 1.
export function shares(segments) {
  const total = segments.reduce((sum, s) => sum + (s.to - s.from), 0);
  if (!total) return [];
  const by = new Map();
  for (const s of segments) by.set(s.state, (by.get(s.state) ?? 0) + (s.to - s.from));
  return [...by].map(([state, time]) => ({ state, share: time / total })).sort((a, b) => b.share - a.share);
}

export const numbers = (points) => points.map((p) => ({ t: p.t, v: parseFloat(p.s) })).filter((p) => Number.isFinite(p.v));

// Fewer points for a small screen, like the history of Home Assistant: the time is cut into `n` pieces, and of every piece the lowest,
// the highest and the last value stay, at the moment they were reported. So a short peak never disappears and nothing is averaged.
export function thin(series, n = 90) {
  if (series.length <= n) return series;
  const start = series[0].t, step = (series.at(-1).t - start) / n || 1;
  const pieces = new Map();
  for (const p of series) {
    const i = Math.min(n - 1, Math.floor((p.t - start) / step));
    const piece = pieces.get(i);
    if (!piece) pieces.set(i, { low: p, high: p, last: p });
    else {
      if (p.v < piece.low.v) piece.low = p;
      if (p.v > piece.high.v) piece.high = p;
      piece.last = p;
    }
  }
  return [...pieces.values()].flatMap(({ low, high, last }) => [...new Set([low, high, last])].sort((a, b) => a.t - b.t));
}

// The line as an SVG path. A value holds until the next report, so the line stays level and only then goes to the new value: with a soft
// bend of at most `bend` wide that starts at the report and never goes past either value. x and y turn a time and a value into a place.
export function linePath(points, x, y, bend = 7) {
  const f = (n) => n.toFixed(1);
  let d = `M${f(x(points[0].t))},${f(y(points[0].v))}`;
  for (let i = 1; i < points.length; i++) {
    const from = x(points[i].t), y0 = y(points[i - 1].v), y1 = y(points[i].v);
    const room = i + 1 < points.length ? x(points[i + 1].t) - from : 0;
    const width = Math.min(bend, room);
    d += ` H${f(from)}`;
    if (y0 === y1) continue;
    d += width < 0.05 ? ` V${f(y1)}` : ` C${f(from + width / 2)},${f(y0)} ${f(from + width / 2)},${f(y1)} ${f(from + width)},${f(y1)}`;
  }
  return d;
}

// The line of a small graph (in a tile): [[{ t, v }]], one list per stretch in which the entity really reported numbers. A gap (unavailable)
// stays a gap. A value holds until something else was reported, so the last one runs on to `end`. Long lists are thinned out (see thin) in about `n` pieces.
export function trendRuns(points, start, end, n = 60) {
  const runs = [];
  let run = null;
  const before = points.filter((p) => p.t <= start).at(-1);
  for (const p of [...(before ? [{ ...before, t: start }] : []), ...points.filter((p) => p.t > start && p.t <= end)]) {
    const v = Number.parseFloat(p.s);
    if (Number.isFinite(v)) {
      if (!run) runs.push((run = []));
      run.push({ t: p.t, v });
    } else if (run) {
      run.push({ t: p.t, v: run.at(-1).v });
      run = null;
    }
  }
  if (run && run.at(-1).t < end) run.push({ t: end, v: run.at(-1).v });
  const total = runs.reduce((sum, r) => sum + r.length, 0);
  // Keep the first and last point as they are: that is where the line starts and what it is now.
  return runs.map((r) => (r.length < 4 ? r : [r[0], ...thin(r.slice(1, -1), Math.max(2, Math.round((n * r.length) / total))), r.at(-1)]));
}

export function stats(series) {
  if (!series.length) return null;
  let min = Infinity, max = -Infinity;
  for (const { v } of series) {
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  return { min, max };
}

// The average over time, as in the statistics of Home Assistant: every value counts for as long as it was the last one reported, not once
// per report. points: [{ t, v }] sorted; v null = nothing known from then on (unavailable), and that time does not count.
export function average(points, end) {
  let sum = 0, time = 0;
  points.forEach(({ t, v }, i) => {
    const lasted = Math.min(points[i + 1]?.t ?? end, end) - t;
    if (!Number.isFinite(v) || lasted <= 0) return;
    sum += v * lasted;
    time += lasted;
  });
  return time ? sum / time : null;
}
// Home Assistant itself says which sensors are a meter (kWh, gas, water): it only goes up, so an average says nothing. The same for a
// direction in degrees, where 359° and 1° are next to each other.
export const hasAverage = (e) => !["total", "total_increasing", "measurement_angle"].includes(e.attributes.state_class);

// The row says that an automation or script ran, in fixed English words of Home Assistant.
const isRun = (x) => x.state == null && ((x.domain === "script" && x.message === "started") || (x.domain === "automation" && /^triggered( by |$)/.test(x.message ?? "")));

// Logbook: newest first, only what has a time. cause: who or what did it, as reported (cause.js puts it into words).
export function activityRows(raw, limit = 15) {
  return (Array.isArray(raw) ? raw : [])
    .map((x) => ({
      t: ms(x.when ?? 0),
      state: x.state ?? null,
      message: x.message == null ? null : isRun(x) ? "Gestart" : String(x.message),
      cause: { user: x.context_user_id, event: x.context_event_type, entity: x.context_entity_id, name: x.context_name, state: x.context_state, source: x.context_source ?? (isRun(x) ? x.source : undefined) },
      execution: ["script", "scene", "button", "input_button"].includes(x.domain) || ["call_service", "service_call"].includes(x.event_type),
    }))
    .filter((x) => x.t > 0)
    .sort((a, b) => b.t - a.t)
    .slice(0, limit);
}

// ---- What was it at a moment? (for the overlay when you drag over a graph) ----
// The last record at or before `t`, from a list sorted by time. Null before the first one: then nothing was reported yet. Nothing is
// guessed or drawn between two records; "the value at that moment" is the last thing Home Assistant reported before it.
export function at(list, t) {
  let lo = 0, hi = list.length - 1, found = null;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].t <= t) { found = list[mid]; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}

// The stretch of a timeline that contains `t` (the end of the last stretch counts as part of it).
export const segmentAt = (segments, t) => segments.find((s) => t >= s.from && t < s.to) ?? (t >= (segments.at(-1)?.to ?? Infinity) ? segments.at(-1) : null) ?? null;

// ---- Thermostat: measured temperature, set temperature, when it was heating ----
const num = (v) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

// The period moves on while you look: from `start`, beginning with what was the case at that moment.
export function since(points, start) {
  const before = points.filter((p) => p.t <= start).at(-1);
  return [...(before ? [{ ...before, t: start }] : []), ...points.filter((p) => p.t > start)];
}

// The state of now as a point of the history, to add to what was loaded. Same form as parseHistory or (climate) parseClimate gives.
export function pointOf(e, climate) {
  const t = Date.parse(e.last_updated ?? e.last_changed);
  if (!Number.isFinite(t)) return null;
  return climate ? climatePoint(t, e.state, e.attributes) : { t, s: String(e.state) };
}
function climatePoint(t, state, known) {
  const unavailable = state === "unavailable" || state === "unknown";
  return {
    t, state,
    current: unavailable ? null : num(known.current_temperature),
    target: unavailable ? null : num(known.temperature),
    action: unavailable ? null : known.hvac_action ?? null,
  };
}

// [{ t, state, current, target, action }] sorted. Here the time of the last update counts (`lu`), because most records are
// changes of an attribute while the state (heat) stays the same. A record without attributes keeps what was known before.
export function parseClimate(raw, start) {
  const list = (Array.isArray(raw) ? raw : [])
    .map((p) => ({ t: ms(p.lu ?? p.lc ?? p.last_updated ?? 0), state: String(p.s ?? p.state), a: p.a ?? p.attributes ?? null }))
    .filter((p) => p.t > 0)
    .sort((a, b) => a.t - b.t);
  let known = {};
  return list.map((p, i) => {
    if (p.a) known = p.a;
    return climatePoint(i === 0 && p.t < start ? start : p.t, p.state, known);
  });
}

// What the graph draws: two lines (the set temperature as steps) and the stretches of heating and cooling.
export function climateSeries(points, start, end) {
  const inside = points.filter((p) => p.t <= end);
  const unavailable = (p) => p.state === "unavailable" || p.state === "unknown";
  const current = inside.map((p) => ({ t: p.t, v: unavailable(p) ? null : p.current }));
  const last = inside.at(-1);
  if (last && !unavailable(last) && last.current != null && last.t < end) {
    current.push({ t: end, v: last.current, projected: true });
  }
  const target = [];
  for (const p of inside) {
    const value = unavailable(p) ? null : p.target;
    const last = target.at(-1);
    if (value == null) {
      if (last?.v != null) target.push({ t: p.t, v: null });
      continue;
    }
    if (last && last.v === value) continue; // only changes: the step line needs nothing else
    target.push({ t: p.t, v: value });
  }
  const stretches = (action) => {
    const out = [];
    inside.forEach((p, i) => {
      if (unavailable(p) || p.action !== action) return;
      const from = Math.max(p.t, start), to = Math.min(inside[i + 1]?.t ?? end, end);
      if (to <= from) return;
      if (out.at(-1)?.to === from) out.at(-1).to = to;
      else out.push({ from, to });
    });
    return out;
  };
  return {
    current,
    target,
    heating: stretches("heating"),
    cooling: stretches("cooling"),
    reportsAction: inside.some((p) => !unavailable(p) && p.action != null),
  };
}

// ---- Colour of a state ----
const GREEN = /^(up|online|ok|connected|home|running|available|locked|armed_.*)$/;
const RED = /^(down|offline|problem|error|unlocked|triggered|disconnected)$/;
const ORANGE = /^(pending|warning|heating|heat|opening|closing|paused)$/;
const GRAY = /^(off|closed|idle|standby|docked|not_home|unknown|none|stopped|disarmed|cleaning_done)$/;
const SPARE = ["purple", "teal", "pink", "indigo", "orange"];
export function tone(state, domain) {
  if (state == null) return "label-3";
  if (state === "unavailable") return "label-3";
  if (GREEN.test(state)) return "green";
  if (RED.test(state)) return "red";
  if (state === "maintenance" || state === "cool" || state === "cooling") return "blue";
  if (ORANGE.test(state)) return "orange";
  if (GRAY.test(state)) return "gray";
  if (state === "on" || state === "open" || state === "playing") return domain === "light" ? "yellow" : "blue";
  return SPARE[[...state].reduce((a, c) => a + c.charCodeAt(0), 0) % SPARE.length];
}

// ---- Fetching ----
const attempt = async (hass, msg) => {
  if (typeof hass.callWS !== "function") throw new Error("no websocket");
  return hass.callWS(msg);
};

export async function fetchHistory(hass, entityId, start, end) {
  const raw = await attempt(hass, {
    type: "history/history_during_period", start_time: new Date(start).toISOString(), end_time: new Date(end).toISOString(),
    entity_ids: [entityId], include_start_time_state: true, significant_changes_only: false, minimal_response: true, no_attributes: true,
  });
  return parseHistory(raw?.[entityId], start);
}

// A thermostat needs its attributes; the temperatures are attributes, not states. That is more data than a plain history.
export async function fetchClimate(hass, entityId, start, end) {
  const raw = await attempt(hass, {
    type: "history/history_during_period", start_time: new Date(start).toISOString(), end_time: new Date(end).toISOString(),
    entity_ids: [entityId], include_start_time_state: true, significant_changes_only: false, minimal_response: false, no_attributes: false,
  });
  return parseClimate(raw?.[entityId], start);
}

export async function fetchActivity(hass, entityId, start, end) {
  const raw = await attempt(hass, { type: "logbook/get_events", start_time: new Date(start).toISOString(), end_time: new Date(end).toISOString(), entity_ids: [entityId] });
  return activityRows(raw);
}
