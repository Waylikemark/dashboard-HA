import { beforeEach, describe, expect, it } from "vitest";
import { save, resetSettings, settings, allSettings, sanitize } from "../src/settings/store.js";
import { DEFAULT_TABS } from "../src/settings/defaultLayout.js";
import { DEMO_TABS } from "../src/dev/demoLayout.js";
import { exportSettings, importSettings } from "../src/settings/backup.js";
import { sizeOf } from "../src/components/Tile/size.js";
import { chooseControls, controlLayout, possibleControls, setInline, visibleControls } from "../src/components/Tile/controls.js";
import { actionsOf } from "../src/components/Tile/tapActions.js";
import * as I from "../src/settings/layout.js";
import { initialStates } from "../src/dev/demoHome.js";
import { iconById } from "../src/icons/index.js";
import { loadSettings } from "./loaded.js";

loadSettings();

let stored;
const hass = { states: initialStates, callWS: async (m) => void (stored = m.value) };
const tab = (id) => I.currentTabs().find((t) => t.id === id);
beforeEach(() => save(hass, () => ({ tabs: structuredClone(DEMO_TABS) })));

describe("demo layout", () => {
  const tiles = DEMO_TABS.flatMap((t) => t.groups.flatMap((g) => g.tiles)).flatMap((x) => x.members ?? [x]);
  it("has a tab per room, starting with home", () => {
    expect(DEMO_TABS.map((t) => t.name)).toEqual(["Thuis", "Woonkamer", "Keuken", "Slaapkamer", "Bijkeuken", "Stofzuiger", "F1"]);
  });
  it("only uses known icons and entities from the demo home", () => {
    for (const x of [...DEMO_TABS, ...tiles]) if (x.icon) expect(iconById(x.icon), x.icon).toBeTruthy();
    for (const x of tiles) if (!I.isHeading(x) && !I.isF1(x)) expect(initialStates[x.entity], x.entity).toBeTruthy();
  });
});

describe("changing the layout", () => {
  it("starts empty; the first change copies the default layout and leaves the original intact", async () => {
    await resetSettings(hass);
    expect(I.currentTabs()).toBe(DEFAULT_TABS);
    I.updateTab(hass, "home", (t) => ({ ...t, name: "Begin" }));
    expect(tab("home").name).toBe("Begin");
    expect(stored.views[0].tabs).toHaveLength(1);
    expect(DEFAULT_TABS[0].name).toBe("Thuis");
  });
  it("adds, moves and removes a tab, group and tile", () => {
    const t = I.addTab(hass);
    const g = I.addGroup(hass, t);
    I.addTile(hass, t, g, "light.demo_hanglamp");
    const tile = tab(t).groups[0].tiles[0];
    expect(tile.entity).toBe("light.demo_hanglamp");
    I.moveTile(hass, t, g, tile.id, "kitchen/light");
    expect(tab(t).groups[0].tiles).toEqual([]);
    expect(tab("kitchen").groups[0].tiles.map((x) => x.entity)).toEqual(["light.demo_keukenkastjes", "light.demo_hanglamp"]);
    I.removeTab(hass, t);
    expect(tab(t)).toBeUndefined();
  });
  it("the last tab always remains", () => {
    for (const { id } of DEMO_TABS) I.removeTab(hass, id);
    expect(I.currentTabs()).toHaveLength(1);
  });
  it("a failed save restores the previous layout", async () => {
    const broken = { ...hass, callWS: () => Promise.reject(new Error("no")) };
    await save(broken, (w) => ({ ...w, weather: "weather.x" }));
    expect(settings().weather).toBeNull();
  });
  it("damaged storage does not crash", () => {
    expect(sanitize(null).tabs).toBeNull();
    expect(sanitize({ tabs: "x" }).tabs).toBeNull();
    expect(sanitize({ tabs: [{ id: "a", groups: [{ id: "b", tiles: [null, { id: "c" }] }, 3] }] }).tabs[0].groups).toEqual([{ id: "b", name: "", tiles: [] }]);
  });
  it("bundle: a separate tile moves in, and splitting up keeps name and order", () => {
    const g = () => tab("living-room").groups[1].tiles;
    const id = I.addBundle(hass, "living-room", "covers");
    I.setMember(hass, "living-room", "covers", id, "cover.demo_zonwering", true);
    expect(g().some((x) => x.entity === "cover.demo_zonwering")).toBe(false);
    expect(g().at(-1).members).toMatchObject([{ entity: "cover.demo_zonwering", name: "Luifel" }]);
    I.splitBundle(hass, "living-room", "covers", id);
    expect(g().at(-1)).toMatchObject({ entity: "cover.demo_zonwering", name: "Luifel" });
  });
  it("size: default per kind, nonsense falls back", () => {
    expect(sizeOf({ entity: "light.a" })).toEqual({ columns: 6, rows: 1 });
    expect(sizeOf({ entity: "cover.a" })).toEqual({ columns: 12, rows: 1 });
    expect(sizeOf({ entity: "light.a", columns: 5, rows: 99 })).toEqual({ columns: 6, rows: 6 });
  });
  it("appearance: glass and automatic by default; nonsense falls back", () => {
    expect(sanitize({ appearance: { mode: "x" } }).appearance).toEqual({ mode: "auto", background: "tab", glass: true, graphLabels: true });
  });
  it("condition: resume only while paused", () => {
    const resume = DEMO_TABS[2].groups[1].tiles.at(-1);
    expect(I.shouldShow(hass, resume)).toBe(false);
    expect(I.shouldShow({ states: { "sensor.demo_oven_operation_state": { state: "pause" } } }, resume)).toBe(true);
  });
});

