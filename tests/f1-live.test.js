import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { openRaceControl, problemText } from "../src/f1/connection.js";
import { DATASETS, EVENTS } from "../src/f1/contract.js";
import { sessionFrom, showsNow } from "../src/f1/session.js";
import { messageColor, shownMessages } from "../src/f1/raceControl.js";
import { penaltyText, rowsOfInvestigations } from "../src/f1/investigations.js";
import { documentsOf, parseDocument, safeUrl } from "../src/f1/documents.js";
import { canMeasure, delayEntities, outcomeText, setDelay, startMeasuring } from "../src/f1/delay.js";

const outside = { status: "unavailable", reason: "source_inactive", state: null, data: null };
const race = { status: "ready", data: { race_name: "X", race_date: "2026-09-13", race_start_utc: "2026-09-13T13:00:00Z" } };
const at = (time) => new Date(`2026-09-13T${time}:00Z`);

describe("is there a session?", () => {
  it("follows what F1 Sensor reports, also long after the planned end", () => {
    const s = sessionFrom({ status: "ready", state: "suspended" }, { state: "Race" }, race, at("19:00"));
    expect(s).toEqual({ active: true, phase: "suspended", name: "Race" });
  });
  it("otherwise follows the schedule, without claiming that it is going on", () => {
    expect(sessionFrom(outside, outside, race, at("12:30")).active).toBe(false);
    expect(sessionFrom(outside, outside, race, at("12:50"))).toEqual({ active: true, phase: null, name: null });
    expect(sessionFrom(outside, outside, race, at("14:00")).active).toBe(true);
    expect(sessionFrom(outside, outside, race, at("15:30")).active).toBe(false);
  });
  it("does not know before the first answer, and then shows neither kind of block", () => {
    const { active } = sessionFrom({ status: "loading", first: true }, outside, race, at("14:00"));
    expect(active).toBeNull();
    expect([{ when: "live" }, { when: "idle" }, {}].map((b) => showsNow(b, active))).toEqual([false, false, true]);
    expect([true, false].map((a) => [showsNow({ when: "live" }, a), showsNow({ when: "idle" }, a)])).toEqual([[true, false], [false, true]]);
  });
  it("explains an empty live block", () => {
    expect(problemText(outside, "Leeg", true)).toBe("Alleen tijdens een sessie");
    expect(problemText({ status: "unavailable", reason: "source_not_loaded", data: null }, "Leeg", true)).toBe("Niet beschikbaar");
    expect(problemText({ status: "loading", first: true, data: null }, "Leeg", true)).toBe("Laden…");
  });
});

describe("race control log", () => {
  const m = (id, minute, more) => ({ event_id: id, utc: `2026-09-13T13:${minute}:00+00:00`, message: `MESSAGE ${id}`, ...more });
  let events, log, connection, callWS;
  beforeEach(() => {
    vi.useFakeTimers();
    events = {};
    log = { items: [m("b", "02"), m("a", "01")] };
    connection = { subscribeMessage: vi.fn(async (cb, msg) => ((events[msg.event_type] = cb), async () => {})) };
    callWS = vi.fn(async ({ type }) => (type === "f1_sensor/entities" ? [{ entry_id: "e", data_api: { protocol_version: 1, supported: Object.keys(DATASETS) } }] : log));
  });
  afterEach(() => vi.useRealTimers());
  const start = async () => {
    const store = openRaceControl(connection, callWS);
    store.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(0);
    return store;
  };
  const ids = (store) => store.get().data?.map((x) => x.event_id);

  it("newest first, every message once, only of this installation", async () => {
    const store = await start();
    expect(ids(store)).toEqual(["b", "a"]);
    const send = (entry_id, log_item) => events[EVENTS.message]({ data: { entry_id, log_item } });
    send("e", m("c", "03")); send("e", m("c", "03")); send("other", m("d", "04")); send("e", null);
    expect(ids(store)).toEqual(["c", "b", "a"]);
    events[EVENTS.reset]({ data: { entry_id: "e" } });
    expect(ids(store)).toEqual([]);
  });
  it("is hidden while no spoilers is on", async () => {
    log = { status: "blocked", items: [] };
    expect((await start()).get()).toMatchObject({ status: "blocked", reason: "no_spoiler" });
  });
  it("colors and leaves out", () => {
    expect([messageColor({ flag: "DOUBLE YELLOW" }), messageColor({ flag: null, category: "SafetyCar" }), messageColor({ category: "Other" })]).toEqual(["var(--yellow)", "var(--orange)", "var(--label-3)"]);
    const items = [m("1", "01", { flag: "BLUE" }), { ...m("2", "02"), message: "TIME DELETED - TRACK LIMITS AT TURN 4" }, m("3", "03")];
    expect(shownMessages(items, {}).map((x) => x.event_id)).toEqual(["3"]);
    expect(shownMessages(items, { blueFlags: true, trackLimits: true })).toHaveLength(3);
  });
});

