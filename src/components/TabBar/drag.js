// Dragging the lens of the tab bar, like the selector in iOS. Pure helpers, so they can be tested without a browser.

// How far (px) the finger must move before a press on the active tab becomes a drag instead of a tap.
export const GRAB_PX = 6;

// x of the middle of every tab, in the scrolled content of the row.
export const tabCenters = (buttons) => Array.from(buttons, (b) => b.offsetLeft + b.offsetWidth / 2);

// Keep the middle of the lens between the first and the last tab.
export const clampLens = (x, centers) => Math.min(Math.max(x, centers[0]), centers[centers.length - 1]);

// How far the lens is from its resting place at the first tab (that is where the lens sits when the index is 0).
export const lensOffset = (x, centers) => clampLens(x, centers) - centers[0];

// The tab whose middle is closest to x.
export function nearestTab(x, centers) {
  let best = 0;
  for (let i = 1; i < centers.length; i++) if (Math.abs(centers[i] - x) < Math.abs(centers[best] - x)) best = i;
  return best;
}
