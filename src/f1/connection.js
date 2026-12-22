import { useMemo, useSyncExternalStore } from "react";
import { useHass } from "../hass/HassContext.jsx";
import { DOMAIN, PROTOCOL, fits } from "./contract.js";

// The data of F1 Sensor, per dataset one subscription shared by all blocks. What you get:
//   { status, reason, data }   data = the attributes of the dataset, or null
// status is what F1 Sensor reports (contract.js), plus:
//   "missing" = F1 Sensor (or a version with this connection) is not there, "changed" = it answers in a form we do not know.
const LOADING = { status: "loading", reason: null, data: null };
export const RETRY_MS = 15_000; // after Home Assistant or F1 Sensor restarted, it can take a while before it answers

const stores = new WeakMap(); // connection -> Map(dataset -> store)

const failure = (error) =>
  error?.code === "unknown_command" ? "missing"
    : ["unsupported_dataset", "invalid_format"].includes(error?.code) ? "changed"
    : "unavailable";

export function openDataset(connection, callWS, dataset) {
  let value = LOADING;
  const listeners = new Set();
  let run = 0; // every (re)start gets a number: answers for an earlier one are ignored
  let stop = null, timer = null;

  const show = (next) => {
    value = next;
    listeners.forEach((l) => l());
  };
  const halt = () => {
    run += 1;
    clearTimeout(timer);
    Promise.resolve(stop?.()).catch(() => {}); // already gone after a reload: fine
    stop = null;
  };
  const retry = (status, reason = null) => {
    halt();
    show({ status, reason, data: null });
    timer = setTimeout(start, RETRY_MS);
  };

  async function start() {
    halt();
    const mine = run;
    try {
      const entries = await callWS({ type: `${DOMAIN}/entities` });
      if (mine !== run) return;
      const entry = Array.isArray(entries) ? entries.find((x) => x?.data_api) ?? entries[0] : null;
      if (!entry?.data_api) return retry("missing");
      if (entry.data_api.protocol_version !== PROTOCOL || !entry.data_api.supported?.includes(dataset)) return retry("changed");
      let generation = null, revision = -1;
      const unsubscribe = await connection.subscribeMessage(
        (m) => {
          if (mine !== run || m?.dataset !== dataset || m.entry_id !== entry.entry_id) return;
          if (m.protocol_version !== PROTOCOL) return retry("changed");
          if (m.status === "closed") return retry("unavailable", m.reason);
          if (m.generation === generation && m.revision <= revision) return; // older than what we have
          [generation, revision] = [m.generation, m.revision];
          const data = m.payload?.attributes ?? null;
          if (!fits(dataset, data)) return show({ status: "changed", reason: null, data: null });
          show({ status: m.status, reason: m.reason ?? null, data });
        },
        { type: `${DOMAIN}/data/subscribe`, entry_id: entry.entry_id, protocol_version: PROTOCOL, data_keys: [dataset] },
        { resubscribe: false } // we do that ourselves: after a restart F1 Sensor may not be ready yet
      );
      if (mine === run) stop = unsubscribe;
      else Promise.resolve(unsubscribe()).catch(() => {});
    } catch (error) {
      if (mine === run) retry(failure(error));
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

export function useF1(dataset) {
  const { hass } = useHass();
  const { connection, callWS } = hass;
  const store = useMemo(() => {
    if (!stores.has(connection)) stores.set(connection, new Map());
    const open = stores.get(connection);
    if (!open.has(dataset)) open.set(dataset, openDataset(connection, callWS, dataset));
    return open.get(dataset);
  }, [connection, dataset]);
  return useSyncExternalStore(store.subscribe, store.get);
}

// Why there is nothing to show, as text.
export function problemText({ status, reason, data }, empty) {
  if (status === "missing") return "F1 Sensor niet gevonden of te oud";
  if (status === "changed") return "Past niet bij deze versie van F1 Sensor";
  if (status === "blocked") return reason === "no_spoiler" ? "Verborgen: geen spoilers staat aan" : "Verborgen door F1 Sensor";
  if (data && Object.keys(data).length) return null;
  if (status === "loading") return "Laden…";
  return status === "ready" || status === "stale" ? empty : "Niet beschikbaar";
}
