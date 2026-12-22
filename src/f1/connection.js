import { useMemo, useSyncExternalStore } from "react";
import { useHass } from "../hass/HassContext.jsx";
import { DOMAIN, EVENTS, PROTOCOL, fits } from "./contract.js";

// The data of F1 Sensor, per source one subscription shared by all blocks. What you get:
//   { status, reason, state, data }   data = the attributes of the dataset (or the list of messages, the entities), or null
// status is what F1 Sensor reports (contract.js), plus:
//   "missing" = F1 Sensor (or a version with this connection) is not there, "changed" = it answers in a form we do not know.
// first: true until the first answer.
const LOADING = { status: "loading", reason: null, state: null, data: null, first: true };
export const RETRY_MS = 15_000; // after Home Assistant or F1 Sensor restarted, it can take a while before it answers

const failure = (error) =>
  error?.code === "unknown_command" ? "missing"
    : ["unsupported_dataset", "invalid_format"].includes(error?.code) ? "changed"
    : "unavailable";

// begin(entry, io) opens the subscriptions. io: subscribe(callback, message), show(value), retry(status, reason), and alive().
function openSource(connection, callWS, begin) {
  let value = LOADING;
  const listeners = new Set();
  let run = 0; // every (re)start gets a number: answers for an earlier one are ignored
  let stops = [], timer = null;

  const show = (next) => {
    value = { reason: null, state: null, data: null, ...next };
    listeners.forEach((l) => l());
  };
  const close = async (stop) => {
    try {
      await stop();
    } catch {
      /* already gone after a reload: fine */
    }
  };
  const halt = () => {
    run += 1;
    clearTimeout(timer);
    stops.forEach(close);
    stops = [];
  };
  const retry = (status, reason = null) => {
    halt();
    show({ status, reason });
    timer = setTimeout(start, RETRY_MS);
  };

  async function start() {
    halt();
    const mine = run;
    const alive = () => mine === run;
    const io = {
      alive,
      show: (next) => alive() && show(next),
      retry: (...why) => alive() && retry(...why),
      callWS,
      async subscribe(callback, message) {
        // resubscribe: we do that ourselves, because after a restart F1 Sensor may not be ready yet
        const stop = await connection.subscribeMessage((m) => alive() && callback(m), message, { resubscribe: false });
        if (alive()) stops.push(stop);
        else close(stop);
      },
    };
    try {
      const entries = await callWS({ type: `${DOMAIN}/entities` });
      if (!alive()) return;
      const entry = Array.isArray(entries) ? entries.find((x) => x?.data_api) ?? entries[0] : null;
      if (!entry?.data_api) return retry("missing");
      if (entry.data_api.protocol_version !== PROTOCOL) return retry("changed");
      await begin(entry, io);
    } catch (error) {
      if (alive()) retry(failure(error));
    }
  }

  return {
    get: () => value,
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        connection.addEventListener?.("ready", start); // the connection with Home Assistant was lost and is back
        start();
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size) return;
        connection.removeEventListener?.("ready", start);
        halt();
      };
    },
  };
}

export const openDataset = (connection, callWS, dataset) =>
  openSource(connection, callWS, (entry, io) => {
    if (!entry.data_api.supported?.includes(dataset)) return io.retry("changed");
    let generation = null, revision = -1;
    return io.subscribe(
      (m) => {
        if (m?.dataset !== dataset || m.entry_id !== entry.entry_id) return;
        if (m.protocol_version !== PROTOCOL) return io.retry("changed");
        if (m.status === "closed") return io.retry("unavailable", m.reason);
        if (m.generation === generation && m.revision <= revision) return; // older than what we have
        [generation, revision] = [m.generation, m.revision];
        const data = m.payload?.attributes ?? null;
        if (!fits(dataset, data)) return io.show({ status: "changed" });
        io.show({ status: m.status, reason: m.reason ?? null, state: m.payload?.state ?? null, data });
      },
      { type: `${DOMAIN}/data/subscribe`, entry_id: entry.entry_id, protocol_version: PROTOCOL, data_keys: [dataset] }
    );
  });

// The whole race control log of this session, newest first. The dataset "race_control" only has the last five messages.
const MAX_MESSAGES = 500;
export const openRaceControl = (connection, callWS) =>
  openSource(connection, callWS, async (entry, io) => {
    let items = [], cleared = 0;
    const add = (list) => {
      const known = new Set(items.map((x) => x.event_id));
      const fresh = list.filter((x) => x?.event_id && typeof x.message === "string" && !known.has(x.event_id));
      items = [...items, ...fresh].sort((a, b) => String(b.utc ?? "").localeCompare(String(a.utc ?? ""))).slice(0, MAX_MESSAGES);
      io.show({ status: "ready", data: items });
    };
    const listen = (event_type, callback) =>
      io.subscribe((m) => {
        if (m?.status === "closed") return io.retry("unavailable");
        if (m?.data?.entry_id === entry.entry_id) callback(m.data);
      }, { type: `${DOMAIN}/events/subscribe`, protocol_version: PROTOCOL, event_type, entry_id: entry.entry_id });
    await listen(EVENTS.message, (data) => add([data.log_item]));
    await listen(EVENTS.reset, () => ((cleared += 1), (items = []), add([])));
    // Listen first and ask for the log after that, so nothing gets lost in between. Cleared in the meantime? Then that answer is old.
    const before = cleared;
    const log = await io.callWS({ type: `${DOMAIN}/race_control_log/get`, entry_id: entry.entry_id });
    if (!io.alive()) return;
    if (log?.status === "blocked") return io.retry("blocked", "no_spoiler");
    if (!Array.isArray(log?.items)) return io.retry("changed");
    add(before === cleared ? log.items : []);
  });

// Which entity is which: { <key>: entity_id }, see ENTITIES in contract.js.
const openEntities = (connection, callWS) => openSource(connection, callWS, (entry, io) => io.show({ status: "ready", data: entry.entities ?? {} }));

const stores = new WeakMap(); // connection -> Map(source -> store)
const OFF = { get: () => LOADING, subscribe: () => () => {} };

// source: a dataset of contract.js, "race_control_log" or "entities". enabled false: ask nothing.
export function useF1(source, enabled = true) {
  const { hass } = useHass();
  const { connection, callWS } = hass;
  const store = useMemo(() => {
    if (!enabled || !connection) return OFF;
    if (!stores.has(connection)) stores.set(connection, new Map());
    const open = stores.get(connection);
    if (!open.has(source)) {
      const opener = { race_control_log: openRaceControl, entities: openEntities }[source] ?? openDataset;
      open.set(source, opener(connection, callWS, source));
    }
    return open.get(source);
  }, [connection, source, enabled]);
  return useSyncExternalStore(store.subscribe, store.get);
}

// Why there is nothing to show, as text. live: data that only exists during a session.
export function problemText({ status, reason, data, first }, empty, live = false) {
  if (status === "missing") return "F1 Sensor niet gevonden of te oud";
  if (status === "changed") return "Past niet bij deze versie van F1 Sensor";
  if (status === "blocked") return reason === "no_spoiler" ? "Verborgen: geen spoilers staat aan" : "Verborgen door F1 Sensor";
  if (data && Object.keys(data).length) return null;
  if (live && !first && (status === "loading" || reason === "source_inactive")) return "Alleen tijdens een sessie";
  if (status === "loading") return "Laden…";
  return status === "ready" || status === "stale" ? empty : "Niet beschikbaar";
}
