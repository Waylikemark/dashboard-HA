import { followSettings } from "../src/settings/store.js";

// Changing settings is only possible after Home Assistant has sent them. This is a Home Assistant that has stored `value` (nothing by default).
export const answerWith = (value = null) => ({ subscribeMessage: (callback) => (callback({ value }), Promise.resolve(() => {})) });
export const loadSettings = (value) => followSettings(answerWith(value));
