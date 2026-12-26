import { describe, expect, it } from "vitest";
import { forgetOldStart, launchedAt, nativeDashboards, nextPlace, openEveryoneWithUs } from "../src/settings/defaultPanel.js";
import { sanitizeAll, saveAll, allSettings } from "../src/settings/store.js";
import { assignNative, assignView } from "../src/settings/views.js";
import { exportSettings, importSettings } from "../src/settings/backup.js";
import { loadSettings } from "./loaded.js";

loadSettings();

const panels = {
  home: { url_path: "home", component_name: "home", title: "home" },
  lovelace: { url_path: "lovelace", component_name: "lovelace", title: null, config: null },
  old: { url_path: "old", component_name: "lovelace", title: "Oud", config: { mode: "yaml" } },
  admin: { url_path: "admin", component_name: "lovelace", title: "Beheer", config: { mode: "storage" }, require_admin: true },
  history: { url_path: "history", component_name: "history", title: "history" },
  "rura-dash": { url_path: "rura-dash", component_name: "custom", title: "Dashboard", config: {} },
};
// Imitates the storage of Home Assistant for one account.
function home(user = {}, system = {}) {
  const data = { user, system };
  const callWS = async ({ type, key, value }) => {
    const [, action, scope] = type.match(/^frontend\/(get|set)_(user|system)_data$/);
    if (action === "get") return { value: data[scope][key] ?? null };
    data[scope][key] = value;
  };
  return { data, panels, callWS, localize: (k) => (k === "panel.home" ? "Overzicht" : "") };
}

describe("dashboards of Home Assistant", () => {
  it("offers real dashboards only, with their name", () => {
    expect(nativeDashboards(home())).toEqual([
      { path: "home", title: "Overzicht", adminOnly: false },
      { path: "old", title: "Oud", adminOnly: false },
      { path: "admin", title: "Beheer", adminOnly: true },
    ]);
    expect(nativeDashboards({})).toEqual([]);
  });
});

describe("going to the chosen dashboard", () => {
  const next = (o) => nextPlace({ ourPath: "rura-dash", panels, launched: false, ...o });
  it("knows whether Home Assistant was opened with the start page", () => {
    for (const u of ["https://ha.example/", "https://ha.example/?external_auth=1", "https://ha.example/rura-dash", "https://ha.example/rura-dash/tab/x"]) expect(launchedAt(u, "rura-dash")).toBe(true);
    for (const u of ["https://ha.example/energy", "https://ha.example/config/x", "https://ha.example/rura-dash/settings/views"]) expect(launchedAt(u, "rura-dash")).toBe(false);
  });
  it("goes there on opening, but stays when someone comes here through the sidebar", () => {
    expect(next({ wish: "old", launched: true, at: "/rura-dash" })).toBe("old");
    expect(next({ wish: "old", at: "/rura-dash" })).toBeNull();
    expect(next({ wish: null, launched: true, at: "/rura-dash" })).toBeNull();
  });
  it("switches a screen that is on: to Home Assistant, to another one, and back to this dashboard", () => {
    expect(next({ wish: "old", previous: null, at: "/rura-dash/tab/kitchen" })).toBe("old");
    expect(next({ wish: "home", previous: "old", at: "/old/0" })).toBe("home");
    expect(next({ wish: null, previous: "home", at: "/home" })).toBe("rura-dash");
  });
  it("leaves alone who is somewhere else or in the settings, and does nothing without a change", () => {
    expect(next({ wish: null, previous: "home", at: "/history" })).toBeNull();
    expect(next({ wish: null, previous: "home", at: "/rura-dash" })).toBeNull();
    expect(next({ wish: "old", previous: null, at: "/rura-dash/settings/views" })).toBeNull();
    expect(next({ wish: "old", previous: "old", at: "/rura-dash" })).toBeNull();
  });
  it("stays when the dashboard is gone or not allowed", () => {
    expect(next({ wish: "gone", launched: true, at: "/rura-dash" })).toBeNull();
  });
});

describe("the start page that version 1.7.0 stored for the account", () => {
  it("is taken back, keeping other settings", async () => {
    const hass = home({ core: { showAdvanced: true, default_panel: "old" }, calm_dashboard: { start: "old" } });
    await forgetOldStart(hass);
    expect(hass.data.user).toEqual({ core: { showAdvanced: true }, calm_dashboard: {} });
  });
  it("leaves something the account picked itself", async () => {
    const own = home({ core: { default_panel: "home" }, calm_dashboard: { start: "old" } });
    await forgetOldStart(own);
    expect(own.data.user.core.default_panel).toBe("home");
    const never = home({ core: { default_panel: "home" } });
    await forgetOldStart(never);
    expect(never.data.user).toEqual({ core: { default_panel: "home" } });
  });
  it("sets the start page for everyone without losing other system data", async () => {
    const hass = home({}, { core: { other: 1 } });
    await openEveryoneWithUs(hass, "rura-dash");
    expect(hass.data.system.core).toEqual({ other: 1, default_panel: "rura-dash" });
  });
});

describe("storing the choice", () => {
  it("is separate from the view, ends when a view is chosen, and is in the back-up", async () => {
    const hass = { callWS: async () => null };
    await saveAll(hass, () => ({ views: [{ id: "a", name: "A", tabs: [{ id: "t", name: "T" }] }, { id: "b", name: "B" }], assign: { u: "b" } }));
    await assignNative(hass, "u", "old");
    expect(allSettings()).toMatchObject({ assign: { u: "b" }, start: { u: "old" } });
    const text = exportSettings();
    await assignView(hass, "u", "a");
    expect(allSettings()).toMatchObject({ assign: {}, start: {} });
    await importSettings(hass, text);
    expect(allSettings().start).toEqual({ u: "old" });
  });
  it("drops damaged values", () => {
    expect(sanitizeAll({ start: { a: "old", b: 3, c: "" } }).start).toEqual({ a: "old" });
    expect(sanitizeAll({ start: [] }).start).toEqual({});
  });
});
