// Views: separate layouts (tabs, tiles, appearance) in the same storage. Everyone sees the first view,
// unless an administrator assigned them another one (for example the wall tablet's own Home Assistant user).
import { allSettings, saveAll, setPreview } from "./store.js";
import { newId } from "./layout.js";

const list = (v) => (Array.isArray(v) ? v : []);
export const viewsOf = () => allSettings().views;
export const viewOf = (id) => viewsOf().find((v) => v.id === id);

// The view a user sees when nothing is previewed: the assigned one, otherwise the first.
export const assignedTo = (all, userId) => all.assign[userId] ?? all.views[0].id;

function copyName(base, taken) {
  const first = `Kopie van ${base}`;
  if (!taken.includes(first)) return first;
  let n = 2;
  while (taken.includes(`${first} ${n}`)) n++;
  return `${first} ${n}`;
}

// New view as a copy of an existing one. Returns its id.
export function addView(hass, fromId) {
  const id = newId();
  saveAll(hass, (all) => {
    const from = all.views.find((v) => v.id === fromId) ?? all.views[0];
    const copy = { ...structuredClone(from), id, name: copyName(from.name, all.views.map((v) => v.name)) };
    return { ...all, views: [...all.views, copy] };
  });
  return id;
}

export const renameView = (hass, id, name) => {
  const trimmed = name.trim();
  return trimmed ? saveAll(hass, (all) => ({ ...all, views: all.views.map((v) => (v.id === id ? { ...v, name: trimmed } : v)) })) : undefined;
};

// One always remains. People who had this view see the first one again.
export const removeView = (hass, id) =>
  saveAll(hass, (all) => (all.views.length > 1 ? { ...all, views: all.views.filter((v) => v.id !== id) } : all));

// viewId = the first view: nothing to assign, that is what everyone sees without a choice.
// Choosing a view for yourself ends a preview: you now see what you chose.
export const assignView = (hass, userId, viewId) => {
  if (userId === hass.user?.id) setPreview(null);
  return saveAll(hass, (all) => {
    const { [userId]: _removed, ...rest } = all.assign;
    const { [userId]: _native, ...start } = all.start;
    return { ...all, start, assign: viewId === all.views[0].id ? rest : { ...rest, [userId]: viewId } };
  });
};

// This account opens with a dashboard of Home Assistant (path) instead of this one. The view it has here stays.
export const assignNative = (hass, userId, path) =>
  saveAll(hass, (all) => ({ ...all, start: { ...all.start, [userId]: path } }));

// The people (accounts) of Home Assistant, for the assignment. Only administrators may ask; anything else gives null.
export async function loadUsers(hass) {
  try {
    const users = await hass.callWS({ type: "config/auth/list" });
    return users
      .filter((u) => u && typeof u.id === "string" && !u.system_generated && u.is_active !== false)
      .map((u) => ({ id: u.id, name: u.name || u.username || u.id, admin: u.is_owner === true || list(u.group_ids).includes("system-admin") }));
  } catch {
    return null;
  }
}
