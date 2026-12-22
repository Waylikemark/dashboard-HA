import { describe, expect, it } from "vitest";
import { timeTicks, unitSuffix, valueTicks } from "../src/components/Detail/axis.js";
import { sanitize } from "../src/settings/store.js";

const HOUR = 3600_000;
const texts = (list) => list.map((k) => k.text);

describe("labels along a graph", () => {
  it("gives round values inside the graph, all written the same way", () => {
    expect(texts(valueTicks(5.8, 9.3))).toEqual(["6", "7", "8", "9"]);
    expect(texts(valueTicks(20.1, 21.3))).toEqual(["20,5", "21,0"]);
    expect(texts(valueTicks(-3, 3))).toEqual(["-2", "0", "2"]);
    expect(texts(valueTicks(0, 2300))).toEqual(["0", "1.000", "2.000"]);
    expect(valueTicks(5, 5)).toEqual([]);
    for (const [lo, hi] of [[0.01, 0.017], [18, 18.4], [97, 1203], [-20, 41]]) {
      const t = valueTicks(lo, hi);
      expect(t.length).toBeGreaterThanOrEqual(2);
      expect(t.length).toBeLessThanOrEqual(5);
      expect(new Set(texts(t)).size).toBe(t.length);
      expect(t.every((k) => k.v >= lo - 1e-9 && k.v <= hi + 1e-9)).toBe(true);
    }
  });
  it("puts a short unit behind the number", () => {
    expect(["°C", "%", "W", "kWh", "µg/m³", undefined].map(unitSuffix)).toEqual(["°", "%", " W", " kWh", "", ""]);
  });
  it("gives round times for every period", () => {
    const end = new Date(2026, 11, 22, 11, 40).getTime();
    expect(texts(timeTicks(end - 6 * HOUR, end))).toEqual(["06:00", "08:00", "10:00"]);
    expect(texts(timeTicks(end - 24 * HOUR, end))).toEqual(["12:00", "18:00", "00:00", "06:00"]);
    expect(timeTicks(end - 168 * HOUR, end)).toHaveLength(7);
    expect(new Date(timeTicks(end - 168 * HOUR, end)[0].t).getHours()).toBe(0);
  });
  it("is on by default and can be turned off", () => {
    expect(sanitize({}).appearance.graphLabels).toBe(true);
    expect(sanitize({ appearance: { graphLabels: false } }).appearance.graphLabels).toBe(false);
  });
});
