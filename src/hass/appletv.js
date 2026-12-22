// Streaming box (Apple TV) next to its media player: the remote, the keyboard and the apps.
// Everything is found through public things (hass.states, hass.entities); if something is missing, the matching control is simply not shown.

const deviceOf = (hass, id) => hass.entities?.[id]?.device_id;

// First entity of the same device in this domain (and, if given, with a matching id).
function sibling(hass, e, domain, pattern) {
  const device = deviceOf(hass, e.entity_id);
  if (!device) return null;
  return Object.values(hass.states).find(
    (s) => s.entity_id.startsWith(`${domain}.`) && deviceOf(hass, s.entity_id) === device && (!pattern || pattern.test(s.entity_id))
  ) ?? null;
}

// tile.remote = NO_REMOTE: this tile deliberately has no remote.
export const NO_REMOTE = "none";

// The remote entity of this media player: the one chosen for the tile (tile.remote), otherwise the one of the same device.
export function remoteOf(hass, e, tile) {
  if (tile?.remote === NO_REMOTE) return null;
  const chosen = tile?.remote && hass.states[tile.remote];
  if (chosen) return chosen;
  return sibling(hass, e, "remote");
}

// The sensor that says the on-screen keyboard is in view: only then can you type.
export const keyboardOf = (hass, e) => sibling(hass, e, "binary_sensor", /keyboard/i);

// Apps: the source list of the media player (only when Home Assistant reports it).
export const sourcesOf = (e) => (Array.isArray(e.attributes.source_list) ? e.attributes.source_list.filter((s) => typeof s === "string") : []);

// The app that is open now. Some players report it as their source, others (Apple TV, Chromecast, Android TV) only as app_name. null = not reported.
export const appOf = (e) => e.attributes.source || e.attributes.app_name || null;

// The config entry that "type text" needs. Only an administrator can ask for it; otherwise null (typing stays hidden).
const entries = new Map();
export function configEntryOf(hass, entityId) {
  if (!entries.has(entityId)) {
    entries.set(
      entityId,
      Promise.resolve()
        .then(() => hass.callWS({ type: "config/entity_registry/get", entity_id: entityId }))
        .then((r) => r?.config_entry_id ?? null)
        .catch(() => null)
        .then((id) => (id ?? entries.delete(entityId), id))
    );
  }
  return entries.get(entityId);
}

// A streaming box (Apple TV and similar): recognised by its name, or because it has a remote of its own.
export const STREAMER_NAME = /apple[\s_-]*tv|appletv|(^|[^a-z])atv([^a-z]|$)/i;
export const isStreamer = (hass, e) => STREAMER_NAME.test(e.attributes.friendly_name ?? e.entity_id) || Boolean(sibling(hass, e, "remote"));

// What the box says about itself, from the state that Home Assistant reports: off = "Uit"; every other state means it is on.
// "idle" is on with nothing playing (home screen, or an app that has not started anything).
export function streamerStatus(e) {
  const a = e.attributes;
  const title = a.media_title;
  switch (e.state) {
    case "off": return "Uit";
    case "playing":
    case "buffering": return title ? `Aan · ${title}` : "Aan · Speelt";
    case "paused": return title ? `Aan · ${title} · Gepauzeerd` : "Aan · Gepauzeerd";
    case "on":
    case "idle": return appOf(e) ? `Aan · ${appOf(e)}` : "Aan";
    default: return null; // unknown state: the normal text
  }
}

// The same in the history: only the state. The title and the app that are reported now say nothing about earlier.
const PAST = { off: "Uit", on: "Aan", idle: "Aan", playing: "Speelt", paused: "Gepauzeerd", buffering: "Laadt" };
export const streamerPast = (state) => PAST[state] ?? null;

// The buttons of the remote, in the order of the touch pad. Names are the commands of the integration.
export const PAD = { up: "up", down: "down", left: "left", right: "right", select: "select" };
