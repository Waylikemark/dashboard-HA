import { beforeEach, describe, expect, it } from "vitest";
import { allSettings, pickViewId, resetSettings, sanitizeAll, save, saveAll, setPreview, setUserId, settings } from "../src/settings/store.js";
import { addView, assignView, assignedTo, loadUsers, removeView, renameView } from "../src/settings/views.js";
import { exportSettings, importSettings } from "../src/settings/backup.js";
import { DEMO_TABS } from "../src/dev/demoLayout.js";
import { loadSettings } from "./loaded.js";

loadSettings();

let stored;
const hass = { states: {}, callWS: async (m) => (m.type === "frontend/set_system_data" ? void (stored = m.value) : Promise.reject(new Error("no"))) };
const names = () => allSettings().views.map((v) => v.name);

beforeEach(async () => {
  setUserId(null);
  setPreview(null);
  await saveAll(hass, () => ({ views: [] })); // one empty default view
  await save(hass, () => ({ tabs: structuredClone(DEMO_TABS) }));
});

describe("storage from before views existed", () => {
  it("becomes the first view, with the same layout and appearance", () => {
    const all = sanitizeAll({ tabs: [{ id: "a", name: "A", groups: [] }], appearance: { mode: "dark" } });
    expect(all.views).toHaveLength(1);
    expect(all.views[0]).toMatchObject({ id: "standard", name: "Standaard", appearance: { mode: "dark" } });
    expect(all.views[0].tabs.map((t) => t.id)).toEqual(["a"]);
    expect(all.assign).toEqual({});
  });
  it("starts with one empty view when nothing is stored or the storage is damaged", () => {
    for (const x of [null, undefined, {}, "x", { views: "x" }, { views: [null, 3, {}] }]) {
      const all = sanitizeAll(x);
      expect(all.views).toHaveLength(1);
      expect(all.views[0].tabs).toBeNull();
    }
  });
  it("drops duplicate view ids and assignments to views that do not exist", () => {
    const all = sanitizeAll({ views: [{ id: "a", name: "A" }, { id: "a", name: "Again" }, { id: "b" }], assign: { u1: "b", u2: "gone", u3: 5 } });
    expect(all.views.map((v) => [v.id, v.name])).toEqual([["a", "A"], ["b", "Weergave"]]);
    expect(all.assign).toEqual({ u1: "b" });
  });
});

describe("which view is shown", () => {
  const all = sanitizeAll({ views: [{ id: "a", name: "A" }, { id: "t", name: "Tablet" }], assign: { tab: "t" } });
  it("is the first one, unless the user got another", () => {
    expect(pickViewId(all, { userId: "someone" })).toBe("a");
    expect(pickViewId(all, { userId: null })).toBe("a");
    expect(pickViewId(all, { userId: "tab" })).toBe("t");
  });
  it("uses the last known choice of the device only until the user is known", () => {
    expect(pickViewId(all, { userId: null, hint: "t" })).toBe("t");
    expect(pickViewId(all, { userId: "someone", hint: "t" })).toBe("a");
    expect(pickViewId(all, { hint: "gone" })).toBe("a");
  });
  it("lets a preview win, but ignores one that does not exist", () => {
    expect(pickViewId(all, { userId: "tab", preview: "a" })).toBe("a");
    expect(pickViewId(all, { userId: "tab", preview: "gone" })).toBe("t");
  });
});

