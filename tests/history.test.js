import { describe, expect, it } from "vitest";
import { answerFor } from "../src/components/Detail/useRemote.js";
import { pointOf, since } from "../src/components/Detail/history.js";

describe("the history runs on while the sheet is open", () => {
  it("moves the period on and keeps what was the case at its start", () => {
    const points = [{ t: 100, s: "1" }, { t: 200, s: "2" }, { t: 300, s: "3" }];
    expect(since(points, 250)).toEqual([{ t: 250, s: "2" }, { t: 300, s: "3" }]);
    expect(since(points, 50)).toEqual(points); // nothing invented before the first report
  });
  it("adds exactly what was reported, at the time it was reported", () => {
    const at = "2026-12-22T19:00:00.000Z", t = Date.parse(at);
    expect(pointOf({ state: "21.5", last_updated: at, attributes: {} }, false)).toEqual({ t, s: "21.5" });
    const heat = { current_temperature: 20, temperature: 21, hvac_action: "heating" };
    expect(pointOf({ state: "heat", last_updated: at, attributes: heat }, true)).toEqual({ t, state: "heat", current: 20, target: 21, action: "heating" });
    expect(pointOf({ state: "unavailable", last_updated: at, attributes: heat }, true)).toEqual({ t, state: "unavailable", current: null, target: null, action: null });
    expect(pointOf({ state: "1", attributes: {} }, false)).toBe(null);
  });
});

describe("while another period is being loaded", () => {
  const state = { key: "24", subject: "sensor.a", of: { hours: 24 }, data: [1], failed: false };
  it("keeps the previous answer, and says what it was asked for", () => {
    expect(answerFor(state, "168", "sensor.a")).toMatchObject({ data: [1], of: { hours: 24 }, loading: true });
    expect(answerFor(state, "24", "sensor.a")).toMatchObject({ data: [1], loading: false });
  });
  it("never shows the answer of another entity, or an old error", () => {
    expect(answerFor(state, "168", "sensor.b")).toEqual({ data: null, failed: false, loading: true });
    expect(answerFor({ ...state, data: null, failed: true }, "168", "sensor.a")).toEqual({ data: null, failed: false, loading: true });
    expect(answerFor(null, "24", "sensor.a").data).toBe(null);
  });
});
