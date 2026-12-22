export const MAX_ZOOM = 5;
export const clampZoom = (z) => Math.min(MAX_ZOOM, Math.max(1, z)); // 1 = the page exactly fits the width

// Zooming around a point: what is under your fingers stays there. scroll and point in pixels, point measured from the corner of the view.
export const scrollAfterZoom = (scroll, point, from, to) => Math.max(0, ((scroll + point) / from) * to - point);

// How many pixels a page may get on the canvas. iPhones refuse canvases above about 16 million pixels.
const MAX_PIXELS = 12_000_000;
export function canvasScale({ width, height }, shownWidth, density) {
  const wanted = (shownWidth / width) * density;
  return Math.min(wanted, Math.sqrt(MAX_PIXELS / (width * height)));
}
