import { hasF1 } from "./contract.js";
import { useF1 } from "./connection.js";
import { sessionsOf } from "./race.js";
import { useHass } from "../hass/HassContext.jsx";
import { useNow } from "../hass/useNow.js";

export const PHASES = { pre: "Voor de start", live: "Bezig", suspended: "Stilgelegd", break: "Pauze", finished: "Afgevlagd", finalised: "Afgelopen", ended: "Afgelopen" };
export const SESSION_NAMES = {
  "Practice 1": "1e vrije training", "Practice 2": "2e vrije training", "Practice 3": "3e vrije training",
  Qualifying: "Kwalificatie", "Sprint Qualifying": "Sprintkwalificatie", Sprint: "Sprint", Race: "Race",
};
const EARLY_MS = 15 * 60_000; // by the schedule: a quarter of an hour before the start

// Is there a session? What F1 Sensor reports counts (from about an hour before to a quarter of an hour after it, also while replaying an old
// race). If it reports nothing around the planned time, the schedule decides, so the blocks can say what is wrong. null = not known yet.
//   { active, phase, name }   phase: key of PHASES, or null
export function sessionFrom(status, current, race, now) {
  const reported = ["ready", "stale"].includes(status.status) && status.state in PHASES ? status.state : null;
  if (reported) return { active: true, phase: reported, name: current.state ?? null };
  if (status.first || race.first) return { active: null, phase: null, name: null };
  const near = race.data ? sessionsOf(race.data, now).some((s) => s.start && (s.phase === "now" || (s.phase !== "past" && s.start - now <= EARLY_MS))) : false;
  return { active: near, phase: null, name: null };
}

export function useSession(enabled = true) {
  const { hass } = useHass();
  const on = enabled && hasF1(hass);
  const now = useNow();
  const status = useF1("session_status", on), current = useF1("current_session", on), race = useF1("next_race", on);
  return on ? sessionFrom(status, current, race, now) : { active: false, phase: null, name: null };
}

// When a block is shown: block.when = "live" (during a session), "idle" (outside one) or not set (always). Not known yet: neither.
export const WHEN = [{ value: "always", label: "Altijd" }, { value: "live", label: "Tijdens sessie" }, { value: "idle", label: "Buiten sessie" }];
export const showsNow = (block, active) => !block.when || (block.when === "live" ? active === true : active === false);
