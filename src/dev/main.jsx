import "../panel.jsx";
import { hsColor } from "../hass/selectors.js";
import * as demo from "./demoHome.js";
import { f1Entities, f1Installed, f1Log, f1Pdf, f1Service, f1States, f1Subscribe } from "./demoF1.js";

// Your own home can go in local/mockHome.js (not in git, same exports as demoHome.js). ?demo skips it.
const own = Object.values(import.meta.glob("../../local/mockHome.js", { eager: true }))[0];
const { areas, initialStates, devices, entities, layout, leakSensor, users, SCENES } = own && !new URLSearchParams(location.search).has("demo") ? own : demo;

// Add ?guest to the address to see what a non-administrator sees, ?tablet for the account of the wall tablet.
const QUERY = new URLSearchParams(location.search);
const USER = QUERY.has("tablet")
  ? { id: "demo-tablet", name: "Tablet", is_admin: false }
  : QUERY.has("guest")
    ? { id: "demo-guest", name: users[1], is_admin: false }
    : { id: "demo-admin", name: users[0], is_admin: true };

// Test mode: imitates Home Assistant, so you can design without a real installation.
let states = f1Installed ? { ...initialStates, ...f1States } : initialStates;

const el = document.createElement("calm-dashboard");
document.body.appendChild(el);

function change(id, changes) {
  const cur = states[id];
  if (!cur || cur.state === "unavailable") return;
  const { state = cur.state, ...attrs } = changes;
  const now = new Date().toISOString();
  states = { ...states, [id]: { ...cur, state, last_updated: now, last_changed: state === cur.state ? cur.last_changed : now, attributes: { ...cur.attributes, ...attrs } } };
}

// A real home does not respond instantly: lamps dim gradually, a cloud thermostat takes
// seconds and a cover moves. We imitate that here, so jumpy controls also show up
// in test mode. ?fast in the address makes everything instant again.
const SLOW = new URLSearchParams(location.search).has("fast") ? 0 : 1;
// Just like the real thing: commands for one device arrive in order (a later one never before an earlier one).
const order = {};
let currentId = null;
function later(ms, fn) {
  if (!SLOW) return fn(), update();
  const id = currentId;
  const moment = Math.max(Date.now() + ms * SLOW, (order[id] ?? 0) + 1);
  order[id] = moment;
  setTimeout(() => (fn(), update()), moment - Date.now());
}
const moving = {}; // cover id -> interval

function boiler(id) {
  later(7000, () => {
    const { state, attributes: a } = states[id];
    change(id, { hvac_action: state === "off" ? "off" : a.temperature > a.current_temperature ? "heating" : "idle" });
  });
}

// ?alarm in the address: the aquarium is leaking.
const ALARM = new URLSearchParams(location.search).has("alarm");

// ?error in the address: Home Assistant rejects every command.
const FAIL = new URLSearchParams(location.search).has("error");

