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

const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const valid = (v) => {
  const d = v ? new Date(v) : null;
  return d && !isNaN(d) ? d : null;
};

// In order of time. start: null when only the date is known. estimated: a time that F1 Sensor made up itself to have something to count to.
// phase: "past" | "now" (planned to be going on; whether it really is, is not known here) | "next" (the first one to come) | "later"
export function sessionsOf(race, now, { practice = true } = {}) {
  const all = SESSIONS.map(([key, label, minutes, isPractice]) => {
    const estimated = key === "race" && race.race_start_estimated === true;
    const start = estimated ? null : valid(race[`${key}_start_utc`]);
    const date = start ?? valid(race[`${key}_date`] && `${race[`${key}_date`]}T00:00:00`);
    return { key, label, minutes, isPractice, start, date, estimated };
  })
    .filter((s) => s.date && (practice || !s.isPractice))
    .sort((a, b) => a.date - b.date);
  let found = false;
  return all.map((s) => {
    const end = s.start ? s.start.getTime() + s.minutes * 60000 : s.date.getTime() + 86400000;
    const begun = s.start ? s.start <= now : day(now) >= s.date;
    const phase = end <= now ? "past" : begun ? "now" : found ? "later" : ((found = true), "next");
    return { ...s, phase };
  });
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
