// Where a person is, and which pieces of map belong there.

const isNumber = (n) => typeof n === "number" && Number.isFinite(n);
const hasPlace = (a) => isNumber(a?.latitude) && isNumber(a?.longitude);

// The reported coordinates. Without them (known by a router or a zone only) the zone the person is in, as Home Assistant does.
// null = Home Assistant does not know a place. accuracy in metres, 0 = not reported.
export function locationOf(hass, e) {
  const a = e.attributes;
  if (hasPlace(a)) return { latitude: a.latitude, longitude: a.longitude, accuracy: isNumber(a.gps_accuracy) ? a.gps_accuracy : 0 };
  const zones = Array.isArray(a.in_zones) ? a.in_zones : [];
  const zone = zones.map((id) => hass.states[id]).find((z) => z && !z.attributes.passive && hasPlace(z.attributes));
  return zone ? { latitude: zone.attributes.latitude, longitude: zone.attributes.longitude, accuracy: 0 } : null;
}

// The usual web map (Web Mercator): the world is 2^zoom tiles of 256 pixels wide and high.
export const TILE = 256;
export const MIN_ZOOM = 3;
export const MAX_ZOOM = 19;
const MAX_LATITUDE = 85.0511;
const rad = (deg) => (deg * Math.PI) / 180;

export function project({ latitude, longitude }, zoom) {
  const lat = rad(Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, latitude)));
  const world = TILE * 2 ** zoom;
  return { x: ((longitude + 180) / 360) * world, y: ((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2) * world };
}

export function unproject({ x, y }, zoom) {
  const world = TILE * 2 ** zoom;
  const longitude = (((x / world) % 1) + 1) % 1 * 360 - 180;
  const latitude = (Math.atan(Math.sinh(Math.PI * (1 - (2 * Math.max(0, Math.min(world, y))) / world))) * 180) / Math.PI;
  return { latitude, longitude };
}

// The new middle of the map after dragging it by dx, dy (pixels on the screen; scale = how much the map is enlarged while pinching).
export function drag(center, zoom, scale, dx, dy) {
  const c = project(center, zoom);
  return unproject({ x: c.x - dx / scale, y: c.y - dy / scale }, zoom);
}

// The new middle after enlarging from one scale to another around a point (from the middle of the map), so that point stays put.
export function zoomAround(center, zoom, from, to, x, y) {
  const c = project(center, zoom);
  return unproject({ x: c.x + x / from - x / to, y: c.y + y / from - y / to }, zoom);
}

// The tiles that cover a map of width × height around a place. left and top are measured from the middle of the map.
export function tilesAround(place, zoom, width, height) {
  const c = project(place, zoom);
  const count = 2 ** zoom;
  const tiles = [];
  for (let y = Math.floor((c.y - height / 2) / TILE); y * TILE < c.y + height / 2; y++) {
    if (y < 0 || y >= count) continue;
    for (let x = Math.floor((c.x - width / 2) / TILE); x * TILE < c.x + width / 2; x++) {
      tiles.push({ x: ((x % count) + count) % count, y, z: zoom, left: Math.round(x * TILE - c.x), top: Math.round(y * TILE - c.y) });
    }
  }
  return tiles;
}

export const metresPerPixel = (latitude, zoom) => (40075016.686 * Math.cos(rad(latitude))) / (TILE * 2 ** zoom);

// Street level, or further out when the place is so uncertain that its circle would not fit.
export function startZoom({ latitude, accuracy }, room) {
  let zoom = 15;
  while (zoom > MIN_ZOOM && (accuracy * 2) / metresPerPixel(latitude, zoom) > room) zoom--;
  return zoom;
}