function callService(domain, service, data = {}) {
  if (FAIL) return new Promise((_, reject) => setTimeout(() => reject(new Error("simulated error")), 600));
  if (domain === "apple_tv") console.info("[test mode] typed:", data.text); // no entity_id: Home Assistant finds the device by config entry
  if (f1Service(service, data, (id) => states[id], change, update)) return Promise.resolve();
  const ids = [].concat(data.entity_id ?? []);
  for (const id of ids) {
    const cur = states[id];
    if (!cur) continue;
    const on = cur.state === "on";
    currentId = id;
    switch (`${domain}.${service}`) {
      case "light.turn_on": {
        const extra = {};
        if (data.brightness_pct != null) extra.brightness = Math.round(data.brightness_pct * 2.55);
        if (data.color_temp_kelvin != null) extra.color_temp_kelvin = data.color_temp_kelvin;
        if (data.hs_color) Object.assign(extra, { hs_color: data.hs_color, rgb_color: hsColor(data.hs_color).match(/\d+/g).map(Number), color_mode: "hs", color_temp_kelvin: null });
        else if (extra.color_temp_kelvin != null) Object.assign(extra, { hs_color: null, rgb_color: null, color_mode: "color_temp" });
        else if (!on && cur.attributes.supported_color_modes?.includes("hs") && !cur.attributes.color_mode) Object.assign(extra, { color_mode: "color_temp", color_temp_kelvin: 2700, brightness: extra.brightness ?? 180 });
        if (!on && extra.brightness == null && cur.attributes.supported_color_modes?.[0] !== "onoff") extra.brightness = cur.attributes.brightness ?? 180;
        if (data.effect) extra.effect = data.effect;
        // First an intermediate state (like a lamp with a transition), then the final state.
        const from = on ? cur.attributes.brightness ?? 255 : 0;
        if (extra.brightness != null)
          later(350, () => change(id, { state: "on", brightness: Math.round((from + extra.brightness) / 2) }));
        // Lamps calculate in mireds: the kelvin value comes back slightly different from what was sent.
        if (extra.color_temp_kelvin != null) extra.color_temp_kelvin = Math.round(1e6 / Math.round(1e6 / extra.color_temp_kelvin));
        later(900, () => change(id, { state: "on", ...extra }));
        break;
      }
      // The setting and what the boiler does arrive separately: the thermostat first confirms
      // the setting, and only seconds later the boiler really starts (hvac_action).
      case "climate.set_temperature":
        later(2000, () => change(id, { temperature: data.temperature }));
        boiler(id);
        break;
      case "climate.set_hvac_mode":
        later(1500, () => change(id, { state: data.hvac_mode }));
        boiler(id);
        break;
      case "cover.set_cover_position":
      case "cover.open_cover":
      case "cover.close_cover": {
        const target = service === "open_cover" ? 100 : service === "close_cover" ? 0 : data.position;
        clearInterval(moving[id]);
        if (!SLOW) {
          change(id, { state: target > 0 ? "open" : "closed", current_position: target });
          break;
        }
        // The cover moves 5% every 300 ms.
        later(300, () => {
          moving[id] = setInterval(() => {
            const now = states[id].attributes.current_position ?? 0;
            const step = Math.sign(target - now) * Math.min(5, Math.abs(target - now));
            const pos = now + step;
            const done = pos === target;
            if (done) clearInterval(moving[id]);
            change(id, { state: done ? (target > 0 ? "open" : "closed") : target > now ? "opening" : "closing", current_position: pos });
            update();
          }, 300);
        });
        break;
      }
      case "cover.stop_cover": {
        clearInterval(moving[id]);
        const p = cur.attributes.current_position;
        change(id, { state: p > 0 ? "open" : "closed" });
        update();
        break;
      }
      case "select.select_option":
      case "input_select.select_option":
        later(900, () => change(id, { state: data.option }));
        break;
      case "vacuum.start":
      case "vacuum.pause":
      case "vacuum.return_to_base":
        later(1500, () => change(id, { state: { start: "cleaning", pause: "paused", return_to_base: "returning" }[service] }));
        break;
      case "button.press":
      case "input_button.press":
        later(500, () => change(id, { state: new Date().toISOString() }));
        break;
      case "script.turn_on":
        later(200, () => change(id, { state: "on" }));
        later(2500, () => change(id, { state: "off" }));
        break;
      case "media_player.volume_set":
        later(500, () => change(id, { volume_level: data.volume_level }));
        break;
      case "media_player.turn_off":
        // like Home Assistant: when it is off, the media attributes are gone
        later(700, () => change(id, { state: "off", media_title: undefined, media_artist: undefined, app_name: undefined, source_list: undefined }));
        break;
      case "media_player.turn_on":
        later(900, () => change(id, { state: "idle", app_name: "TV", source_list: ["TV", "Netflix", "YouTube", "Disney+", "Videoland", "Muziek"] }));
        break;
      case "media_player.select_source":
        later(600, () => {
          change(id, { app_name: data.source }); // an Apple TV reports the app as app_name, never as source
          change("binary_sensor.demo_apple_tv_keyboard_focused", { state: data.source === "YouTube" ? "on" : "off" }); // YouTube opens its search keyboard
        });
        break;
      case "remote.send_command":
        console.info("[test mode] remote command:", data.command);
        break;
      case "media_player.media_play_pause":
        later(600, () => change(id, { state: cur.state === "playing" ? "paused" : "playing" }));
        break;
      case "scene.turn_on":
        later(500, () => {
          for (const [target, w] of Object.entries(SCENES[id] ?? {})) change(target, w);
          change(id, { state: new Date().toISOString() });
        });
        break;
      default:
        later(500, () => {
          if (service === "toggle") change(id, { state: on ? "off" : "on" });
          else if (service === "turn_on") change(id, { state: "on" });
          else if (service === "turn_off") change(id, { state: "off" });
        });
    }
  }
  return new Promise((r) => setTimeout(r, 80 * SLOW));
}

