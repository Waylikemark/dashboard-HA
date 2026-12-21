import { describe, expect, it } from "vitest";
import { MAX_ZOOM, drag, locationOf, metresPerPixel, project, startZoom, tilesAround, unproject, zoomAround } from "../src/hass/location.js";

const zone = (attributes) => ({ attributes });
const person = (attributes) => ({ entity_id: "person.demo", state: "home", attributes });

describe("where a person is", () => {
  it("uses the reported coordinates and accuracy", () => {
    expect(locationOf({ states: {} }, person({ latitude: 52, longitude: 4, gps_accuracy: 12 }))).toEqual({ latitude: 52, longitude: 4, accuracy: 12 });
    expect(locationOf({ states: {} }, person({ latitude: 0, longitude: 0 }))).toEqual({ latitude: 0, longitude: 0, accuracy: 0 });
  });
  it("falls back to the first usable zone, and never makes something up", () => {
    const hass = { states: { "zone.p": zone({ passive: true, latitude: 1, longitude: 1 }), "zone.home": zone({ latitude: 2, longitude: 3 }) } };
    expect(locationOf(hass, person({ in_zones: ["zone.gone", "zone.p", "zone.home"] }))).toEqual({ latitude: 2, longitude: 3, accuracy: 0 });
    expect(locationOf(hass, person({ in_zones: [] }))).toBeNull();
    expect(locationOf(hass, person({ latitude: "unknown", longitude: null }))).toBeNull();
  });
});

describe("pieces of map", () => {
  const place = { latitude: 52.3731, longitude: 4.8926, accuracy: 0 };
  it("knows the usual tile numbers", () => {
    const { x, y } = project(place, 15);
    // reference: the slippy map formula of OpenStreetMap
    const n = 2 ** 15, lat = (52.3731 * Math.PI) / 180;
    expect(Math.floor(x / 256)).toBe(Math.floor(((4.8926 + 180) / 360) * n));
    expect(Math.floor(y / 256)).toBe(Math.floor(((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2) * n));
    expect(project({ latitude: 0, longitude: 0 }, 0)).toEqual({ x: 128, y: expect.closeTo(128, 6) });
  });
  it("goes back from the map to the same place", () => {
    const back = unproject(project(place, 15), 15);
    expect(back.latitude).toBeCloseTo(place.latitude, 8);
    expect(back.longitude).toBeCloseTo(place.longitude, 8);
  });
  it("follows the finger: the place moves exactly as far as you drag, also while enlarged", () => {
    for (const scale of [1, 2, 0.5]) {
      const c = project(drag(place, 15, scale, 40, -25), 15), p = project(place, 15);
      expect((p.x - c.x) * scale).toBeCloseTo(40, 4);
      expect((p.y - c.y) * scale).toBeCloseTo(-25, 4);
    }
  });
  it("keeps the point between two fingers where it is", () => {
    const at = (center, scale) => { const c = project(center, 15), p = project(place, 15); return { x: (p.x - c.x) * scale, y: (p.y - c.y) * scale }; };
    const start = drag(place, 15, 1, 60, 30); // the person is now at 60, 30
    const after = at(zoomAround(start, 15, 1, 2.5, 60, 30), 2.5);
    expect(after.x).toBeCloseTo(60, 4);
    expect(after.y).toBeCloseTo(30, 4);
  });
  it("covers the whole map, without gaps", () => {
    const t = tilesAround(place, 15, 480, 220);
    expect(Math.min(...t.map((a) => a.left))).toBeLessThanOrEqual(-240);
    expect(Math.max(...t.map((a) => a.left)) + 256).toBeGreaterThanOrEqual(240);
    expect(Math.min(...t.map((a) => a.top))).toBeLessThanOrEqual(-110);
    expect(Math.max(...t.map((a) => a.top)) + 256).toBeGreaterThanOrEqual(110);
  });
  it("wraps around the date line", () => {
    for (const t of tilesAround({ latitude: 0, longitude: 179.99 }, 4, 480, 220)) expect(t.x >= 0 && t.x < 16).toBe(true);
  });
  it("zooms out for an uncertain place, and only then", () => {
    expect(startZoom({ ...place, accuracy: 10 }, 220)).toBe(15);
    const z = startZoom({ ...place, accuracy: 3000 }, 220);
    expect(z).toBeLessThan(15);
    expect(6000 / metresPerPixel(place.latitude, z)).toBeLessThanOrEqual(220);
    expect(z).toBeLessThan(MAX_ZOOM);
  });
});
