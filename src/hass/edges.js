// Background color of Home Assistant itself, while this dashboard is open.
//
// The dashboard extends into the edges of the screen (below the clock and the home indicator). That requires
// `handle_safe_area: true` in panel_custom. Whatever may still be visible of Home Assistant (when you
// pull past the edge on an iPhone, for example) gets the same color here. Restored when leaving.
const COLOR = { dark: "rgb(5, 5, 7)", light: "rgb(242, 242, 247)" }; // same as --base in tokens.css

let original = null; // original values; null = not active
const themeColor = () => document.querySelector('meta[name="theme-color"]');

export function setEdges(mode) {
  original ??= { background: document.documentElement.style.backgroundColor, theme: themeColor()?.getAttribute("content") };
  document.documentElement.style.backgroundColor = COLOR[mode];
  themeColor()?.setAttribute("content", COLOR[mode]);
}

export function resetEdges() {
  if (!original) return;
  document.documentElement.style.backgroundColor = original.background;
  if (original.theme != null) themeColor()?.setAttribute("content", original.theme);
  original = null;
}
