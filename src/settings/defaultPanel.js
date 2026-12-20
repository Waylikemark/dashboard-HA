// Which page Home Assistant opens with. Home Assistant stores that itself under the key "core":
// per user (userData) and for everyone (systemData). On opening, the user's own choice comes first,
// then the one for everyone, and otherwise Home. The menus of Home Assistant do not offer
// a custom panel like this one, but the setting accepts it.
const CORE_KEY = "core";

export const isDefaultPanel = (hass, path, forEveryone) =>
  (forEveryone ? hass.systemData : hass.userData)?.default_panel === path;

export function setDefaultPanel(hass, path, forEveryone, on) {
  const { default_panel: _removed, ...rest } = (forEveryone ? hass.systemData : hass.userData) ?? {};
  return hass.callWS({
    type: forEveryone ? "frontend/set_system_data" : "frontend/set_user_data",
    key: CORE_KEY,
    value: on ? { ...rest, default_panel: path } : rest,
  });
}
