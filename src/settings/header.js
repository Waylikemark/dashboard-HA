// What a tab shows under its title: the subtitle (small items on one line) and the badges (a row of pills).
// Both are stored per tab: tab.subtitle = [{ id, type: "date" | "weather" | "entity", entity?, name? }], tab.badges = [{ id, entity, name? }].
// Until you change them, the first tab (the start screen) shows date, weather and the people of the house, like before; other tabs show nothing.
import { entitiesIn } from "../hass/selectors.js";

export const isSubtitleItem = (x) =>
  Boolean(x) && typeof x.id === "string" && (x.type === "date" || x.type === "weather" || (x.type === "entity" && typeof x.entity === "string"));
export const isBadge = (x) => Boolean(x) && typeof x.id === "string" && typeof x.entity === "string";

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
