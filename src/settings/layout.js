// Reading and changing tabs, groups and tiles. Everything is stored in Home Assistant (store.js)
// and applies to all devices right away.
import { save, settings } from "./store.js";
import { DEFAULT_TABS } from "./defaultLayout.js";

export const tabsFrom = (values) => values.tabs ?? DEFAULT_TABS;
export const currentTabs = () => tabsFrom(settings());

let counter = 0;
export const newId = () => `n${Date.now().toString(36)}${(counter++).toString(36)}`;

const updateTabs = (hass, fn) => save(hass, (w) => ({ ...w, tabs: fn(w.tabs ?? structuredClone(DEFAULT_TABS)) }));
const updateById = (list, id, fn) => list.map((x) => (x.id === id ? fn(x) : x));
const without = (list, id) => list.filter((x) => x.id !== id);
export const inOrder = (list, ids) => ids.map((id) => list.find((x) => x.id === id)).filter(Boolean);

// Tabs
export const setTabOrder = (hass, ids) => updateTabs(hass, (tabs) => inOrder(tabs, ids));
export const updateTab = (hass, tabId, fn) => updateTabs(hass, (tabs) => updateById(tabs, tabId, fn));
export const removeTab = (hass, tabId) =>
  updateTabs(hass, (tabs) => (tabs.length > 1 ? without(tabs, tabId) : tabs)); // one always remains
// The name of a tab until you give it one. The name field shows it as an example, so you can type right away.
export const NEW_TAB = "Nieuw";
export function addTab(hass) {
  const id = newId();
  updateTabs(hass, (tabs) => [...tabs, { id, name: NEW_TAB, icon: "squares", groups: [] }]);
  return id;
}

// Subtitle and badges under the title of a tab (see header.js)
export const setSubtitle = (hass, tabId, items) => updateTab(hass, tabId, (t) => ({ ...t, subtitle: items }));
export const setBadges = (hass, tabId, items) => updateTab(hass, tabId, (t) => ({ ...t, badges: items }));

// Groups
export const updateGroup = (hass, tabId, groupId, fn) =>
  updateTab(hass, tabId, (t) => ({ ...t, groups: updateById(t.groups, groupId, fn) }));
export const removeGroup = (hass, tabId, groupId) =>
  updateTab(hass, tabId, (t) => ({ ...t, groups: without(t.groups, groupId) }));
export function addGroup(hass, tabId) {
  const id = newId();
  updateTab(hass, tabId, (t) => ({ ...t, groups: [...t.groups, { id, name: "", tiles: [] }] }));
  return id;
}

// Titles between the tiles of a group: a title like the name of the group, or a smaller subtitle (sub).
export const isHeading = (x) => typeof x?.heading === "string";
export function addHeading(hass, tabId, groupId, sub = false) {
  const id = newId();
  updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: [...g.tiles, { id, heading: "", ...(sub && { sub }) }] }));
  return id;
}

// A block with F1 data between the tiles: { id, f1: kind, ...options } (kinds: f1/blocks.js).
export const isF1 = (x) => typeof x?.f1 === "string";
export function addF1(hass, tabId, groupId, options) {
  const id = newId();
  updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: [...g.tiles, { id, ...options }] }));
  return id;
}

// The group as it is shown: stretches of tiles, each with the titles above it. A title without a visible tile under it is left out;
// a title counts everything up to the next title, so also what is under its subtitles.
export function sectionsOf(tiles, isShown) {
  const sections = [];
  let title = null, sub = null, last = null;
  for (const x of tiles) {
    if (isHeading(x)) {
      if (x.sub) sub = x;
      else [title, sub] = [x, null];
      last = null;
    } else if (isShown(x)) {
      if (!last) {
        sections.push((last = { headings: [title, sub].filter((h) => h?.heading), tiles: [] }));
        title = sub = null; // shown now, not again above the next stretch
      }
      last.tiles.push(x);
    }
  }
  return sections;
}

// Put a group under the one before it. Its name becomes a title there, so on the screen nothing gets lost.
export const mergeWithPrevious = (hass, tabId, groupId) =>
  updateTab(hass, tabId, (t) => {
    const i = t.groups.findIndex((g) => g.id === groupId);
    if (i < 1) return t;
    const { name, tiles } = t.groups[i];
    const previous = t.groups[i - 1];
    const merged = { ...previous, tiles: [...previous.tiles, ...(name ? [{ id: newId(), heading: name }] : []), ...tiles] };
    return { ...t, groups: t.groups.flatMap((g, k) => (k === i - 1 ? [merged] : k === i ? [] : [g])) };
  });

