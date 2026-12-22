import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { trendRuns } from "../src/components/Detail/history.js";
import { chooseControls, graphHoursOf, possibleControls, visibleControls } from "../src/components/Tile/controls.js";
import { NEW_TAB, addGroup, addTab, currentTabs } from "../src/settings/layout.js";
import { HassProvider } from "../src/hass/HassContext.jsx";
import Tile from "../src/components/Tile/Tile.jsx";
import { loadSettings } from "./loaded.js";

loadSettings();

const p = (t, s) => ({ t, s: String(s) });
const temperature = { entity_id: "sensor.t", state: "6.2", attributes: { unit_of_measurement: "°C" } };

describe("the line of the graph in a tile", () => {
  it("starts with what was already known and runs on to now", () => {
    expect(trendRuns([p(-5, 4), p(10, 5), p(40, 6)], 0, 100)).toEqual([[{ t: 0, v: 4 }, { t: 10, v: 5 }, { t: 40, v: 6 }, { t: 100, v: 6 }]]);
    expect(trendRuns([p(0, 5)], 0, 100)).toEqual([[{ t: 0, v: 5 }, { t: 100, v: 5 }]]);
  });
  it("keeps a gap where the sensor could not be reached, and does not run on while it still cannot", () => {
    expect(trendRuns([p(0, 5), p(20, "unavailable"), p(60, 7)], 0, 100)).toEqual([[{ t: 0, v: 5 }, { t: 20, v: 5 }], [{ t: 60, v: 7 }, { t: 100, v: 7 }]]);
    expect(trendRuns([p(0, 5), p(20, "unknown")], 0, 100)).toEqual([[{ t: 0, v: 5 }, { t: 20, v: 5 }]]);
    expect(trendRuns([p(0, "unavailable")], 0, 100)).toEqual([]);
    expect(trendRuns([], 0, 100)).toEqual([]);
  });
  it("draws fewer points, but keeps the first and the current value exact", () => {
    const [run] = trendRuns(Array.from({ length: 5000 }, (_, i) => p(i, i % 7)), 0, 4999);
    expect(run.length).toBeLessThan(190); // at most three per piece of time
    expect(run[0]).toEqual({ t: 0, v: 0 });
    expect(run.at(-1)).toEqual({ t: 4999, v: 4999 % 7 });
  });
});

describe("graph as part of a tile", () => {
  it("is offered for measurements only", () => {
    expect(possibleControls(temperature)).toEqual(["graph"]);
    for (const e of [
      { entity_id: "sensor.s", state: "online", attributes: {} },
      { entity_id: "sensor.d", state: "2026-12-22T10:00:00+00:00", attributes: { device_class: "timestamp" } },
      { entity_id: "binary_sensor.b", state: "on", attributes: {} },
    ]) expect(possibleControls(e)).toEqual([]);
  });
  it("makes the tile higher when turned on, and lower when turned off", () => {
    const on = chooseControls({ id: "a", entity: "sensor.t" }, temperature, ["graph"]);
    expect(on.rows).toBe(2);
    expect(visibleControls(on, temperature)).toEqual(["graph"]);
    const off = chooseControls(on, temperature, []);
    expect(off.rows).toBe(1);
    expect(visibleControls(off, temperature)).toEqual([]);
  });
  it("shows 24 hours unless another period was chosen", () => {
    expect(graphHoursOf({})).toBe(24);
    expect(graphHoursOf({ graphHours: 12 })).toBe(12);
    expect(graphHoursOf({ graphHours: 5 })).toBe(24);
  });
  it("draws nothing before the history is in, and nothing for a sensor that cannot be reached", () => {
    const html = (e) => renderToStaticMarkup(<HassProvider value={{ hass: { states: { [e.entity_id]: e } } }}><Tile tile={{ id: "a", entity: e.entity_id, rows: 2 }} /></HassProvider>);
    expect(html(temperature)).not.toContain("<svg viewBox=\"0 0 300 100\"");
    expect(html({ ...temperature, state: "unavailable" })).toContain("Niet bereikbaar");
    expect(html({ ...temperature, state: "unavailable" })).not.toContain("tile-graph");
  });
});

describe("names of new things", () => {
  it("a new tab has the example name, a new group has no heading yet", () => {
    const hass = { callWS: async () => null };
    const tab = addTab(hass), group = addGroup(hass, tab);
    const t = currentTabs().find((x) => x.id === tab);
    expect(t.name).toBe(NEW_TAB);
    expect(t.groups.find((g) => g.id === group).name).toBe("");
  });
});