describe("managing views", () => {
  it("makes a copy that is separate from the original, with its own name", async () => {
    const id = addView(hass, "standard");
    await Promise.resolve();
    expect(names()).toEqual(["Standaard", "Kopie van Standaard"]);
    setPreview(id);
    expect(settings().id).toBe(id);
    await save(hass, (w) => ({ ...w, appearance: { ...w.appearance, mode: "dark" } }));
    expect(allSettings().views.map((v) => v.appearance.mode)).toEqual(["auto", "dark"]);
    expect(allSettings().views[0].tabs).toHaveLength(DEMO_TABS.length);
    addView(hass, "standard");
    expect(names()[2]).toBe("Kopie van Standaard 2");
  });
  it("changes only the view that is shown, and a reset only empties that one", async () => {
    const id = addView(hass, "standard");
    setPreview(id);
    await resetSettings(hass);
    expect(allSettings().views[1].tabs).toBeNull();
    expect(allSettings().views[0].tabs).toHaveLength(DEMO_TABS.length);
  });
  it("renames, ignoring an empty name", async () => {
    await renameView(hass, "standard", "  Telefoon ");
    expect(names()).toEqual(["Telefoon"]);
    await renameView(hass, "standard", "   ");
    expect(names()).toEqual(["Telefoon"]);
  });
  it("keeps one view, and people of a removed view see the first again", async () => {
    await removeView(hass, "standard");
    expect(names()).toHaveLength(1);
    const id = addView(hass, "standard");
    await assignView(hass, "tab", id);
    expect(assignedTo(allSettings(), "tab")).toBe(id);
    await removeView(hass, id);
    expect(allSettings().assign).toEqual({});
    expect(assignedTo(allSettings(), "tab")).toBe("standard");
  });
  it("assigns per user and takes the assignment back for the first view", async () => {
    const id = addView(hass, "standard");
    await assignView(hass, "tab", id);
    expect(stored.assign).toEqual({ tab: id });
    await assignView(hass, "tab", "standard");
    expect(stored.assign).toEqual({});
  });
  it("rolls back when Home Assistant refuses", async () => {
    const before = structuredClone(allSettings());
    await renameView({ callWS: async () => Promise.reject({ message: "Unauthorized" }) }, "standard", "Nee");
    expect(allSettings()).toEqual(before);
  });
});

describe("accounts for the assignment", () => {
  it("lists real accounts only, and gives null when Home Assistant refuses", async () => {
    const users = await loadUsers({
      callWS: async () => [
        { id: "1", name: "A", is_active: true, group_ids: ["system-admin"] },
        { id: "2", username: "tablet", is_active: true, system_generated: false },
        { id: "3", name: "Supervisor", system_generated: true },
        { id: "4", name: "Uit", is_active: false },
      ],
    });
    expect(users).toEqual([{ id: "1", name: "A", admin: true }, { id: "2", name: "tablet", admin: false }]);
    expect(await loadUsers({ callWS: async () => Promise.reject({ code: "unauthorized" }) })).toBeNull();
  });
});

describe("back-up with views", () => {
  it("restores all views and assignments from the text", async () => {
    const id = addView(hass, "standard");
    await assignView(hass, "tab", id);
    const text = exportSettings();
    const before = structuredClone(allSettings());
    await saveAll(hass, () => ({ views: [] }));
    expect(await importSettings(hass, text)).toBe(true);
    expect(allSettings()).toEqual(before);
  });
  it("puts an old text (one layout) into the view that is shown and leaves the others alone", async () => {
    const id = addView(hass, "standard");
    setPreview(id);
    const old = JSON.stringify({ tabs: [{ id: "x", name: "X", groups: [] }] });
    expect(await importSettings(hass, old)).toBe(true);
    expect(allSettings().views[1].tabs.map((t) => t.id)).toEqual(["x"]);
    expect(allSettings().views[0].tabs).toHaveLength(DEMO_TABS.length);
  });
  it("refuses text without a layout", async () => {
    for (const text of ['{"views":[]}', '{"views":[{"id":"a","name":"A"}]}', "[]"]) expect(await importSettings(hass, text)).toBe(false);
  });
});

describe("previewing another view", () => {
  const me = { ...hass, user: { id: "me" } };
  beforeEach(() => setUserId("me"));
  it("ends when you choose a view for yourself, but not when you choose one for someone else", async () => {
    const id = addView(me, "standard");
    await assignView(me, "me", id);
    setPreview("standard");
    expect(settings().id).toBe("standard");
    await assignView(me, "other", id);
    expect(settings().id).toBe("standard"); // someone else's choice does not change what you look at
    await assignView(me, "me", "standard");
    expect(settings().id).toBe("standard");
    setPreview(id);
    await assignView(me, "me", id);
    expect(settings().id).toBe(id);
    setPreview("standard");
    await assignView(me, "me", id);
    expect(settings().id).toBe(id); // the preview is gone, you see your own choice
  });
});
