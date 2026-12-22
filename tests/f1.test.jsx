import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RETRY_MS, openDataset, problemText } from "../src/f1/connection.js";
import { DATASETS, compareVersions, fits, hasF1 } from "../src/f1/contract.js";
import { countdown, countryOf, sessionsOf } from "../src/f1/race.js";
import { blockName } from "../src/f1/blocks.js";
import { kindOf, rowsOf } from "../src/f1/standings.js";
import { sanitize } from "../src/settings/store.js";
import { isF1, tileEntities } from "../src/settings/layout.js";

const race = {
  race_name: "Test GP", race_date: "2026-09-13", race_start_utc: "2026-09-13T13:00:00Z", race_start_estimated: false,
  first_practice_start_utc: "2026-09-11T11:30:00Z", first_practice_date: "2026-09-11",
  qualifying_start_utc: "2026-09-12T14:00:00Z", qualifying_date: "2026-09-12",
  sprint_start_utc: null, sprint_date: null,
};
const phases = (now, options) => sessionsOf(race, new Date(now), options).map((s) => `${s.key}:${s.phase}`);

describe("sessions of the next race", () => {
  it("in order, with what is over, what comes first, and nothing that is not planned", () => {
    expect(phases("2026-09-11T20:00:00Z")).toEqual(["first_practice:past", "qualifying:next", "race:later"]);
    expect(phases("2026-09-12T14:30:00Z")).toEqual(["first_practice:past", "qualifying:now", "race:next"]);
    expect(phases("2026-09-11T20:00:00Z", { practice: false })).toEqual(["qualifying:next", "race:later"]);
  });
  it("what F1 Sensor reports wins from the estimated length", () => {
    const at = (now, phase, name = null) => phases(now, { practice: false, session: { phase, name } });
    expect(at("2026-09-13T15:40:00Z", "suspended", "Race")).toEqual(["qualifying:past", "race:now"]); // red flag: two hours have passed
    expect(at("2026-09-13T15:40:00Z", "live")).toEqual(["qualifying:past", "race:now"]);
    expect(at("2026-09-13T15:40:00Z", null)).toEqual(["qualifying:past", "race:past"]); // nothing reported: the estimate
    expect(at("2026-09-12T14:45:00Z", "finished", "Qualifying")).toEqual(["qualifying:past", "race:next"]); // done early
    expect(at("2026-09-12T14:45:00Z", "ended")).toEqual(["qualifying:past", "race:next"]);
    expect(at("2026-09-12T14:45:00Z", "pre", "Qualifying")).toEqual(["qualifying:now", "race:next"]); // late start: by the schedule
    expect(at("2026-09-10T12:00:00Z", "live", "Race")).toEqual(["qualifying:next", "race:later"]); // a replay of an old race
  });
  it("shows a provisional time, marked as such", () => {
    const opener = { race_name: "Opener", race_date: "2027-03-14", race_start_utc: "2027-03-14T15:00:00Z", race_start_estimated: true };
    const [s] = sessionsOf(opener, new Date(2026, 11, 22, 15));
    expect(s).toMatchObject({ start: new Date("2027-03-14T15:00:00Z"), estimated: true, phase: "next" });
    expect(countdown(s, new Date(2026, 11, 22, 15))).toBe("82 dagen");
  });
  it("counts in days when only the date is known", () => {
    const [s] = sessionsOf({ race_name: "X", race_date: "2027-03-14", race_start_utc: null }, new Date(2027, 2, 1));
    expect(s.start).toBeNull();
    expect(countdown(s, new Date(2027, 2, 13, 23))).toBe("Morgen");
    expect(countdown(s, new Date(2027, 2, 14, 9))).toBe("Vandaag");
  });
  it("counts down", () => {
    const start = new Date(2026, 8, 13, 15);
    const until = (...d) => countdown({ start, date: start }, new Date(...d));
    expect(until(2026, 8, 13, 14, 35)).toBe("25 min");
    expect(until(2026, 8, 13, 12, 50)).toBe("2 u 10 min");
    expect(until(2026, 8, 12, 11)).toBe("1 d 4 u");
    expect(until(2026, 8, 1, 11)).toBe("12 dagen");
  });
  it("knows the country, also without a code", () => {
    expect(countryOf({ country_code: "BH", circuit_country: "Bahrain" })).toEqual({ flag: "🇧🇭", name: "Bahrein" });
    expect(countryOf({ country_code: null, circuit_country: "Ergens" })).toEqual({ flag: "", name: "Ergens" });
  });
});

describe("standings", () => {
  it("shows the current team of a driver, and an unknown team in gray", () => {
    const [r] = rowsOf("drivers", { driver_standings: [{ position: "1", points: "25", Driver: { driverId: "x", givenName: "A", familyName: "B" }, Constructors: [{ constructorId: "ferrari", name: "Old" }, { constructorId: "brand_new", name: "New" }] }] });
    expect(r).toMatchObject({ name: "A B", team: "New", color: "var(--gray)", points: "25" });
  });
  it("survives damaged rows", () => {
    expect(rowsOf("teams", { constructor_standings: [null, {}, { Constructor: { name: "T" } }] })).toHaveLength(1);
    expect(rowsOf("drivers", null)).toEqual([]);
  });
});

