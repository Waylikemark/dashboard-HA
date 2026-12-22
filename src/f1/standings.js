// Team colors by the id in the standings (these do not contain a color). An unknown team gets gray.
const COLORS = {
  alpine: "#ff87bc", aston_martin: "#229971", audi: "#f50537", cadillac: "#8a8d8f", ferrari: "#e80020", haas: "#9c9fa2",
  mclaren: "#ff8000", mercedes: "#27f4d2", rb: "#6692ff", red_bull: "#3671c6", williams: "#1868db",
};
export const teamColor = (id) => COLORS[id] ?? "var(--gray)";

export const KINDS = [{ value: "drivers", label: "Coureurs" }, { value: "teams", label: "Teams" }];
export const kindOf = (block) => (block.teams ? "teams" : "drivers");

// Rows for the block. Drivers can have had several teams in a season: the last one is the current one.
export function rowsOf(kind, data) {
  const list = data?.[kind === "teams" ? "constructor_standings" : "driver_standings"];
  if (!Array.isArray(list)) return [];
  return list.map((x) => {
    const team = kind === "teams" ? x?.Constructor : x?.Constructors?.at(-1);
    const name = kind === "teams" ? team?.name : [x?.Driver?.givenName, x?.Driver?.familyName].filter(Boolean).join(" ");
    const id = kind === "teams" ? team?.constructorId : x?.Driver?.driverId;
    return name ? { id: id ?? name, name, team: kind === "teams" ? null : team?.name ?? null, color: teamColor(team?.constructorId), position: x.position ?? "–", points: x.points ?? "–" } : null;
  }).filter(Boolean);
}