describe("investigations", () => {
  it("what is going on first, in Dutch, and damaged rows do no harm", () => {
    const rows = rowsOfInvestigations({
      noted: [{ utc: "1", drivers: ["A"], location: "TURN 9", reason: "MOVING UNDER BRAKING", lap: 3 }, null],
      under_investigation: [{ utc: "2", drivers: ["B", "C"], after_race: true }], penalties: [{ utc: "3", driver: "D", penalty: "5 SECOND TIME PENALTY" }], no_further_action: "x",
    });
    expect(rows.map((r) => [r.drivers.join("/"), r.what, r.about])).toEqual([["B/C", "Onderzoek na de race", ""], ["D", "5 seconden straf", ""], ["A", "Genoteerd", "Moving under braking · Bocht 9"]]);
  });
  it("names penalties", () => {
    expect(["DRIVE THROUGH PENALTY", "10 SECOND STOP/GO PENALTY", "REPRIMAND", null].map(penaltyText)).toEqual(["Drive-through", "10 seconden stop-and-go", "Reprimand", "Straf"]);
  });
});

describe("delay for the tv", () => {
  const e = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes });
  const states = {
    "number.x": e("number.x", "30"), "switch.x": e("switch.x", "off"), "button.x": e("button.x", "unknown"),
    "select.x": e("select.x", "Session live", { options: ["Session live", "Lap sync (race/sprint)"] }),
  };
  const map = { live_delay_number: "number.x", delay_calibration_switch: "switch.x", live_delay_reference: "select.x", delay_calibration_match: "button.x" };

  it("finds the entities whatever they are called", () => {
    const found = delayEntities({ states }, map);
    expect(Object.values(found).map((x) => x.entity_id)).toEqual(["number.x", "switch.x", "select.x", "button.x"]);
    expect(delayEntities({ states }, {}).delay).toBeUndefined();
  });
  it("only offers to measure when it can work", () => {
    expect([["pre", "Practice 1"], ["live", "Race"], ["live", "Qualifying"], ["suspended", "Race"], [null, null]].map(([phase, name]) => canMeasure({ phase, name }))).toEqual(["session", "lap", null, null, null]);
  });
  it("first chooses the moment, then starts", async () => {
    const calls = [];
    const hass = { states, callService: async (...x) => void calls.push(x.slice(0, 2).join(".") + (x[2].option ? `:${x[2].option}` : "")) };
    expect(await startMeasuring(hass, delayEntities(hass, map), "lap")).toBe(true);
    expect(calls).toEqual(["select.select_option:Lap sync (race/sprint)", "switch.turn_on"]);
    hass.callService = async () => { throw new Error("no"); };
    expect(await startMeasuring(hass, delayEntities(hass, map), "lap")).toBe(false);
  });
  it("quick taps become one command, within the limits", async () => {
    vi.useFakeTimers();
    const callService = vi.fn(async () => {});
    setDelay({ callService }, states["number.x"], 31);
    setDelay({ callService }, states["number.x"], 999);
    await vi.advanceTimersByTimeAsync(800);
    expect(callService.mock.calls).toEqual([["number", "set_value", { entity_id: "number.x", value: 300 }]]);
    vi.useRealTimers();
  });
  it("says how it ended", () => {
    expect(outcomeText({ idle_reason: "completed", last_result: { seconds: 41 } })).toBe("Gelukt: 41 seconden.");
    expect(outcomeText({ idle_reason: "timeout" })).toMatch(/niets gewijzigd/);
    expect(outcomeText({ idle_reason: "cancelled" })).toBeNull();
  });
});

describe("FIA documents", () => {
  const url = "https://www.fia.com/system/files/x.pdf";
  it("splits the name into number, kind and title", () => {
    expect(parseDocument({ name: "Doc 64 - Decision - Car 31 - Causing a collision", url })).toMatchObject({ number: 64, kind: "Beslissing", title: "Car 31 - Causing a collision" });
    expect(parseDocument({ name: "Document 3 - Infringement", url })).toMatchObject({ number: 3, kind: "Overtreding", title: "Infringement" });
    expect(parseDocument({ name: "Championship Points", url, published: "rubbish" })).toMatchObject({ number: null, kind: null, title: "Championship Points", date: null });
  });
  it("only opens pdfs of the FIA", () => {
    expect(safeUrl(`${url}?v=1`)).toBe(`${url}?v=1`);
    expect(["http://www.fia.com/x.pdf", "https://fia.com.evil.example/x.pdf", "https://www.fia.com/page", "javascript:alert(1)//x.pdf", null].map(safeUrl)).toEqual([null, null, null, null, null]);
  });
  it("newest first, whatever order they come in, and skips damaged ones", () => {
    const d = (n, published) => ({ name: `Doc ${n} - X`, url: `https://www.fia.com/${n}.pdf`, published });
    expect(documentsOf({ documents: [d(1, "2026-09-13T10:00:00Z"), null, d(3, "2026-09-13T12:00:00Z"), d(2, "2026-09-13T12:00:00Z"), {}] }).map((x) => x.number)).toEqual([3, 2, 1]);
    expect(documentsOf(null)).toEqual([]);
  });
});
