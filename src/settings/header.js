// What a tab shows under its title: the subtitle (small items on one line) and the badges (a row of pills).
// Both are stored per tab: tab.subtitle = [{ id, type: "date" | "weather" | "entity", entity?, name? }], tab.badges = [{ id, entity, name? }].
// Until you change them, the first tab (the start screen) shows date, weather and the people of the house, like before; other tabs show nothing.
import { contentText } from "../hass/content.js";
import { entitiesIn, entityName, statusText } from "../hass/selectors.js";

export const isSubtitleItem = (x) =>
  Boolean(x) && typeof x.id === "string" && (x.type === "date" || x.type === "weather" || (x.type === "entity" && typeof x.entity === "string"));
export const isBadge = (x) => Boolean(x) && typeof x.id === "string" && typeof x.entity === "string";

// The first tab greets you instead of showing its name, unless you turned that off (tab.greeting = false).
export const greets = (tab, index) => index === 0 && tab.greeting !== false;

export function subtitleOf(tab, index, values) {
  if (Array.isArray(tab.subtitle)) return tab.subtitle;
  if (index !== 0) return [];
  return [{ id: "date", type: "date" }, { id: "weather", type: "weather", ...(values.weather && { entity: values.weather }) }];
}

export function badgesOf(hass, tab, index, values) {
  if (Array.isArray(tab.badges)) return tab.badges;
  if (index !== 0) return [];
  return entitiesIn(hass, "person")
    .filter((p) => !values.hiddenPeople.includes(p.entity_id))
    .map((p) => ({ id: p.entity_id, entity: p.entity_id }));
}

// The text of an item: what you chose (item.content, like on a tile: state, attributes, when it changed...), the state by default.
// Unreachable is always said so; an entity that does not exist says that.
export const itemText = (hass, e, item, now) => (e ? contentText(hass, e, item.content, statusText(hass, e, now), now) : "Niet gevonden");

// The name of an entity item: your own, otherwise the one from Home Assistant.
export const nameOf = (e, item) => item.name || (e ? entityName(e) : item.entity);
// Whether the name is shown at all: your choice (item.showName), otherwise always on a badge and in the subtitle only when you gave a name.
// A status that needs no introduction can do without its name.
export const showsName = (item, kind) => item.showName ?? (kind === "badges" || Boolean(item.name));
