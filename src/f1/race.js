// The sessions of a race weekend, from the attributes of "next_race".
const SESSIONS = [
  ["first_practice", "1e vrije training", 60, true],
  ["second_practice", "2e vrije training", 60, true],
  ["third_practice", "3e vrije training", 60, true],
  ["sprint_qualifying", "Sprintkwalificatie", 60],
  ["sprint", "Sprint", 60],
  ["qualifying", "Kwalificatie", 60],
  ["race", "Race", 120],
];

// How F1 Sensor calls them (current_session), and which reports (session_status) mean going on or over.
const KEYS = {
  "Practice 1": "first_practice", "Practice 2": "second_practice", "Practice 3": "third_practice",
  "Sprint Qualifying": "sprint_qualifying", Sprint: "sprint", Qualifying: "qualifying", Race: "race",
};
export const RUNNING = ["live", "suspended", "break"];
export const OVER = ["finished", "finalised", "ended"];

const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const valid = (v) => {
  const d = v ? new Date(v) : null;
  return d && !isNaN(d) ? d : null;
};

// In order of time. start: null when only the date is known. estimated: a provisional time from F1 Sensor, because the official one is not known yet.
// phase: "past" | "now" (planned to be going on; whether it really is, is not known here) | "next" (the first one to come) | "later"
// F1 Sensor gives no end, so by the schedule a session is over after an estimated time (minutes). What F1 Sensor reports about the session itself
// (session: { phase, name }, see session.js) always wins from that estimate: longer than planned, or finished early.
export function sessionsOf(race, now, { practice = true, session = null } = {}) {
  const all = SESSIONS.map(([key, label, minutes, isPractice]) => {
    const estimated = key === "race" && race.race_start_estimated === true;
    const start = valid(race[`${key}_start_utc`]);
    const date = start ?? valid(race[`${key}_date`] && `${race[`${key}_date`]}T00:00:00`);
    return { key, label, minutes, isPractice, start, date, estimated };
  })
    .filter((s) => s.date && (practice || !s.isPractice))
    .sort((a, b) => a.date - b.date);
  const timed = all.map((s) => {
    const end = s.start ? s.start.getTime() + s.minutes * 60000 : s.date.getTime() + 86400000;
    const begun = s.start ? s.start <= now : day(now) >= s.date;
    return { ...s, begun, phase: end <= now ? "past" : begun ? "now" : "later" };
  });
  // Only for a session that has begun, at most a day ago: while replaying an old race the reports are not about this weekend.
  const recent = timed.filter((s) => s.begun && now - s.date < 86400000);
  const running = RUNNING.includes(session?.phase), over = OVER.includes(session?.phase);
  const reported = (running || over) && (session.name ? recent.find((s) => s.key === KEYS[session.name]) : recent.find((s) => s.phase === "now") ?? (running ? recent.at(-1) : null));
  if (reported) reported.phase = running ? "now" : "past";
  const next = timed.find((s) => s.phase === "later");
  if (next) next.phase = "next";
  return timed.map(({ begun: _begun, ...s }) => s);
}

// Time until a session: { value, unit } of the largest two parts. Only days when the time is not known.
export function countdown({ start, date }, now) {
  const days = Math.round((day(date) - day(now)) / 86400000);
  if (!start) return days <= 0 ? "Vandaag" : days === 1 ? "Morgen" : `${days} dagen`;
  const min = Math.max(1, Math.ceil((start - now) / 60000));
  if (min >= 7 * 1440) return `${days} dagen`;
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  if (d) return h ? `${d} d ${h} u` : `${d} d`;
  return h ? (m ? `${h} u ${m} min` : `${h} u`) : `${m} min`;
}

// Two-letter country code to its flag and Dutch name.
export function countryOf({ country_code: code, circuit_country: name }) {
  if (!/^[a-z]{2}$/i.test(code ?? "")) return { flag: "", name: name ?? "" };
  const upper = code.toUpperCase();
  const flag = String.fromCodePoint(...[...upper].map((c) => 0x1f1a5 + c.charCodeAt(0)));
  try {
    return { flag, name: new Intl.DisplayNames(["nl"], { type: "region" }).of(upper) };
  } catch {
    return { flag, name: name ?? "" };
  }
}