describe("connection with F1 Sensor", () => {
  const entry = { entry_id: "e", data_api: { protocol_version: 1, supported: Object.keys(DATASETS) } };
  let send, stopped, ready, connection;
  beforeEach(() => {
    vi.useFakeTimers();
    stopped = vi.fn(async () => {});
    connection = {
      addEventListener: (_n, f) => (ready = f), removeEventListener: () => (ready = null),
      subscribeMessage: vi.fn(async (cb) => ((send = cb), stopped)),
    };
  });
  afterEach(() => vi.useRealTimers());
  const start = async (callWS, dataset = "next_race") => {
    const store = openDataset(connection, callWS, dataset);
    const close = store.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(0);
    return { store, close };
  };
  const message = (more = {}) => ({ protocol_version: 1, entry_id: "e", dataset: "next_race", generation: "g", revision: 1, status: "ready", reason: null, payload: { attributes: race }, ...more });

  it("shows what is reported, and never something older", async () => {
    const { store, close } = await start(async () => [entry]);
    expect(store.get().status).toBe("loading");
    send(message({ revision: 2 }));
    expect(store.get().data.race_name).toBe("Test GP");
    send(message({ payload: { attributes: { ...race, race_name: "Old" } } }));
    expect(store.get().data.race_name).toBe("Test GP");
    send(message({ generation: "new", status: "blocked", reason: "no_spoiler", payload: null }));
    expect(store.get()).toEqual({ status: "blocked", reason: "no_spoiler", state: null, data: null });
    close();
    expect(stopped).toHaveBeenCalled();
  });
  it("says so when F1 Sensor is missing, too new, or sends another format", async () => {
    expect((await start(async () => Promise.reject({ code: "unknown_command" }))).store.get().status).toBe("missing");
    expect((await start(async () => [{ entry_id: "e" }])).store.get().status).toBe("missing"); // before 6.1
    expect((await start(async () => [{ ...entry, data_api: { ...entry.data_api, protocol_version: 2 } }])).store.get().status).toBe("changed");
    const { store } = await start(async () => [entry]);
    send(message({ payload: { attributes: { name: "renamed field" } } }));
    expect(store.get()).toMatchObject({ status: "changed", data: null });
  });
  it("tries again after F1 Sensor was reloaded, and after the connection came back", async () => {
    const { store } = await start(async () => [entry]);
    send(message());
    const old = send;
    send(message({ status: "closed", payload: null }));
    expect(store.get().data).toBeNull();
    await vi.advanceTimersByTimeAsync(RETRY_MS);
    expect(connection.subscribeMessage).toHaveBeenCalledTimes(2);
    old(message({ revision: 9 })); // from before the reload: ignored
    expect(store.get().data).toBeNull();
    send(message());
    expect(store.get().status).toBe("ready");
    ready();
    await vi.advanceTimersByTimeAsync(0);
    expect(connection.subscribeMessage).toHaveBeenCalledTimes(3);
  });
  it("explains why there is nothing", () => {
    expect(problemText({ status: "ready", data: race }, "Leeg")).toBeNull();
    expect(problemText({ status: "stale", data: race }, "Leeg")).toBeNull();
    expect(problemText({ status: "ready", data: {} }, "Leeg")).toBe("Leeg");
    expect(problemText({ status: "unavailable", data: null }, "Leeg")).toBe("Niet beschikbaar");
  });
  it("checks the fields and the versions", () => {
    expect(fits("next_race", {})).toBe(true);
    expect(fits("driver_standings", { season: "2026" })).toBe(false);
    expect([compareVersions("6.3.2", "6.10.0"), compareVersions("7.0.0-beta.3", "6.3.2"), compareVersions("6.1.0", "6.1.0")]).toEqual([-1, 1, 0]);
    expect([hasF1({ config: { components: ["f1_sensor"] } }), hasF1({})]).toEqual([true, false]);
  });
});

it("the standings: one kind, or both with a switch", () => {
  expect([{}, { teams: true }, { both: true }, { both: true, teams: true }].map((x) => blockName({ f1: "standings", ...x }))).toEqual(["WK-stand coureurs", "WK-stand teams", "WK-stand", "WK-stand"]);
  expect([{}, { both: true }, { both: true, teams: true }].map(kindOf)).toEqual(["drivers", "drivers", "teams"]); // what it starts with
});

it("a block survives storing and has no entities", () => {
  const block = { id: "b", f1: "standings", teams: true, top: 3 };
  expect(sanitize({ tabs: [{ id: "t", groups: [{ id: "g", tiles: [block] }] }] }).tabs[0].groups[0].tiles).toEqual([block]);
  expect(isF1(block)).toBe(true);
  expect(tileEntities(block)).toEqual([]);
});
