// Which page Home Assistant opens with. Home Assistant stores that itself under the key "core":
// per user (userData) and for everyone (systemData). On opening, the user's own choice comes first,
// then the one for everyone, and otherwise Home. The menus of Home Assistant do not offer
// a custom panel like this one, but the setting accepts it.
//
// An administrator can only write the setting for everyone, never the one of another account. So an administrator
// stores a wish in our own settings (all.start, see views.js), and the account carries it out for itself:
// everyone opens with this dashboard, sees the wish, and makes the Home Assistant dashboard its own start page.
import { useEffect, useRef } from "react";
import { useSettings } from "./store.js";

const CORE_KEY = "core";
const OWN_KEY = "calm_dashboard"; // user data: { start } = the last wish this account carried out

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

// Carries out the wish for the account that is logged in. wish: path of a Home Assistant dashboard, null = this dashboard.
// Each wish only once, so whoever picks something else in the profile afterwards keeps that.
// Returns the path to go to, or null when there is nothing to do.
export async function carryOutStart(hass, ourPath, wish) {
  const { value: own } = await hass.callWS({ type: "frontend/get_user_data", key: OWN_KEY });
  const done = own?.start ?? null;
  if (done === wish) return null;
  if (wish && !hass.panels?.[wish]) return null; // removed, or not allowed for this account: stay here
  if (wish) await setDefaultPanel(hass, "user", wish);
  else {
    const { value: core } = await hass.callWS({ type: "frontend/get_user_data", key: CORE_KEY });
    if (core?.default_panel === done) await setDefaultPanel(hass, "user", ourPath);
  }
  await hass.callWS({ type: "frontend/set_user_data", key: OWN_KEY, value: { ...own, start: wish } });
  return wish;
}

// Once at the top of the app. onLeave(path): go to that dashboard of Home Assistant.
export function useStartPage(hass, ourPath, onLeave) {
  const { all, status } = useSettings();
  const userId = hass.user?.id;
  const wish = all.start[userId] ?? null;
  const latest = useRef();
  latest.current = { hass, onLeave };
  useEffect(() => {
    if (!userId || status !== "ready") return; // only on what Home Assistant reported, never on the copy on the device
    let current = true;
    carryOutStart(latest.current.hass, ourPath, wish)
      .then((path) => current && path && latest.current.onLeave(path))
      .catch((err) => console.error("Setting the start page failed", err));
    return () => {
      current = false;
    };
  }, [hass.connection, userId, status === "ready", wish, ourPath]);
}