// Imitation of Home Assistant's shared storage ("frontend system data"), kept in this browser.
// ?old in the address pretends Home Assistant is older than 2025.12 (then this storage does not exist).
const OLD = new URLSearchParams(location.search).has("old");
// ?noload: loading the settings fails, saving would work.
const NO_LAYOUT = new URLSearchParams(location.search).has("noload");
const STORAGE_KEY = "calm-mock-system-data";
const INITIAL_STORAGE = { calm_dashboard: layout };
const systemStore = (() => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? INITIAL_STORAGE;
  } catch {
    return INITIAL_STORAGE;
  }
})();
const subscribers = new Map(); // key -> Set(callback)
const tooOld = () => Promise.reject({ code: "unknown_command", message: "Unknown command." });

const connection = {
  subscribeMessage(callback, msg) {
    if (msg.type.startsWith("f1_sensor/")) return f1Subscribe(callback, msg);
    if (OLD) return tooOld();
    if (msg.type !== "frontend/subscribe_system_data") return Promise.reject(new Error("not simulated"));
    if (NO_LAYOUT) return Promise.reject(new Error("simulated error"));
    if (!subscribers.has(msg.key)) subscribers.set(msg.key, new Set());
    subscribers.get(msg.key).add(callback);
    setTimeout(() => callback({ value: systemStore[msg.key] ?? null }), 200);
    return Promise.resolve(async () => subscribers.get(msg.key).delete(callback));
  },
};

function setSystemData({ key, value }) {
  if (OLD) return tooOld();
  if (!USER.is_admin) return Promise.reject({ code: "unauthorized", message: "Unauthorized" });
  systemStore[key] = value;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(systemStore));
  } catch {
    /* no storage: this session only */
  }
  subscribers.get(key)?.forEach((cb) => cb({ value }));
  if (key === "core") setTimeout(update, 60);
  return new Promise((r) => setTimeout(() => r(null), 120));
}

// Another tab (another account) changed something: Home Assistant would tell this one too.
window.addEventListener("storage", (ev) => {
  if (ev.key !== STORAGE_KEY || !ev.newValue) return;
  Object.assign(systemStore, JSON.parse(ev.newValue));
  for (const [key, callbacks] of subscribers) callbacks.forEach((cb) => cb({ value: systemStore[key] ?? null }));
  update();
});

// Home Assistant user data, per account, kept in this browser.
const USER_KEY = `calm-mock-user-data-${USER.id}`;
const userStore = (() => {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) ?? {};
  } catch {
    return {};
  }
})();
function setUserData({ key, value }) {
  userStore[key] = value;
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(userStore));
  } catch {
    /* no storage: this session only */
  }
  setTimeout(update, 60);
  return new Promise((r) => setTimeout(() => r(null), 120));
}

// The accounts of the demo home; a wall tablet has its own. Only administrators may list them, as in Home Assistant.
const authList = () =>
  USER.is_admin
    ? Promise.resolve([
        { id: "demo-admin", name: users[0], is_active: true, group_ids: ["system-admin"], system_generated: false },
        { id: "demo-guest", name: users[1], is_active: true, system_generated: false },
        { id: "demo-tablet", name: "Tablet", is_active: true, system_generated: false },
        { id: "demo-supervisor", name: "Supervisor", is_active: true, system_generated: true },
      ])
    : Promise.reject({ code: "unauthorized", message: "Unauthorized" });

