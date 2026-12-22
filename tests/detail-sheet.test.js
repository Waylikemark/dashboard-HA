// The detail sheet: its two heights, and which info belongs to which entity.
import { describe, expect, it } from "vitest";
import { mediumHeight, progress, settle, velocityOf, visual } from "../src/components/Detail/detents.js";
import { activityRows, at, climateSeries, linePath, thin, hasActivity, historyKind, numbers, parseClimate, parseHistory, segmentAt, shares, average, hasAverage, stats, timeline, tone } from "../src/components/Detail/history.js";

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
    expect(stats(series)).toEqual({ min: 20, max: 22.5 });
    expect(stats([])).toBeNull();
    const withPeak = Array.from({ length: 101 }, (_, i) => ({ t: i, v: i === 50 ? 1000 : 0 }));
    expect(stats(withPeak)).toEqual({ min: 0, max: 1000 });
    const many = Array.from({ length: 500 }, (_, i) => ({ t: i, v: i }));
    expect(thin(many, 50).length).toBeLessThanOrEqual(150);
    expect(thin(many.slice(0, 10), 50)).toHaveLength(10);
  });
  it("a short peak stays, at its own moment, and nothing is averaged", () => {
    const series = Array.from({ length: 1440 }, (_, i) => ({ t: i, v: i === 700 ? 100 : i === 900 ? -5 : 10 + (i % 2) }));
    const kept = thin(series, 60);
    expect(kept).toContainEqual({ t: 700, v: 100 });
    expect(kept).toContainEqual({ t: 900, v: -5 });
    expect(kept.every((p) => series[p.t].v === p.v)).toBe(true);
    expect(kept.map((p) => p.t)).toEqual([...kept.map((p) => p.t)].sort((a, b) => a - b));
  });
  it("the line stays level until the next report and never goes past a value", () => {
    const same = (n) => n;
    expect(linePath([{ t: 0, v: 0 }, { t: 50, v: 20 }, { t: 100, v: 20 }], same, same, 6)).toBe("M0.0,0.0 H50.0 C53.0,0.0 53.0,20.0 56.0,20.0 H100.0");
    expect(linePath([{ t: 0, v: 0 }, { t: 50, v: 20 }, { t: 52, v: 0 }, { t: 100, v: 0 }], same, same, 6)).toContain("C51.0,0.0 51.0,20.0 52.0,20.0"); // a peak of 2 wide still reaches 20
    expect(linePath([{ t: 0, v: 5 }, { t: 9, v: 5 }], same, same)).toBe("M0.0,5.0 H9.0");
  });
  it("the average counts how long a value lasted, not how often it was reported", () => {
    const HOUR = 3600_000;
    // a washing machine: 23 hours off (one report), then an hour of 2000 W with a report every minute
    const wash = [{ t: 0, v: 0 }, ...Array.from({ length: 60 }, (_, i) => ({ t: 23 * HOUR + i * 60_000, v: 2000 }))];
    expect(average(wash, 24 * HOUR)).toBeCloseTo(2000 / 24);
    expect(average([{ t: 0, v: 10 }, { t: HOUR, v: null }, { t: 9 * HOUR, v: 20 }], 10 * HOUR)).toBe(15); // unavailable: does not count
    expect(average([{ t: 0, v: NaN }], HOUR)).toBeNull();
    expect(average([], HOUR)).toBeNull();
  });
  it("a meter or a direction has no average", () => {
    const e = (state_class) => ({ attributes: { state_class } });
    expect(["measurement", undefined, "total", "total_increasing", "measurement_angle"].map((c) => hasAverage(e(c)))).toEqual([true, true, false, false, false]);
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

describe("sheet progress and thermostat graph", () => {
  it("progress runs from medium (0) to full (1)", () => {
    expect(progress(500, 500, 780)).toBe(0);
    expect(progress(640, 500, 780)).toBe(0.5);
    expect(progress(900, 500, 780)).toBe(1);
    expect(progress(300, 500, 780)).toBe(0);
    expect(progress(780, 780, 780)).toBe(1); // there is no medium: always full
  });

  const start = 1_000_000, end = start + 10_000;
  const raw = [
    { s: "heat", lu: start / 1000 - 5, a: { current_temperature: 19.1, temperature: 20, hvac_action: "idle" } },
    { s: "heat", lc: (start - 5000) / 1000, lu: (start + 2000) / 1000, a: { current_temperature: 19.4, temperature: 20, hvac_action: "heating" } },
    { s: "heat", lc: (start - 5000) / 1000, lu: (start + 4000) / 1000 }, // no attributes: keeps what was known
    { s: "heat", lu: (start + 6000) / 1000, a: { current_temperature: 20.2, temperature: 21, hvac_action: "idle" } },
  ];
  it("uses the time of the update and carries attributes forward", () => {
    const p = parseClimate(raw, start);
    expect(p.map((x) => x.t)).toEqual([start, start + 2000, start + 4000, start + 6000]);
    expect(p[2]).toMatchObject({ current: 19.4, target: 20, action: "heating" });
  });
  it("makes lines, steps and heating stretches", () => {
    const s = climateSeries(parseClimate(raw, start), start, end);
    expect(s.current.map((x) => x.v)).toEqual([19.1, 19.4, 19.4, 20.2, 20.2]);
    expect(s.target).toEqual([{ t: start, v: 20 }, { t: start + 6000, v: 21 }]); // only the changes
    expect(s.heating).toEqual([{ from: start + 2000, to: start + 6000 }]);
    expect(s.cooling).toEqual([]);
    expect(s.reportsAction).toBe(true);
  });
  it("preserves measurement and target gaps as separate series", () => {
    const points = parseClimate([
      { s: "heat", lu: start / 1000, a: { current_temperature: 19, temperature: 20 } },
      { s: "heat", lu: (start + 2000) / 1000, a: { current_temperature: null, temperature: null } },
      { s: "heat", lu: (start + 4000) / 1000, a: { current_temperature: 21, temperature: 20 } },
    ], start);
    const s = climateSeries(points, start, end);
    expect(s.current).toEqual([
      { t: start, v: 19 },
      { t: start + 2000, v: null },
      { t: start + 4000, v: 21 },
      { t: end, v: 21, projected: true },
    ]);
    expect(s.target).toEqual([{ t: start, v: 20 }, { t: start + 2000, v: null }, { t: start + 4000, v: 20 }]);
  });
  it("does not report heating or cooling while unavailable or unknown", () => {
    const points = parseClimate([
      { s: "heat", lu: start / 1000, a: { current_temperature: 19, temperature: 20, hvac_action: "heating" } },
      { s: "unavailable", lu: (start + 2000) / 1000 },
      { s: "unknown", lu: (start + 4000) / 1000, a: { current_temperature: 19, temperature: 20, hvac_action: "cooling" } },
      { s: "heat", lu: (start + 6000) / 1000, a: { current_temperature: 19, temperature: 20, hvac_action: "idle" } },
    ], start);
    const s = climateSeries(points, start, end);
    expect(s.heating).toEqual([{ from: start, to: start + 2000 }]);
    expect(s.cooling).toEqual([]);
    expect(s.reportsAction).toBe(true);
    expect(s.current).toEqual([
      { t: start, v: 19 },
      { t: start + 2000, v: null },
      { t: start + 4000, v: null },
      { t: start + 6000, v: 19 },
      { t: end, v: 19, projected: true },
    ]);
  });
  it("extends a constant measured temperature to the period end", () => {
    const points = parseClimate([{ s: "heat", lu: start / 1000, a: { current_temperature: 20, temperature: 21 } }], start);
    expect(climateSeries(points, start, end).current).toEqual([
      { t: start, v: 20 },
      { t: end, v: 20, projected: true },
    ]);
  });
  it("does not extend an unavailable or unknown temperature", () => {
    const points = parseClimate([
      { s: "heat", lu: start / 1000, a: { current_temperature: 20 } },
      { s: "unavailable", lu: (start + 2000) / 1000 },
    ], start);
    expect(climateSeries(points, start, end).current).toEqual([
      { t: start, v: 20 },
      { t: start + 2000, v: null },
    ]);
  });
  it("a thermostat that does not report what it does has no heating band", () => {
    const s = climateSeries(parseClimate([{ s: "heat", lu: start / 1000, a: { current_temperature: 20, temperature: 21 } }], start), start, end);
    expect(s.reportsAction).toBe(false);
    expect(s.heating).toEqual([]);
  });
  it("a thermostat gets its own kind of graph", () => {
    expect(historyKind(make("climate.a", "heat"))).toBe("climate");
  });
  it("measurements without value are skipped", () => {
    const s = climateSeries(parseClimate([{ s: "off", lu: start / 1000, a: { current_temperature: null, temperature: "" } }], start), start, end);
    expect(s.current).toEqual([{ t: start, v: null }]);
    expect(s.target).toEqual([]);
  });
});

describe("the value at a moment (drag over a graph)", () => {
  const list = [{ t: 10, v: 1 }, { t: 20, v: 2 }, { t: 30, v: 3 }];
  it("is the last thing reported at or before it, never something in between", () => {
    expect(at(list, 25)).toEqual({ t: 20, v: 2 });
    expect(at(list, 20)).toEqual({ t: 20, v: 2 });
    expect(at(list, 1000)).toEqual({ t: 30, v: 3 });
  });
  it("is nothing before the first record", () => {
    expect(at(list, 5)).toBeNull();
    expect(at([], 5)).toBeNull();
  });
  it("keeps unavailable reports in the lookup without adding them to numeric values", () => {
    const points = [{ t: 10, s: "20" }, { t: 20, s: "unavailable" }, { t: 30, s: "22.5" }];
    expect(at(points, 25)).toEqual({ t: 20, s: "unavailable" });
    expect(numbers(points)).toEqual([{ t: 10, v: 20 }, { t: 30, v: 22.5 }]);
  });
  it("finds the stretch of a timeline, also at the very end", () => {
    const segments = [{ state: "up", from: 0, to: 50 }, { state: "down", from: 50, to: 80 }];
    expect(segmentAt(segments, 10).state).toBe("up");
    expect(segmentAt(segments, 50).state).toBe("down");
    expect(segmentAt(segments, 80).state).toBe("down");
    expect(segmentAt(segments, -1)).toBeNull();
    expect(segmentAt([], 5)).toBeNull();
  });
});

describe("a sheet with no real medium (tall controls)", () => {
  const full = 780, medium = 724; // opens full; medium is only 56px lower
  it("closes with a short pull down instead of a third of the sheet", () => {
    expect(settle({ height: 600, medium, full, requiresFull: true })).toBe("close");
    expect(settle({ height: 760, medium, full, requiresFull: true })).toBe("full");
    expect(settle({ height: 700, velocity: -1200, medium, full, requiresFull: true })).toBe("close");
  });
  it("a normal sheet still has its medium", () => {
    expect(settle({ height: 600, medium: 500, full })).toBe("medium");
  });
  it("keeps the medium even when it is close to full", () => {
    expect(settle({ height: 700, medium: mediumHeight(710, full), full, requiresFull: false })).toBe("medium");
    expect(settle({ height: 700, medium, full, requiresFull: false })).toBe("medium");
  });
});
