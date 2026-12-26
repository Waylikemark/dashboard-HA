import { useEffect, useSyncExternalStore } from "react";
import { isBadge, isSubtitleItem } from "./header.js";

// The settings are stored in Home Assistant itself ("frontend system data", since HA 2025.12):
// everyone in the house reads them, only administrators may change them.
// The old name of this dashboard. Never change it: every layout is stored under it.
export const STORAGE_KEY = "calm_dashboard";

const list = (v) => (Array.isArray(v) ? v : []);
const hasId = (x) => x && typeof x.id === "string";

// A tile is one entity, or a bundle with members. Between the tiles of a group there can be titles: { id, heading, sub? }.
const isTile = (x) => hasId(x) && typeof x.entity === "string";
function sanitizeTile(x) {
  if (hasId(x) && Array.isArray(x.members)) return { ...x, members: x.members.filter(isTile) };
  if (hasId(x) && typeof x.heading === "string") return { id: x.id, heading: x.heading, ...(x.sub === true && { sub: true }) };
  if (hasId(x) && typeof x.f1 === "string") return x; // a block with F1 data, see f1/blocks.js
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
      graphLabels: o?.appearance?.graphLabels !== false, // values and times along the graphs in the detail sheet
    },
  };
}

// The settings hold several views (layouts): the first one is the default, everyone else follows
// "assign" (HA user id -> view id). "start" (HA user id -> path) is for accounts that should open with a
// dashboard of Home Assistant instead of this one (see defaultPanel.js). Storage from before views existed (one layout in the root)
// becomes the first view, so nothing is lost.
export const DEFAULT_VIEW_ID = "standard";
export const DEFAULT_VIEW_NAME = "Standaard";

export function sanitizeAll(o) {
  const seen = new Set();
  const views = (Array.isArray(o?.views) ? o.views : [])
    .filter((v) => hasId(v) && !seen.has(v.id) && seen.add(v.id))
    .map((v) => ({ ...sanitize(v), id: v.id, name: String(v.name ?? "").trim() || "Weergave" }));
  if (!views.length) {
    views.push({ ...sanitize(Array.isArray(o?.views) ? {} : o), id: DEFAULT_VIEW_ID, name: DEFAULT_VIEW_NAME });
  }
  const given = o?.assign && typeof o.assign === "object" && !Array.isArray(o.assign) ? o.assign : {};
  const assign = Object.fromEntries(
    Object.entries(given).filter(([user, id]) => typeof id === "string" && views.some((v) => v.id === id) && user)
  );
  const start = Object.fromEntries(
    Object.entries(o?.start && typeof o.start === "object" && !Array.isArray(o.start) ? o.start : {})
      .filter(([user, path]) => user && path && typeof path === "string")
  );
  return { views, assign, start };
}