function callWS(msg) {
  if (msg.type === "map_tiles/access_token") return QUERY.has("nomap") ? Promise.reject({ code: "unknown_command" }) : Promise.resolve({ token: "demo" });
  if (msg.type === "f1_sensor/race_control_log/get") return f1Log();
  if (msg.type === "call_service" && msg.service === "calm_dashboard_pdf") return f1Pdf();
  if (msg.type === "f1_sensor/entities") return f1Entities();
  if (msg.type === "manifest/get") return Promise.resolve({ domain: msg.integration, version: "6.3.2" });
  if (msg.type === "config/auth/list") return authList();
  if (msg.type === "frontend/set_system_data") return setSystemData(msg);
  if (msg.type === "frontend/set_user_data") return setUserData(msg);
  if (msg.type === "frontend/get_user_data") return Promise.resolve({ value: userStore[msg.key] ?? null });
  if (msg.type === "frontend/get_system_data") return OLD ? tooOld() : Promise.resolve({ value: systemStore[msg.key] ?? null });
  if (msg.type === "logbook/get_events") return logbook(msg);
  if (msg.type === "config/entity_registry/get") return Promise.resolve({ entity_id: msg.entity_id, config_entry_id: "demo_entry" });
  if (msg.type !== "history/history_during_period") return Promise.reject(new Error("not simulated"));
  // Fake history, in the compact form of Home Assistant ({ s: state, lu: seconds since 1970 }).
  const start = new Date(msg.start_time).getTime(), end = new Date(msg.end_time).getTime();
  const res = {};
  for (const id of msg.entity_ids) {
    let seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
    const noise = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280 - 0.5);
    const now = parseFloat(states[id]?.state);
    if (id.startsWith("climate.") && !msg.minimal_response) {
      // Thermostat: a set temperature that changes with the time of day, a room that warms and cools, heating when it is too cold.
      const n = Math.max(2, Math.round((end - start) / 600000)); // every ten minutes
      let cur = 19.4, heating = false;
      res[id] = Array.from({ length: n + 1 }, (_, i) => {
        const t = start + ((end - start) * i) / n;
        const hour = new Date(t).getHours();
        const target = hour >= 6 && hour < 9 ? 20 : hour >= 17 && hour < 22 ? 20.5 : 18;
        if (cur < target - 0.3) heating = true;
        if (cur > target + 0.1) heating = false;
        cur += heating ? 0.09 : -0.04 + noise() * 0.01;
        return { s: "heat", lu: t / 1000, a: { current_temperature: Math.round(cur * 10) / 10, temperature: target, hvac_action: heating ? "heating" : "idle" } };
      });
      continue;
    }
    if (!isNaN(now)) {
      // Numbers: a wavy line around the current value, every fifteen minutes.
      const n = Math.max(2, Math.round((end - start) / 900000));
      res[id] = Array.from({ length: n + 1 }, (_, i) => ({
        s: String(i === n ? now : now + Math.sin((i / n) * Math.PI * 2 + seed) * now * 0.05 + noise() * now * 0.006),
        lu: (start + ((end - start) * i) / n) / 1000,
      }));
    } else {
      // States: a few changes in the period, always ending in the current state.
      const current = states[id]?.state ?? "unknown";
      const other = { up: "down", online: "offline", on: "off", off: "on", open: "closed", closed: "open" }[current] ?? "unavailable";
      const cuts = [0, 0.31, 0.34, 0.7, 0.73, 1].map((f) => start + (end - start) * f);
      res[id] = cuts.slice(0, 5).map((t, i) => ({ s: i % 2 === 0 ? current : other, lu: t / 1000 }));
    }
  }
  return new Promise((r) => setTimeout(() => r(res), 150));
}