// The other way around: a title with what is under it becomes a group of its own, right after this one. Returns the id of that group.
export function splitAtHeading(hass, tabId, groupId, headingId) {
  const id = newId();
  updateTab(hass, tabId, (t) => ({
    ...t,
    groups: t.groups.flatMap((g) => {
      const from = g.id === groupId ? g.tiles.findIndex((x) => x.id === headingId) : -1;
      if (from < 0) return [g];
      const heading = g.tiles[from];
      const next = g.tiles.findIndex((x, k) => k > from && isHeading(x) && (heading.sub || !x.sub));
      const to = next < 0 ? g.tiles.length : next;
      return [{ ...g, tiles: [...g.tiles.slice(0, from), ...g.tiles.slice(to)] }, { id, name: heading.heading, tiles: g.tiles.slice(from + 1, to) }];
    }),
  }));
  return id;
}

// Tiles
export const updateTile = (hass, tabId, groupId, tileId, fn) =>
  updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: updateById(g.tiles, tileId, fn) }));
export const removeTile = (hass, tabId, groupId, tileId) =>
  updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: without(g.tiles, tileId) }));
// options: the look (Tile/looks.js)
export const addTile = (hass, tabId, groupId, entity, options = {}) =>
  updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: [...g.tiles, { id: newId(), entity, ...options }] }));
// Bundle: several devices in one card.
export const tileEntities = (tile) => (isHeading(tile) || isF1(tile) ? [] : (tile.members ?? [tile]).map((x) => x.entity));
// Never fails, whatever the entity contains: the settings have to open to be able to remove a broken tile.
export function tileName(hass, tile) {
  if (tile.name) return tile.name;
  if (tile.members) return "Gegroepeerde kaart";
  try {
    return String(hass.states[tile.entity]?.attributes.friendly_name || tile.entity);
  } catch {
    return tile.entity;
  }
}
export function addBundle(hass, tabId, groupId) {
  const id = newId();
  updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: [...g.tiles, { id, name: "", members: [] }] }));
  return id;
}
// Add a device to a bundle or remove it. If it is already in the same group on its own, that tile moves in.
export const setMember = (hass, tabId, groupId, bundleId, entity, included) =>
  updateGroup(hass, tabId, groupId, (g) => {
    const loose = included ? g.tiles.find((x) => x.entity === entity) : undefined;
    return {
      ...g,
      tiles: g.tiles.filter((x) => x !== loose).map((x) => {
        if (x.id !== bundleId) return x;
        const rest = x.members.filter((l) => l.entity !== entity);
        return { ...x, members: included ? [...rest, { ...loose, id: loose?.id ?? newId(), entity }] : rest };
      }),
    };
  });
// Split up the bundle: the members become separate tiles again in the same place.
export const splitBundle = (hass, tabId, groupId, bundleId) =>
  updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: g.tiles.flatMap((x) => (x.id === bundleId ? x.members : [x])) }));

// To another group, possibly on another tab. to = "tabId/groupId".
export const moveTile = (hass, tabId, groupId, tileId, to) =>
  updateTabs(hass, (tabs) => {
    const tile = tabs.find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId)?.tiles.find((x) => x.id === tileId);
    const exists = tabs.some((t) => t.groups.some((g) => `${t.id}/${g.id}` === to));
    if (!tile || !exists || to === `${tabId}/${groupId}`) return tabs;
    const moved = { ...tile, id: newId() };
    return tabs.map((t) => ({
      ...t,
      groups: t.groups.map((g) => {
        if (t.id === tabId && g.id === groupId) return { ...g, tiles: without(g.tiles, tileId) };
        return `${t.id}/${g.id}` === to ? { ...g, tiles: [...g.tiles, moved] } : g;
      }),
    }));
  });

// Clear an option of a tile: do not store undefined values.
export const withOption = (tile, key, value) => {
  const { [key]: _removed, ...rest } = tile;
  return value === undefined || value === false || value === "" ? rest : { ...rest, [key]: value };
};

export const shouldShow = (hass, tile) => !tile.showIf || hass.states[tile.showIf.entity]?.state === tile.showIf.state;
