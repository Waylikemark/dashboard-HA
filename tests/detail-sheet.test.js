// The detail sheet: its two heights, and which info belongs to which entity.
import { describe, expect, it } from "vitest";
import { mediumHeight, settle, velocityOf, visual } from "../src/components/Detail/detents.js";
import { activityRows, downsample, hasActivity, historyKind, numbers, parseHistory, shares, stats, timeline, tone } from "../src/components/Detail/history.js";

const make = (entity_id, state = "on", attributes = {}) => ({ entity_id, state, attributes });

describe("sheet heights", () => {
  const medium = 500, full = 780;
  it("slides down under medium and stretches only a little above full", () => {
    expect(visual(400, medium, full)).toEqual({ height: 500, shift: 100 });
    expect(visual(600, medium, full)).toEqual({ height: 600, shift: 0 });
    expect(visual(1200, medium, full).height).toBeLessThanOrEqual(full + 24);
  });
  it("goes to the nearest height when you let go", () => {
    expect(settle({ height: 520, medium, full })).toBe("medium");
    expect(settle({ height: 700, medium, full })).toBe("full");
  });
  it("a flick decides when you stop in between", () => {
    expect(settle({ height: 560, velocity: 1500, medium, full })).toBe("full");
    expect(settle({ height: 700, velocity: -1500, medium, full })).toBe("medium");
  });
  it("closes when pulled far down or flicked down from medium", () => {
    expect(settle({ height: 300, medium, full })).toBe("close");
    expect(settle({ height: 480, velocity: -2500, medium, full })).toBe("close");
    expect(settle({ height: 450, medium, full })).toBe("medium");
  });
  it("leaves room above medium so there is always something to pull up", () => {
    expect(mediumHeight(900, 780)).toBe(724);
    expect(mediumHeight(400, 780)).toBe(400);
  });
  it("reads the speed of the last moment, upward positive", () => {
    const up = [{ t: 0, y: 500 }, { t: 50, y: 470 }, { t: 100, y: 440 }];
    expect(velocityOf(up)).toBeCloseTo(600);
    expect(velocityOf([{ t: 0, y: 5 }])).toBe(0);
    expect(velocityOf([...up, { t: 250, y: 440 }])).toBe(0);
  });
});

describe("which info fits which entity", () => {
  it("numbers get a graph, states a timeline", () => {
    expect(historyKind(make("sensor.t", "21", { unit_of_measurement: "°C" }))).toBe("graph");
    expect(historyKind(make("sensor.kuma", "up", { device_class: "enum" }))).toBe("timeline");
    expect(historyKind(make("light.a"))).toBe("timeline");
    expect(historyKind(make("binary_sensor.d", "off"))).toBe("timeline");
  });
  it("an unavailable measurement is still a graph", () => {
    expect(historyKind(make("sensor.t", "unavailable", { unit_of_measurement: "°C" }))).toBe("graph");
  });
  it("buttons and scripts have only activity, timestamps and weather nothing", () => {
    expect(historyKind(make("script.s", "off"))).toBeNull();
    expect(hasActivity(make("script.s", "off"))).toBe(true);
    expect(historyKind(make("sensor.klaar", "2026-01-01T10:00:00+00:00", { device_class: "timestamp" }))).toBeNull();
    expect(hasActivity(make("sensor.klaar", "x", { device_class: "timestamp" }))).toBe(false);
    expect(historyKind(make("weather.thuis", "sunny"))).toBeNull();
  });
  it("measurements are not in the logbook, so no activity", () => {
    expect(hasActivity(make("sensor.t", "21", { unit_of_measurement: "°C" }))).toBe(false);
  });
});

