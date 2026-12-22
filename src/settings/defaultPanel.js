// Which page Home Assistant opens with. Home Assistant stores that itself under the key "core":
// per user (userData) and for everyone (systemData). On opening, the user's own choice comes first,
// then the one for everyone, and otherwise Home. The menus of Home Assistant do not offer
// a custom panel like this one, but the setting accepts it.
//
// An administrator can only write the setting for everyone, never the one of another account. So everyone opens with this
// dashboard, and for whom an administrator chose a dashboard of Home Assistant (all.start, see views.js), this dashboard goes there
// right away. Nothing is stored for the account itself: that could only be undone from that account.
import { useEffect } from "react";
import { STORAGE_KEY, sanitizeAll, useSettings } from "./store.js";

const CORE_KEY = "core";
const OWN_KEY = "calm_dashboard"; // user data: { start }, only left from version 1.7.0, see forgetOldStart

// The dashboards of Home Assistant that are not a "lovelace" panel (same list as in the profile page of Home Assistant).
const BUILT_IN = ["home", "light", "security", "climate", "energy", "maintenance"];

export const opensWithUs = (hass, path) => hass.systemData?.default_panel === path;

// Always start from what is stored now: this key also holds other settings of Home Assistant.
async function setDefaultPanel(hass, scope, path) {
  const { value } = await hass.callWS({ type: `frontend/get_${scope}_data`, key: CORE_KEY });
  await hass.callWS({ type: `frontend/set_${scope}_data`, key: CORE_KEY, value: { ...value, default_panel: path } });
}
export const openEveryoneWithUs = (hass, path) => setDefaultPanel(hass, "system", path);

// The dashboards of Home Assistant to choose from: [{ path, title, adminOnly }].
export function nativeDashboards(hass) {
  return Object.values(hass.panels ?? {})
    // "lovelace" without config is only there for old links and shows nothing of its own
    .filter((p) => p?.url_path && ((p.component_name === "lovelace" && p.config) || BUILT_IN.includes(p.url_path)))
    .map((p) => ({
      path: p.url_path,
      title: hass.localize?.(`panel.${p.title}`) || p.title || p.url_path,
      adminOnly: p.require_admin === true,
    }));
}

// --- Going to the right place ---

const segmentsOf = (path) => path.split("/").filter(Boolean);
// Where is this address? "" = this dashboard, "settings" = our settings, otherwise the page of Home Assistant.
// (In test mode this dashboard is at the root, without its own name in front.)
function placeOf(path, ourPath, panels) {
  const [first = "", ...rest] = segmentsOf(path);
  const [page] = first === ourPath ? rest : panels?.[first] ? [null] : [first];
  if (page === null) return first;
  return page === "settings" ? "settings" : "";
}

// Was Home Assistant opened with its start page or with this dashboard (launched), or did someone come here later, for example through the
// sidebar? This script only loads when this dashboard is shown for the first time, so the address Home Assistant was loaded with tells.
export function launchedAt(url, ourPath) {
  const [first, second] = segmentsOf(new URL(url, "http://ha").pathname);
  return !first || (first === ourPath && second !== "settings");
}

// The path to go to, or null to stay. wish and previous: path of a dashboard of Home Assistant, null = this dashboard;
// previous undefined = first time. at: the address shown now.
export function nextPlace({ wish, previous, launched, at, ourPath, panels }) {
  const target = wish ?? ourPath;
  if (!panels?.[target]) return null; // removed, or not allowed for this account
  const place = placeOf(at, ourPath, panels);
  if (place === "settings") return null; // an administrator at work stays there
  if (previous === undefined) return launched && wish && place === "" ? wish : null;
  // The choice changed while the screen is on: only move a screen that shows what was chosen before, not someone who is elsewhere.
  if (wish === previous || place !== (previous ?? "") || place === (wish ?? "")) return null;
  return target;
}

// Version 1.7.0 made the choice the start page of the account itself, which only that account can undo. Take that back once,
// unless the account has picked something else since.
export async function forgetOldStart(hass) {
  const { value: own } = await hass.callWS({ type: "frontend/get_user_data", key: OWN_KEY });
  if (!own?.start) return;
  const { value: core } = await hass.callWS({ type: "frontend/get_user_data", key: CORE_KEY });
  if (core?.default_panel === own.start) {
    const { default_panel: _old, ...rest } = core;
    await hass.callWS({ type: "frontend/set_user_data", key: CORE_KEY, value: rest });
  }
  const { start: _done, ...rest } = own;
  await hass.callWS({ type: "frontend/set_user_data", key: OWN_KEY, value: rest });
}

// One listener for as long as Home Assistant stays loaded, also after leaving this dashboard. That way a tablet that shows a dashboard
// of Home Assistant still notices that it should go back.
let listening = null; // the connection we listen on
let launch = null; // true until the first choice was dealt with
let latest = {}; // { hass, ourPath, go }

function listen() {
  const { connection } = latest.hass;
  if (listening === connection) return;
  listening = connection;
  let previous;
  connection
    .subscribeMessage((ev) => {
      const { hass, ourPath, go } = latest;
      const wish = sanitizeAll(ev?.value).start[hass.user?.id] ?? null;
      const path = nextPlace({ wish, previous, launched: launch, at: location.pathname, ourPath, panels: hass.panels });
      previous = wish;
      launch = false;
      if (path) go(path);
    }, { type: "frontend/subscribe_system_data", key: STORAGE_KEY })
    .catch((err) => {
      listening = null;
      launch = false;
      console.warn("Watching the start page failed", err);
    });
  forgetOldStart(latest.hass).catch((err) => console.warn("Cleaning up the old start page failed", err));
}

// Once at the top of the app. go(path): go to that page of Home Assistant. Returns true while we are about to leave,
// so this dashboard does not flash by first.
export function useStartPage(hass, ourPath, go) {
  const { all, status } = useSettings();
  launch ??= launchedAt(performance.getEntriesByType?.("navigation")[0]?.name ?? location.href, ourPath);
  latest = { hass, ourPath, go };
  useEffect(listen, [hass.connection]);
  const waiting = status === "loading" || status === "ready";
  return waiting && launch && Boolean(nextPlace({ wish: all.start[hass.user?.id] ?? null, launched: true, at: location.pathname, ourPath, panels: hass.panels }));
}
