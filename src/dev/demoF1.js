// Imitation of F1 Sensor for the demo home, with an invented race weekend, drivers and teams.
// ?f1=<case>: opener (only the race day is known), stale, blocked, unavailable, missing (not installed), changed (an unknown version),
// pre (just before a race), live (a race going on, with new messages now and then).
const CASE = new URLSearchParams(location.search).get("f1");
const at = (days, hour, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};
const date = (iso) => iso.slice(0, 10);

const SESSION = ["pre", "live"].includes(CASE) ? CASE : null;
const soon = (minutes) => new Date(Date.now() + minutes * 60000).toISOString();
const start = { first_practice: at(-1, 13, 30), second_practice: at(-1, 17), third_practice: at(1, 12, 30), qualifying: at(1, 16), race: at(2, 15) };
if (SESSION) Object.assign(start, { third_practice: at(-1, 18), qualifying: at(-1, 20), race: soon(SESSION === "pre" ? 25 : -40) });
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
// A real, public document of the FIA (there is no invented one on their site), several times with an invented name.
const PDF = "https://www.fia.com/system/files/decision-document/2026_austrian_grand_prix_-_infringement_-_race_deleted_lap_times.pdf";
const documents = ["Decision - Car 2 - Causing a collision", "Summons - Car 2 - Turn 1 incident", "Infringement - Car 6 - Pit lane speeding", "Infringement - Race Deleted Lap Times", "Championship Points", "Provisional Classification", "Race Director's Event Notes"]
  .map((name, i) => ({ name: `Doc ${40 - i} - ${name}`, url: `${PDF}?${i}`, published: new Date(Date.now() - (i * 47 + 12) * 60000).toISOString() })).reverse();
const DATA = {
  fia_documents: { name: null, url: null, published: null, documents, race: { race_name: "Grand Prix van Demodijk" } },
  next_race,
  driver_standings: { ...season, driver_standings: names.map((n, i) => ({ position: String(i + 1), points: String(268 - i * 21), wins: "0", Driver: { driverId: `demo_${i}`, givenName: n.split(" ")[0], familyName: n.split(" ")[1] }, Constructors: [teamOf(i)] })) },
  constructor_standings: { ...season, constructor_standings: teams.map((_, i) => ({ position: String(i + 1), points: String(410 - i * 57), wins: "0", Constructor: teamOf(i) })) },
};

const team = ["#ff8000", "#e80020", "#3671c6", "#27f4d2", "#1868db", "#8e8e93"];
const tla = (i) => names[i].split(" ")[1].slice(0, 3).toUpperCase();
const LIVE = {
  session_status: [SESSION, {}],
  current_session: ["Race", {}],
  track_status: [SESSION === "live" ? "YELLOW" : "CLEAR", {}],
  driver_list: [12, { drivers: names.map((n, i) => ({ tla: tla(i), last_name: n.split(" ")[1], team_color: team[i % 6] })) }],
  investigations: [3, SESSION === "live" ? {
    noted: [{ utc: soon(-3), lap: 21, drivers: [tla(4)], location: "TURN 9", reason: "LEAVING THE TRACK AND GAINING AN ADVANTAGE" }],
    under_investigation: [{ utc: soon(-5), lap: 20, drivers: [tla(1), tla(7)], location: "TURN 1", reason: "CAUSING A COLLISION", after_race: false }],
    no_further_action: [{ utc: soon(-9), lap: 16, drivers: [tla(2), tla(3)], location: null, reason: "MOVING UNDER BRAKING" }],
    penalties: [{ utc: soon(-8), lap: 17, driver: tla(5), racing_number: "6", penalty: "5 SECOND TIME PENALTY", reason: "SPEEDING IN THE PIT LANE" }],
  } : { noted: [], under_investigation: [], no_further_action: [], penalties: [] }],
};
const message = (minutes, flag, text, category = "Flag") => ({ event_id: `${minutes}-${text}`, utc: soon(minutes), category, flag, message: text });
const log = SESSION !== "live" ? [] : [
  message(-1, "YELLOW", "YELLOW IN TRACK SECTOR 7"), message(-2, "BLUE", `WAVED BLUE FLAG FOR CAR 12 (${tla(11)})`),
  message(-3, null, `TURN 9 INCIDENT INVOLVING CAR 5 (${tla(4)}) NOTED - LEAVING THE TRACK AND GAINING AN ADVANTAGE`, "Other"),
  message(-4, null, `CAR 9 (${tla(8)}) TIME 1:21.345 DELETED - TRACK LIMITS AT TURN 4 LAP 19`, "Other"),
  message(-5, null, `FIA STEWARDS: TURN 1 INCIDENT INVOLVING CARS 2 (${tla(1)}) AND 8 (${tla(7)}) UNDER INVESTIGATION - CAUSING A COLLISION`, "Other"),
  message(-8, null, `FIA STEWARDS: 5 SECOND TIME PENALTY FOR CAR 6 (${tla(5)}) - SPEEDING IN THE PIT LANE`, "Other"),
  message(-12, "GREEN", "TRACK CLEAR"), message(-14, null, "SAFETY CAR IN THIS LAP", "SafetyCar"), message(-20, null, "SAFETY CAR DEPLOYED", "SafetyCar"),
  message(-22, "DOUBLE YELLOW", "DOUBLE YELLOW IN TRACK SECTOR 3"), message(-40, "GREEN", "GREEN LIGHT - PIT EXIT OPEN"),
];
export const f1Log = () => Promise.resolve(CASE === "blocked" ? { status: "blocked", items: [] } : { items: log });