describe("controls in a tile", () => {
  const colorLamp = initialStates["light.demo_tv_meubel"], dimmable = initialStates["light.demo_hoeklamp"], cover = initialStates["cover.demo_zonwering"];
  const lamp = { id: "a", entity: "light.demo_tv_meubel" };
  it("only shows what the device can do", () => {
    expect(possibleControls(dimmable)).toEqual(["brightness"]);
    expect(possibleControls(colorLamp)).toEqual(["brightness", "swatches", "colorTemp", "color", "effect"]);
    expect(possibleControls(initialStates["light.demo_kerstboom"])).toEqual([]);
    expect(possibleControls(initialStates["sensor.demo_oven_operation_state"])).toEqual([]);
  });
  it("making it taller shows the next one each time", () => {
    expect([1, 2, 3].map((rows) => visibleControls({ ...lamp, rows }, colorLamp).length)).toEqual([0, 1, 2]);
  });
  it("choosing controls makes the tile grow and shrink along", () => {
    const on = chooseControls(lamp, colorLamp, ["color", "brightness"]);
    expect(on).toEqual({ ...lamp, rows: 3, controls: ["color", "brightness"] });
    expect(chooseControls(on, colorLamp, ["color"])).toEqual({ ...lamp, rows: 2, controls: ["color"] });
    expect(chooseControls(on, colorLamp, ["brightness"])).toEqual({ ...lamp, rows: 2 }); // same as automatic again
  });
  it("a lamp control can sit inline, beside the text, on one full-width row", () => {
    const inline = setInline(lamp, colorLamp, true);
    expect(inline).toMatchObject({ columns: 12, rows: 1, inline: true, controls: ["brightness"] });
    expect(controlLayout(inline, colorLamp)).toEqual({ beside: "brightness", below: [] });
    // Without "inline" a one-row lamp has nothing beside the text.
    expect(controlLayout({ ...lamp, columns: 12 }, colorLamp).beside).toBe(null);
    // Another control replaces it; two controls cannot stay inline.
    expect(chooseControls(inline, colorLamp, ["colorTemp"])).toMatchObject({ inline: true, controls: ["colorTemp"], rows: 1 });
    const two = chooseControls(inline, colorLamp, ["brightness", "colorTemp"]);
    expect(two.inline).toBeUndefined();
    expect(two.rows).toBe(3);
  });
  it("back to below gives the control its own row", () => {
    const back = setInline(setInline(lamp, colorLamp, true), colorLamp, false);
    expect(back.inline).toBeUndefined();
    expect(visibleControls(back, colorLamp)).toEqual(["brightness"]);
    expect(back.rows).toBe(2);
  });
  it("reselecting below leaves existing controls unchanged", () => {
    const below = { ...lamp, rows: 3, controls: ["brightness", "colorTemp"] };
    expect(setInline(below, colorLamp, false)).toBe(below);
  });
  it("cover buttons sit beside the text at full width, and can be removed", () => {
    const t = { id: "a", entity: "cover.demo_zonwering" };
    expect(visibleControls(t, cover)).toEqual(["buttons"]);
    expect(visibleControls({ ...t, columns: 6 }, cover)).toEqual([]);
    expect(visibleControls(chooseControls(t, cover, []), cover)).toEqual([]);
  });
});

