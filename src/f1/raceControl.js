// Race control messages: color and what to leave out.
export const TRACK = { CLEAR: ["Baan vrij", "green"], YELLOW: ["Gele vlag", "yellow"], VSC: ["Virtual safety car", "orange"], SC: ["Safety car", "orange"], RED: ["Rode vlag", "red"] };

export function messageColor({ flag, category }) {
  const f = String(flag ?? "").toUpperCase();
  if (f.includes("YELLOW")) return "var(--yellow)";
  if (f === "RED") return "var(--red)";
  if (f === "GREEN" || f === "CLEAR") return "var(--green)";
  if (f === "BLUE") return "var(--blue)";
  if (f) return "var(--label)"; // black, black and white, chequered
  return /safety/i.test(category ?? "") ? "var(--orange)" : "var(--label-3)";
}

// Left out unless you ask for them: they come by the dozen.
export const shownMessages = (items, { blueFlags, trackLimits }) =>
  items.filter((x) => (blueFlags || String(x.flag).toUpperCase() !== "BLUE") && (trackLimits || !/TRACK LIMITS/i.test(x.message)));