// The entities of the delay, with names that differ from the standard ones on purpose.
const ids = { live_delay_number: "number.demo_f1_vertraging", delay_calibration_switch: "switch.demo_f1_meten", live_delay_reference: "select.demo_f1_moment", delay_calibration_match: "button.demo_f1_nu_op_tv" };
const entity = (entity_id, state, attributes) => ({ entity_id, state, last_changed: soon(-60), last_updated: soon(-60), attributes });
export const f1States = Object.fromEntries([
  entity(ids.live_delay_number, "32", { friendly_name: "F1 vertraging", min: 0, max: 300, step: 1 }),
  entity(ids.delay_calibration_switch, "off", { friendly_name: "F1 meten", mode: "idle", idle_reason: null }),
  entity(ids.live_delay_reference, "Session live", { friendly_name: "F1 moment", options: ["Session live", "Lap sync (race/sprint)"] }),
  entity(ids.delay_calibration_match, "unknown", { friendly_name: "F1 nu op tv" }),
].map((e) => [e.entity_id, e]));

// Operating them. change(id, changes) as in main.jsx, get(id) = the state now. Returns true if it was one of ours.
let clock = null;
export function f1Service(service, data, get, change, update) {
  const id = [].concat(data.entity_id ?? [])[0];
  const meten = ids.delay_calibration_switch;
  const set = (...x) => (change(...x), update());
  const idle = (extra) => (clearInterval(clock), clearTimeout(clock), set(meten, { state: "off", mode: "idle", elapsed: 0, recorded_lap: null, ...extra }));
  if (!Object.values(ids).includes(id)) return false;
  if (service === "set_value") setTimeout(() => set(id, { state: String(data.value) }), 400);
  if (service === "select_option") set(id, { state: data.option });
  if (service === "turn_off") idle({ idle_reason: "cancelled" });
  if (service === "press") {
    const seconds = Math.round(get(meten).attributes.elapsed);
    set(ids.live_delay_number, { state: String(seconds) });
    idle({ idle_reason: "completed", last_result: { seconds } });
  }
  if (service === "turn_on") {
    const lap = get(ids.live_delay_reference).state.startsWith("Lap");
    set(meten, { state: "on", mode: "waiting", idle_reason: null, reference: lap ? "lap_sync" : "session_live", recorded_lap: null });
    clock = setTimeout(() => {
      const begin = Date.now();
      const tick = () => set(meten, { mode: "running", recorded_lap: lap ? 22 : null, elapsed: (Date.now() - begin) / 1000 });
      tick();
      clock = setInterval(tick, 1000);
    }, 2500);
  }
  return true;
}

export const f1Installed = CASE !== "missing";
export const f1Entities = () => f1Installed
  ? Promise.resolve([{ entry_id: "demo_f1", title: "F1", entities: ids, data_api: { protocol_version: CASE === "changed" ? 2 : 1, supported: [...Object.keys(DATA), ...Object.keys(LIVE)] } }])
  : Promise.reject({ code: "unknown_command", message: "Unknown command." });

export function f1Subscribe(callback, msg) {
  if (msg.type === "f1_sensor/events/subscribe") {
    if (!SESSION || msg.event_type !== "f1_sensor_race_control_data") return Promise.resolve(async () => {});
    let n = 0;
    const t = setInterval(() => callback({ data: { entry_id: "demo_f1", log_item: message(0, n % 2 ? "GREEN" : "YELLOW", `${n % 2 ? "CLEAR" : "YELLOW"} IN TRACK SECTOR ${(++n * 3) % 18}`) } }), 12000);
    return Promise.resolve(async () => clearInterval(t));
  }
  const failed = { blocked: "no_spoiler", unavailable: "source_not_loaded" }[CASE];
  msg.data_keys.forEach((dataset) => {
    if (LIVE[dataset]) {
      const [state, attributes] = LIVE[dataset];
      const ok = SESSION && !failed;
      setTimeout(() => callback({
        protocol_version: 1, entry_id: msg.entry_id, dataset, generation: "demo", revision: 1, source: "live",
        status: ok ? "ready" : failed ? CASE : "unavailable", reason: ok ? null : failed ?? "source_inactive", payload: ok ? { state, attributes } : null,
      }), 200);
      return;
    }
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

// Home Assistant fetching a pdf: here a small pdf of four pages, made on the spot. ?f1=nopdf: these files are not in Home Assistant yet.
export function f1Pdf() {
  if (CASE === "nopdf") return Promise.reject({ code: "not_found", message: "Service shell_command.calm_dashboard_pdf not found." });
  const pages = [1, 2, 3, 4];
  const text = (n) => `BT /F1 26 Tf 60 760 Td (Nagemaakt document) Tj 0 -40 Td /F1 13 Tf (Pagina ${n} van ${pages.length}) Tj ${Array.from({ length: 30 }, (_, i) => `0 -21 Td (Regel ${i + 1}: Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do.) Tj`).join(" ")} ET`;
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>", `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((n) => `${2 + n * 2} 0 R`).join(" ")}]>>`, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
    ...pages.flatMap((n) => [`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents ${3 + n * 2} 0 R>>`, `<</Length ${text(n).length}>>stream\n${text(n)}\nendstream`]),
  ];
  let out = "%PDF-1.4\n";
  const starts = objects.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj${o}endobj\n`; return at; });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${starts.map((s) => `${String(s).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return new Promise((r) => setTimeout(() => r({ response: { returncode: 0, stdout: btoa(out), stderr: "" } }), 400));
}