describe("touch", () => {
  const lamp = { entity: "light.a" };
  it("default: a lamp toggles, a sensor and a cover open", () => {
    expect(actionsOf(lamp)).toEqual({ tap: "toggle", iconTap: "toggle", hold: "detail", doubleTap: "none" });
    expect(actionsOf({ entity: "cover.a" }).tap).toBe("detail");
    expect(actionsOf({ entity: "sensor.a" })).toMatchObject({ tap: "detail", hold: "detail" });
  });
  it("swapped per tile", () => {
    expect(actionsOf({ ...lamp, actions: { tap: "detail", hold: "toggle" } })).toMatchObject({ tap: "detail", iconTap: "detail", hold: "toggle" });
    expect(actionsOf({ entity: "script.a" }).tap).toBe("toggle");
    // a streaming box that can switch on and off: icon tap = on/off; a tap you set yourself still applies to the whole tile
    expect(actionsOf({ entity: "media_player.atv" }, true)).toEqual({ tap: "detail", iconTap: "power", hold: "detail", doubleTap: "none" });
    expect(actionsOf({ entity: "media_player.atv" }).iconTap).toBe("detail");
    expect(actionsOf({ entity: "media_player.atv", actions: { tap: "toggle" } }, true).iconTap).toBe("toggle");
  });
});

describe("backup", () => {
  it("restores exactly what was exported", async () => {
    await save(hass, (w) => ({ ...w, hiddenPeople: ["person.demo_sam"], appearance: { ...w.appearance, background: "ocean" } }));
    const text = exportSettings();
    const before = structuredClone(allSettings());
    await resetSettings(hass);
    expect(await importSettings(hass, text)).toBe(true);
    expect(allSettings()).toEqual(before);
    expect(stored).toEqual(before);
  });
  it("rejects anything that is not a layout and changes nothing", async () => {
    const before = settings();
    for (const text of ["", "hello", "{}", "null", "[]", '{"tabs":[]}', '{"tabs":"x"}']) expect(await importSettings(hass, text)).toBe(false);
    expect(settings()).toBe(before);
  });
});

describe("cover kinds", () => {
  it("follow the device class, and your own choice goes first", async () => {
    const { coverKindOf } = await import("../src/hass/covers.js");
    const cover = (device_class) => ({ attributes: { device_class } });
    expect(coverKindOf(cover("awning"))).toBe("awning");
    expect(coverKindOf(cover("garage"))).toBe("garage");
    expect(coverKindOf(cover("blind"))).toBe("shutter");
    expect(coverKindOf(cover(undefined))).toBe("shutter");
    expect(coverKindOf(cover("awning"), "curtain")).toBe("curtain");
    expect(coverKindOf(cover("awning"), "nonsense")).toBe("awning");
  });
});

describe("streamer icon", () => {
  it("is chosen for Apple TV style media players, but not for other players", async () => {
    const { entityIcon, iconById } = await import("../src/icons/index.js");
    const streamer = iconById("streamer");
    expect(entityIcon("media_player.apple_tv", { attributes: {} }, undefined, undefined)).toBe(streamer);
    expect(entityIcon("media_player.x", { attributes: { friendly_name: "Woonkamer AppleTV" } }, undefined, undefined)).toBe(streamer);
    expect(entityIcon("media_player.atv_bureau", { attributes: {} }, undefined, undefined)).toBe(streamer);
    expect(entityIcon("media_player.woonkamer", { attributes: { friendly_name: "Woonkamer" } }, undefined, undefined)).not.toBe(streamer);
    expect(entityIcon("media_player.dataverse", { attributes: {} }, undefined, undefined)).not.toBe(streamer);
  });
});

describe("Roermond icons", () => {
  it("can be picked, have unique ids and are never chosen by name", async () => {
    const { ICONS, entityIcon, iconById } = await import("../src/icons/index.js");
    expect(new Set(ICONS.map((i) => i.id)).size).toBe(ICONS.length);
    const ids = ["skyline-roermond", "munsterkerk", "cathedral", "cuypershuis", "town-hall"];
    for (const id of ids) expect(iconById(id), id).toBeTruthy();
    const landmarks = ids.map(iconById);
    for (const name of ["Munsterkerk", "Kathedraal", "Cuypershuis", "Stadhuis", "Roermond"]) {
      expect(landmarks).not.toContain(entityIcon("light.x", { attributes: { friendly_name: name } }, undefined, name));
    }
  });
});
