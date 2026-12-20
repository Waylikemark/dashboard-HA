// The settings as text: to keep somewhere safe, or to move to another Home Assistant.
import { sanitize, save } from "./store.js";

export const exportSettings = (values) => JSON.stringify(values, null, 2);

// Replaces everything. false: this text does not contain a layout, so nothing has changed.
export async function importSettings(hass, text) {
  let values;
  try {
    values = sanitize(JSON.parse(text));
  } catch {
    return false;
  }
  if (!values.tabs) return false;
  await save(hass, () => values);
  return true;
}
