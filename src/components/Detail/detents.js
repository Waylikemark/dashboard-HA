// The two heights of the detail sheet ("medium" and "full") and what happens while you drag it.
// All heights are in pixels; `height` is the height the sheet would have under your finger (it can be outside the range).

const CLOSE_BELOW = 0.7; // pulled down to under 70% of the medium height = close
const SINGLE_BELOW = 80; // px between medium and full below which there is no real medium
const CLOSE_SINGLE = 0.82; // then pulled down to under 82% of the full height = close
const LOOK_AHEAD = 0.18; // seconds: a quick flick counts as if you had dragged this much further

// Under medium the sheet slides down (shift), above full it only stretches a little (like a rubber band).
export function visual(height, medium, full) {
  if (height < medium) return { height: medium, shift: medium - height };
  if (height > full) return { height: full + Math.min(24, (height - full) * 0.3), shift: 0 };
  return { height, shift: 0 };
}

// How far the sheet has opened: 0 = medium, 1 = full. The width, the edges and the corners follow this, so the sheet becomes
// edge to edge while you pull it up, like in iOS.
export function progress(height, medium, full) {
  if (full <= medium) return 1;
  return Math.min(1, Math.max(0, (height - medium) / (full - medium)));
}

// Where does the sheet go when you let go? velocity in px/s, positive = upward.
export function settle({ height, velocity = 0, medium, full }) {
  const aim = height + velocity * LOOK_AHEAD;
  // Content so tall that there is hardly a medium (the sheet opens full): the only thing left to do with a pull down is close, so that
  // takes less than the 30% of a real medium.
  if (full - medium < SINGLE_BELOW) return aim < full * CLOSE_SINGLE ? "close" : "full";
  if (aim < medium * CLOSE_BELOW) return "close";
  return Math.abs(aim - full) < Math.abs(aim - medium) ? "full" : "medium";
}

// Medium shows the controls and nothing more; with little room left it is lowered so there is always something to expand.
export function mediumHeight(content, full) {
  return Math.round(Math.max(120, Math.min(content, full - 56)));
}

// Speed of the last moment of the drag, from samples { t (ms), y (px) }. Positive = upward.
export function velocityOf(samples, window = 100) {
  const last = samples.at(-1);
  if (!last) return 0;
  const first = samples.find((s) => last.t - s.t <= window) ?? last;
  return last.t === first.t ? 0 : ((first.y - last.y) / (last.t - first.t)) * 1000;
}
