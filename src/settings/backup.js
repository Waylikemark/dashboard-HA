// The settings as text: to keep somewhere safe, or to move to another Home Assistant.
import { allSettings, sanitize, sanitizeAll, save, saveAll } from "./store.js";

// All views and who sees which. (Text from before views existed still works for restoring: see importSettings.)
export const exportSettings = (all = allSettings()) => JSON.stringify({ views: all.views, assign: all.assign, start: all.start }, null, 2);

// false: this text does not contain a layout, so nothing has changed.
// Text with views replaces everything; an old text (one layout) replaces the view that is shown.
export async function importSettings(hass, text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return false;
  }
  if (Array.isArray(data?.views)) {
    const all = sanitizeAll(data);
    if (!all.views.some((v) => v.tabs)) return false;
    await saveAll(hass, () => all);
    return true;
  }
  const values = sanitize(data);
  if (!values.tabs) return false;
  await save(hass, () => values);
  return true;
}
