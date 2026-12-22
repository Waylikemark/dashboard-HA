// Imitation of F1 Sensor for the demo home, with an invented race weekend, drivers and teams.
// ?f1=<case>: opener (only the race day is known), stale, blocked, unavailable, missing (not installed), changed (an unknown version).
const CASE = new URLSearchParams(location.search).get("f1");
const at = (days, hour, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};
const date = (iso) => iso.slice(0, 10);

const start = { first_practice: at(-1, 13, 30), second_practice: at(-1, 17), third_practice: at(1, 12, 30), qualifying: at(1, 16), race: at(2, 15) };
const place = { circuit_name: "Circuit Demodijk", circuit_locality: "Demodijk", circuit_country: "Netherlands", country_code: "NL" };
const next_race = CASE === "opener"
  ? { race_name: "Grand Prix van Demodijk", race_date: date(at(82, 12)), race_start_utc: at(82, 16), race_start_estimated: true, ...place }
  : {
      race_name: "Grand Prix van Demodijk", race_start_estimated: false, race_date: date(start.race), ...place,
      ...Object.fromEntries(Object.entries(start).flatMap(([k, v]) => [[`${k}_start_utc`, v], [`${k}_date`, date(v)]])),
      sprint_start_utc: null, sprint_date: null, sprint_qualifying_start_utc: null, sprint_qualifying_date: null,
    };

const teams = [["mclaren", "Team Oranje"], ["ferrari", "Team Rood"], ["red_bull", "Team Blauw"], ["mercedes", "Team Turquoise"], ["williams", "Team Marine"], ["demo", "Team Nieuw"]];
const names = ["Anna Achterberg", "Bram Bochten", "Carla Chicane", "Daan Drempel", "Eva Eindspurt", "Finn Finish", "Guus Grindbak", "Hanna Haarspeld", "Ivo Inhaler", "Jet Jump", "Koen Kerb", "Lotte Lijn"];
const teamOf = (i) => ({ constructorId: teams[i % 6][0], name: teams[i % 6][1] });
const season = { season: "2026", round: "14" };
const DATA = {
  next_race,
  driver_standings: { ...season, driver_standings: names.map((n, i) => ({ position: String(i + 1), points: String(268 - i * 21), wins: "0", Driver: { driverId: `demo_${i}`, givenName: n.split(" ")[0], familyName: n.split(" ")[1] }, Constructors: [teamOf(i)] })) },
  constructor_standings: { ...season, constructor_standings: teams.map((_, i) => ({ position: String(i + 1), points: String(410 - i * 57), wins: "0", Constructor: teamOf(i) })) },
};

export const f1Installed = CASE !== "missing";
export const f1Entities = () => f1Installed
  ? Promise.resolve([{ entry_id: "demo_f1", title: "F1", entities: {}, data_api: { protocol_version: CASE === "changed" ? 2 : 1, supported: Object.keys(DATA) } }])
  : Promise.reject({ code: "unknown_command", message: "Unknown command." });

export function f1Subscribe(callback, msg) {
  const failed = { blocked: "no_spoiler", unavailable: "source_not_loaded" }[CASE];
  msg.data_keys.forEach((dataset) => {
    const attributes = DATA[dataset];
    const blocked = failed && !(CASE === "blocked" && dataset === "next_race"); // the calendar is not a spoiler
    setTimeout(() => callback({
      protocol_version: 1, entry_id: msg.entry_id, dataset, generation: "demo", revision: 1, source: "static",
      status: blocked ? CASE : CASE === "stale" ? "stale" : "ready", reason: blocked ? failed : null,
      payload: blocked ? null : { state: null, attributes },
    }), 200);
  });
  return Promise.resolve(async () => {});
}