// Fake logbook: the same changes as the fake history, newest last (the sheet sorts them).
function logbook(msg) {
  const id = msg.entity_ids[0];
  const end = new Date(msg.end_time).getTime();
  const current = states[id]?.state;
  if (current == null) return Promise.resolve([]);
  const other = { up: "down", online: "offline", on: "off", off: "on", open: "closed", closed: "open" }[current] ?? "unavailable";
  const action = /^(script|scene|button|input_button)\./.test(id);
  const rows = action
    ? [{ when: (end - 3 * 3600000) / 1000, context_user_id: "demo-guest" }, { when: (end - 20 * 60000) / 1000, context_user_id: "demo-admin" }]
    : [
        { when: (end - 17 * 3600000) / 1000, state: other },
        { when: (end - 16 * 3600000) / 1000, state: current, context_event_type: "automation_triggered", context_name: "Avondlicht", context_source: "sunset" },
        { when: (end - 5 * 3600000) / 1000, state: other, context_event_type: "homekit_state_change", context_domain: "homekit", context_name: "HomeKit" },
        { when: (end - 4 * 3600000) / 1000, state: current, context_event_type: "call_service", context_domain: "light", context_service: "turn_on", context_user_id: "demo-tablet" },
        { when: (end - 95 * 60000) / 1000, state: other, context_event_type: "automation_triggered", context_name: "Licht bij beweging", context_source: "state of person.demo_sam" },
        { when: (end - 90 * 60000) / 1000, state: current, context_event_type: "call_service", context_domain: "light", context_service: "turn_on", context_user_id: "demo-admin" },
      ];
  return new Promise((r) => setTimeout(() => r(rows), 150));
}

// The pages of Home Assistant; an account that is not an administrator does not get the ones for administrators.
const allPanels = [
  { url_path: "home", component_name: "home", title: "Overzicht", config: null },
  { url_path: "energy", component_name: "energy", title: "Energie", config: null },
  { url_path: "dashboard-demo", component_name: "lovelace", title: "Oud dashboard", config: { mode: "storage" } },
  { url_path: "dashboard-admin", component_name: "lovelace", title: "Beheer", config: { mode: "storage" }, require_admin: true },
  { url_path: "history", component_name: "history", title: "Geschiedenis", config: null },
  { url_path: "calm", component_name: "custom", title: "Dashboard", config: {} },
];
const panels = Object.fromEntries(allPanels.filter((p) => USER.is_admin || !p.require_admin).map((p) => [p.url_path, p]));

// Imitation of the map tiles that Home Assistant passes on: a simple street pattern with the tile number, nothing from the internet.
function hassUrl(path) {
  const m = path.match(/^\/api\/map_tiles\/raster\/(\d+)\/(\d+)\/(\d+)\.png/);
  if (!m) return path;
  const [, z, x, y] = m;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f2efe9"/><rect x="24" y="150" width="90" height="70" rx="8" fill="#c8facc"/><path d="M150 0C140 90 230 150 256 160V0Z" fill="#aad3df"/><path d="M0 60H256M0 128H256M60 0V256M190 0V256" stroke="#fff" stroke-width="12"/><path d="M0 235L256 200" stroke="#fcd6a4" stroke-width="14"/><text x="70" y="120" font-size="13" font-family="sans-serif" fill="#666">${z}/${x}/${y}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// As in Home Assistant: the address determines the route (prefix "" instead of "/calm").
const elsewhere = document.createElement("p"); // stands in for a page of Home Assistant itself
const parent = el.parentNode;
function update() {
  const page = panels[location.pathname.split("/")[1]];
  const away = page && page.url_path !== "calm";
  elsewhere.textContent = away ? `Home Assistant: ${page.title}` : "";
  // Home Assistant removes our element when another page is shown, and creates it again later.
  if (away) { el.remove(); parent.append(elsewhere); return; }
  elsewhere.remove();
  if (!el.isConnected) parent.append(el);
  el.narrow = window.innerWidth < 870;
  el.route = { prefix: "", path: location.pathname === "/" ? "" : location.pathname };
  el.panel = { url_path: "calm" };
  el.hass = {
    states: ALARM ? { ...states, [leakSensor]: { ...states[leakSensor], state: "on" } } : states, areas, devices, entities, user: USER, callService, callWS, connection, panels, hassUrl, config: { components: f1Installed ? ["f1_sensor"] : [] },
    userData: userStore.core ?? {}, systemData: systemStore.core ?? {},
  };
}

update();
window.addEventListener("resize", update);
window.addEventListener("popstate", update);
window.addEventListener("location-changed", update);
el.addEventListener("hass-toggle-menu", () => console.info("[test mode] the sidebar would open now"));