// Which view is shown: a preview (this session only) first, then the one assigned to this user,
// otherwise the first. "hint" is the last known choice on this device, used until we know the user.
export function pickViewId(all, { userId = null, preview = null, hint = null } = {}) {
  const exists = (id) => all.views.some((v) => v.id === id);
  if (preview && exists(preview)) return preview;
  const mine = userId ? all.assign[userId] : hint;
  return mine && exists(mine) ? mine : all.views[0].id;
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
function writeCache(all, viewId) {
  try {
    localStorage.setItem(CACHE, JSON.stringify({ ...all, viewId }));
  } catch {
    /* no storage available: then opening just takes a moment longer */
  }
}

// state.all: every view and who sees which. state.values: the view that is shown (same shape as
// before views existed, plus id and name), so the rest of the app just reads "the settings".
// status: "loading" | "ready" | "too-old" (HA older than 2025.12) | "error"
// known: there are settings to show (from Home Assistant or from the device). loaded: they came from Home Assistant, so they can be changed.
function derive(s) {
  const viewId = pickViewId(s.all, s);
  return { ...s, viewId, values: s.all.views.find((v) => v.id === viewId) };
}
const cache = readCache();
let state = derive({
  all: sanitizeAll(cache), userId: null, preview: null, hint: typeof cache?.viewId === "string" ? cache.viewId : null,
  status: "loading", error: null, known: cache !== null, loaded: false,
});
const listeners = new Set();
function patch(part) {
  state = derive({ ...state, ...part });
  listeners.forEach((f) => f());
}
const subscribe = (f) => (listeners.add(f), () => listeners.delete(f));

// For plain functions (selectors): the settings of the view that is shown.
export const settings = () => state.values;
// All views and the assignments (for the views screens and the back-up).
export const allSettings = () => state.all;

// For components: renders again as soon as the settings change.
export const useSettings = () => useSyncExternalStore(subscribe, () => state, () => state);

// Look at another view for now (to edit it); a new session shows your own view again. null = back to your own.
export const setPreview = (id) => patch({ preview: id });

// Who is looking (the id of the Home Assistant account): decides which view is shown.
export const setUserId = (userId) => userId !== state.userId && patch({ userId });

const isTooOld = (err) => err?.code === "unknown_command";

// Once at the top of the app: listens for changes in Home Assistant,
// so a change on your phone is visible on the tablet right away.
export function useSettingsSync(hass) {
  const connection = hass?.connection;
  const userId = hass?.user?.id ?? null;
  useEffect(() => {
    setUserId(userId);
  }, [userId]);
  useEffect(() => (connection ? followSettings(connection) : undefined), [connection]);
}

const NO_ANSWER_MS = 3000;
const RETRY_MS = 10_000;

// Receives the settings now and after every change, until the returned function is called. Keeps trying if Home Assistant refuses.
export function followSettings(connection) {
  let stop, retry;
  let cancelled = false;
  patch({ loaded: false, status: "loading", error: null });
  const subscribeNow = () =>
    connection
      .subscribeMessage((ev) => {
        if (cancelled) return;
        const all = sanitizeAll(ev?.value);
        patch({ all, status: "ready", error: null, known: true, loaded: true });
        writeCache(all, state.viewId);
      }, {
        type: "frontend/subscribe_system_data",
        key: STORAGE_KEY,
      })
      .then((unsub) => (cancelled ? unsub() : (stop = unsub)))
      .catch((err) => {
        if (cancelled) return;
        console.warn("Loading settings failed", err);
        patch({ status: isTooOld(err) ? "too-old" : "error", error: err?.message ?? String(err), known: true });
        if (!isTooOld(err)) retry = setTimeout(subscribeNow, RETRY_MS);
      });
  subscribeNow();
  // No answer? Then show what we know anyway. Changing it has to wait, see saveAll.
  const timer = setTimeout(() => {
    if (state.status === "loading") patch({ status: "error", error: "geen antwoord van Home Assistant", known: true });
  }, NO_ANSWER_MS);
  return () => {
    cancelled = true;
    clearTimeout(timer);
    clearTimeout(retry);
    stop?.();
  };
}

// Changes everything at once (views, assignments) and stores it in Home Assistant.
// update: function that receives all settings and returns the new ones.
// Not before they were loaded: until then we only have the copy on this device (perhaps old) or nothing at all, and saving that would
// overwrite the real layout of everyone in the house.
export async function saveAll(hass, update) {
  if (!state.loaded) return console.warn("Not saved: the settings have not been loaded yet");
  const previous = state.all;
  const next = sanitizeAll(update(structuredClone(previous)));
  patch({ all: next }); // show right away, do not wait for Home Assistant
  try {
    await hass.callWS({ type: "frontend/set_system_data", key: STORAGE_KEY, value: next });
    patch({ status: "ready", error: null });
  } catch (err) {
    console.error("Saving settings failed", err);
    patch({ all: previous, status: isTooOld(err) ? "too-old" : "error", error: err?.message ?? String(err) });
  }
}

// Changes one or more settings of the view that is shown.
// update: function that receives the current values and returns the new ones.
export function save(hass, update) {
  const id = state.viewId;
  return saveAll(hass, (all) => ({
    ...all,
    views: all.views.map((v) => (v.id === id ? { ...sanitize(update(v)), id: v.id, name: v.name } : v)),
  }));
}

// Back to the defaults: the view that is shown starts empty again (the other views stay).
export const resetSettings = (hass) => save(hass, () => ({}));
