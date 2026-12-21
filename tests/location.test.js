import { describe, expect, it } from "vitest";
import { MAX_ZOOM, locationOf, metresPerPixel, project, startZoom, tilesAround } from "../src/hass/location.js";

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
