// What the stewards are doing, as one list: what is going on first, then what came out of it.
const sentence = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : "");
const place = (text) => sentence(String(text ?? "").replace(/\bTURNS?\b/gi, "bocht").replace(/\bPIT ?LANE\b/gi, "pitstraat"));

export function penaltyText(text) {
  const t = String(text ?? "").toUpperCase();
  const seconds = /^(\d+) SECOND(?:S)? (?:TIME )?PENALTY$/.exec(t);
  if (seconds) return `${seconds[1]} seconden straf`;
  if (/^DRIVE.THROUGH/.test(t)) return "Drive-through";
  if (/STOP.*GO/.test(t)) return /^(\d+) SECOND/.test(t) ? `${parseInt(t)} seconden stop-and-go` : "Stop-and-go";
  return sentence(t) || "Straf";
}

// [{ id, drivers: [tla], what, tone, about, lap }]
export function rowsOfInvestigations(data) {
  const list = (key) => (Array.isArray(data?.[key]) ? data[key].filter((x) => x && typeof x === "object") : []);
  const row = (kind, what, tone) => (x, i) => ({
    id: `${kind}-${x.utc}-${(x.drivers ?? [x.driver]).join()}-${i}`, drivers: (x.drivers ?? [x.driver]).filter(Boolean), what: typeof what === "function" ? what(x) : what, tone,
    about: [sentence(x.reason), place(x.location)].filter(Boolean).join(" · "), lap: x.lap ?? null,
  });
  return [
    ...list("under_investigation").map(row("under", (x) => (x.after_race ? "Onderzoek na de race" : "Wordt onderzocht"), "orange")),
    ...list("penalties").map(row("penalty", (x) => penaltyText(x.penalty), "red")),
    ...list("noted").map(row("noted", "Genoteerd", "gray")),
    ...list("no_further_action").map(row("nfa", "Geen verdere actie", "green")),
  ];
}
