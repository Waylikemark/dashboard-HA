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

// Tiles
export const updateTile = (hass, tabId, groupId, tileId, fn) =>
  updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: updateById(g.tiles, tileId, fn) }));
export const removeTile = (hass, tabId, groupId, tileId) =>
  updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: without(g.tiles, tileId) }));
export const addTile = (hass, tabId, groupId, entity) =>
  updateGroup(hass, tabId, groupId, (g) => ({ ...g, tiles: [...g.tiles, { id: newId(), entity }] }));
// Bundle: several devices in one card.
export const tileEntities = (tile) => (tile.members ?? [tile]).map((x) => x.entity);
export const tileName = (hass, tile) =>
  tile.name || (tile.members ? "Gegroepeerde kaart" : hass.states[tile.entity]?.attributes.friendly_name || tile.entity);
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
