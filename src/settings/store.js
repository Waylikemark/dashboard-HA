import { useEffect, useSyncExternalStore } from "react";
import { isBadge, isSubtitleItem } from "./header.js";

// The settings are stored in Home Assistant itself ("frontend system data", since HA 2025.12):
// everyone in the house reads them, only administrators may change them.
const STORAGE_KEY = "calm_dashboard";

const list = (v) => (Array.isArray(v) ? v : []);
const hasId = (x) => x && typeof x.id === "string";

// A tile is one entity, or a bundle with members.
const isTile = (x) => hasId(x) && typeof x.entity === "string";
function sanitizeTile(x) {
  if (hasId(x) && Array.isArray(x.members)) return { ...x, members: x.members.filter(isTile) };
  return isTile(x) ? x : null;
}

// Clean up stored values. Anything missing or unknown is dropped, so older or
// damaged storage can never make the dashboard crash.
export function sanitize(o) {
  const tabs = list(o?.tabs).filter(hasId).map((t) => ({
    ...t,
    name: String(t.name ?? ""),
    groups: list(t.groups).filter(hasId).map((g) => ({
      ...g,
      name: String(g.name ?? ""),
      tiles: list(g.tiles).map(sanitizeTile).filter(Boolean),
    })),
    // undefined = not chosen yet (see header.js); an array, also an empty one, is the choice
    subtitle: Array.isArray(t.subtitle) ? t.subtitle.filter(isSubtitleItem) : undefined,
    badges: Array.isArray(t.badges) ? t.badges.filter(isBadge) : undefined,
  }));
  return {
    tabs: tabs.length ? tabs : null, // null = the default layout (defaultLayout.js)
    weather: typeof o?.weather === "string" ? o.weather : null, // null = the first one available
    hiddenPeople: list(o?.hiddenPeople),
    appearance: {
      mode: ["light", "dark"].includes(o?.appearance?.mode) ? o.appearance.mode : "auto",
      background: typeof o?.appearance?.background === "string" ? o.appearance.background : "tab",
      glass: o?.appearance?.glass !== false, // liquid glass on the tab bar
    },
  };
}

// Also keep the last known settings on the device, so the dashboard looks right
// immediately on opening instead of briefly showing the defaults.
const CACHE = "calm-dashboard-settings";
function readCache() {
  try {
    const v = localStorage.getItem(CACHE);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}
function writeCache(values) {
  try {
    localStorage.setItem(CACHE, JSON.stringify(values));
  } catch {
    /* no storage available: then opening just takes a moment longer */
  }
}

// status: "loading" | "ready" | "too-old" (HA older than 2025.12) | "error"
// known: there are settings to show (from Home Assistant or from the device).
const cache = readCache();
let state = { values: sanitize(cache), status: "loading", error: null, known: cache !== null };
const listeners = new Set();
function patch(part) {
  state = { ...state, ...part };
  listeners.forEach((f) => f());
}
const subscribe = (f) => (listeners.add(f), () => listeners.delete(f));

// For plain functions (selectors): the current settings.
export const settings = () => state.values;

// For components: renders again as soon as the settings change.
export const useSettings = () => useSyncExternalStore(subscribe, () => state, () => state);

const isTooOld = (err) => err?.code === "unknown_command";

// Once at the top of the app: listens for changes in Home Assistant,
// so a change on your phone is visible on the tablet right away.
export function useSettingsSync(hass) {
  const connection = hass?.connection;
  useEffect(() => {
    if (!connection) return;
    let stop;
    let cancelled = false;
    connection
      .subscribeMessage((ev) => {
        const values = sanitize(ev?.value);
        writeCache(values);
        patch({ values, status: "ready", error: null, known: true });
      }, {
        type: "frontend/subscribe_system_data",
        key: STORAGE_KEY,
      })
      .then((unsub) => (cancelled ? unsub() : (stop = unsub)))
      .catch((err) => {
        console.warn("Loading settings failed", err);
        patch({ status: isTooOld(err) ? "too-old" : "error", error: err?.message ?? String(err), known: true });
      });
    // No answer? Then show the defaults after 3 seconds anyway.
    const timer = setTimeout(() => {
      if (state.status === "loading") patch({ status: "error", error: "geen antwoord van Home Assistant", known: true });
    }, 3000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      stop?.();
    };
  }, [connection]);
}

// Changes one or more settings and stores them in Home Assistant.
// update: function that receives the current values and returns the new ones.
export async function save(hass, update) {
  const previous = state.values;
  const next = sanitize(update(structuredClone(previous)));
  patch({ values: next }); // show right away, do not wait for Home Assistant
  try {
    await hass.callWS({ type: "frontend/set_system_data", key: STORAGE_KEY, value: next });
    patch({ status: "ready", error: null });
  } catch (err) {
    console.error("Saving settings failed", err);
    patch({ values: previous, status: isTooOld(err) ? "too-old" : "error", error: err?.message ?? String(err) });
  }
}

// Back to the defaults (clears the storage in Home Assistant).
export const resetSettings = (hass) => save(hass, () => ({}));
