// The background changes color by fading a new layer in over the old one (see Background.jsx), instead of animating the color itself.
// Pure helpers, so they can be tested without a browser.

export const MAX_LAYERS = 4; // when you switch very quickly, the oldest layers are no longer visible anyway

// The colors of a background choice, or null when there are none (a plain surface).
export const keyOf = (colors) => (colors ? `${colors[0]}|${colors[1]}` : "");

// A new layer on top of the existing ones. First layer: no fade, because there is nothing to fade from.
export function addLayer(layers, colors, id) {
  if (!colors) return []; // plain: the base color underneath is enough
  const layer = { id, key: keyOf(colors), one: colors[0], two: colors[1], fade: layers.length > 0 };
  return [...layers, layer].slice(-MAX_LAYERS);
}

// Once the top layer has finished fading in, everything below it is hidden: drop it.
// It no longer needs its fade-in (and the browser can stop treating it as a separate animated layer).
export const settleLayers = (layers) => layers.slice(-1).map((l) => ({ ...l, fade: false }));