describe("reading history", () => {
  const start = 1_000_000_000_000, end = start + 24 * 3600_000;
  const raw = [{ s: "up", lu: start / 1000 - 600 }, { s: "down", lu: (start + 6 * 3600_000) / 1000 }, { s: "down", lu: (start + 7 * 3600_000) / 1000 }, { s: "up", lc: (start + 8 * 3600_000) / 1000, lu: (start + 9 * 3600_000) / 1000 }];
  it("moves the first point to the start and sorts", () => {
    const points = parseHistory([...raw].reverse(), start);
    expect(points[0]).toEqual({ t: start, s: "up" });
    expect(points.at(-1).t).toBe(start + 8 * 3600_000); // last_changed wins over last_updated
  });
  it("merges equal states into stretches that cover the whole period", () => {
    const segments = timeline(parseHistory(raw, start), start, end);
    expect(segments.map((s) => s.state)).toEqual(["up", "down", "up"]);
    expect(segments[0].from).toBe(start);
    expect(segments.at(-1).to).toBe(end);
  });
  it("keeps an unrecorded start as missing data and includes it in percentages", () => {
    const segments = timeline([{ t: start + 6 * 3600_000, s: "up" }], start, end);
    expect(segments).toEqual([
      { state: null, from: start, to: start + 6 * 3600_000 },
      { state: "up", from: start + 6 * 3600_000, to: end },
    ]);
    expect(shares(segments)).toEqual([
      { state: "up", share: 0.75 },
      { state: null, share: 0.25 },
    ]);
  });
  it("shares add up to one, largest first", () => {
    const list = shares(timeline(parseHistory(raw, start), start, end));
    expect(list[0].state).toBe("up");
    expect(list.reduce((s, x) => s + x.share, 0)).toBeCloseTo(1);
    expect(list[1].share).toBeCloseTo(2 / 24);
  });
  it("no history gives no shares", () => {
    expect(shares(timeline([], start, end))).toEqual([]);
  });
  it("numbers: ignores what is not a number and thins out", () => {
    const series = numbers([{ t: 1, s: "20" }, { t: 2, s: "unavailable" }, { t: 3, s: "22.5" }]);
    expect(series).toEqual([{ t: 1, v: 20 }, { t: 3, v: 22.5 }]);
    expect(stats(series)).toEqual({ min: 20, max: 22.5, avg: 21.25 });
    expect(stats([])).toBeNull();
    const withPeak = Array.from({ length: 101 }, (_, i) => ({ t: i, v: i === 50 ? 1000 : 0 }));
    expect(stats(withPeak)).toEqual({ min: 0, max: 1000, avg: 1000 / 101 });
    expect(stats(downsample(withPeak))).not.toEqual(stats(withPeak));
    const many = Array.from({ length: 500 }, (_, i) => ({ t: i, v: i }));
    expect(downsample(many, 50)).toHaveLength(50);
    expect(downsample(many.slice(0, 10), 50)).toHaveLength(10);
  });
  it("logbook: newest first, in milliseconds, limited", () => {
    const rows = activityRows([{ when: 100, state: "on" }, { when: 300, state: "off" }, { when: 200 }, { state: "x" }], 2);
    expect(rows.map(({ t, state }) => ({ t, state }))).toEqual([{ t: 300000, state: "off" }, { t: 200000, state: null }]);
  });
  it("keeps custom logbook messages and only marks execution events as executed", () => {
    const rows = activityRows([
      { when: 100, message: "Aangepast bericht" },
      { when: 200, domain: "script" },
      { when: 300 },
    ]);
    expect(rows.map(({ message, execution }) => ({ message, execution }))).toEqual([
      { message: null, execution: false },
      { message: null, execution: true },
      { message: "Aangepast bericht", execution: false },
    ]);
  });
  it("colours: up is green, down red, unavailable apart", () => {
    expect(tone("up", "sensor")).toBe("green");
    expect(tone("down", "sensor")).toBe("red");
    expect(tone("unavailable", "light")).toBe("label-3");
    expect(tone("on", "light")).toBe("yellow");
    expect(tone("on", "switch")).toBe("blue");
    expect(tone("something odd", "sensor")).toBe(tone("something odd", "sensor"));
  });
});
