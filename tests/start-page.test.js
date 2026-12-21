import { describe, expect, it } from "vitest";
import { carryOutStart, nativeDashboards, openEveryoneWithUs } from "../src/settings/defaultPanel.js";
import { sanitizeAll, saveAll, allSettings } from "../src/settings/store.js";
import { assignNative, assignView } from "../src/settings/views.js";
import { exportSettings, importSettings } from "../src/settings/backup.js";

const panels = {
  home: { url_path: "home", component_name: "home", title: "home" },
  lovelace: { url_path: "lovelace", component_name: "lovelace", title: null, config: null },
  old: { url_path: "old", component_name: "lovelace", title: "Oud", config: { mode: "yaml" } },
  admin: { url_path: "admin", component_name: "lovelace", title: "Beheer", config: { mode: "storage" }, require_admin: true },
  history: { url_path: "history", component_name: "history", title: "history" },
  calm: { url_path: "calm", component_name: "custom", title: "Dashboard", config: {} },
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

describe("carrying out the choice of the administrator", () => {
  it("makes the dashboard the start page once, and keeps the other settings of Home Assistant", async () => {
    const hass = home({ core: { showAdvanced: true } });
    expect(await carryOutStart(hass, "calm", "old")).toBe("old");
    expect(hass.data.user.core).toEqual({ showAdvanced: true, default_panel: "old" });
    expect(await carryOutStart(hass, "calm", "old")).toBeNull(); // opened from the sidebar: just stay
  });
  it("leaves accounts without a choice alone", async () => {
    const hass = home({ core: { default_panel: "home" } });
    expect(await carryOutStart(hass, "calm", null)).toBeNull();
    expect(hass.data.user).toEqual({ core: { default_panel: "home" } });
  });
  it("goes back to this dashboard, but not over something the account picked itself", async () => {
    const back = home({ core: { default_panel: "old" }, calm_dashboard: { start: "old" } });
    expect(await carryOutStart(back, "calm", null)).toBeNull();
    expect(back.data.user.core.default_panel).toBe("calm");
    const own = home({ core: { default_panel: "home" }, calm_dashboard: { start: "old" } });
    await carryOutStart(own, "calm", null);
    expect(own.data.user.core.default_panel).toBe("home");
  });
  it("stays here when the dashboard is gone or not allowed", async () => {
    const hass = home();
    expect(await carryOutStart(hass, "calm", "gone")).toBeNull();
    expect(hass.data.user).toEqual({});
  });
  it("sets the start page for everyone without losing other system data", async () => {
    const hass = home({}, { core: { other: 1 } });
    await openEveryoneWithUs(hass, "calm");
    expect(hass.data.system.core).toEqual({ other: 1, default_panel: "calm" });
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
