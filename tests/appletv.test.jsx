import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HassProvider } from "../src/hass/HassContext.jsx";
import RemotePad from "../src/components/Detail/RemotePad.jsx";
import { NO_REMOTE, keyboardOf, remoteOf, sourcesOf } from "../src/hass/appletv.js";
import { sendRemote, sleepNow, wakeUp } from "../src/hass/actions.js";

const make = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes });
const player = make("media_player.atv", "paused", { source: "TV", source_list: ["TV", "Netflix"] });
const remote = make("remote.atv", "on");
const other = make("remote.other", "on");
const keyboard = make("binary_sensor.atv_keyboard_focused", "off");
const house = (entities) => ({
  states: Object.fromEntries([player, remote, other, keyboard].map((e) => [e.entity_id, e])),
  entities,
  callService: vi.fn(() => Promise.resolve()),
  callWS: vi.fn(() => Promise.reject(new Error("no admin"))),
});
const sameDevice = { "media_player.atv": { device_id: "d1" }, "remote.atv": { device_id: "d1" }, "remote.other": { device_id: "d2" }, "binary_sensor.atv_keyboard_focused": { device_id: "d1" } };

describe("streaming box: finding the parts", () => {
  it("finds the remote and keyboard sensor of the same device", () => {
    const h = house(sameDevice);
    expect(remoteOf(h, player, {})?.entity_id).toBe("remote.atv");
    expect(keyboardOf(h, player)?.entity_id).toBe("binary_sensor.atv_keyboard_focused");
  });
  it("finds nothing without a device (no guessing on names)", () => {
    const h = house({});
    expect(remoteOf(h, player, {})).toBeNull();
    expect(keyboardOf(h, player)).toBeNull();
  });
  it("a chosen remote wins, and 'none' switches it off", () => {
    const h = house(sameDevice);
    expect(remoteOf(h, player, { remote: "remote.other" })?.entity_id).toBe("remote.other");
    expect(remoteOf(h, player, { remote: NO_REMOTE })).toBeNull();
    expect(remoteOf(h, player, { remote: "remote.gone" })?.entity_id).toBe("remote.atv"); // unknown choice: fall back to automatic
  });
  it("apps come only from the source list", () => {
    expect(sourcesOf(player)).toEqual(["TV", "Netflix"]);
    expect(sourcesOf(make("media_player.x", "on"))).toEqual([]);
  });
});

describe("streaming box: commands", () => {
  it("sends remote buttons, wake and sleep to the remote entity", async () => {
    const h = house(sameDevice);
    await sendRemote(h, "remote.atv", "select");
    await sendRemote(h, "remote.atv", "home", { hold: 1 });
    await wakeUp(h, "remote.atv");
    await sleepNow(h, "remote.atv");
    expect(h.callService.mock.calls).toEqual([
      ["remote", "send_command", { entity_id: "remote.atv", command: "select" }],
      ["remote", "send_command", { entity_id: "remote.atv", command: "home", hold_secs: 1 }],
      ["remote", "send_command", { entity_id: "remote.atv", command: "wakeup" }],
      ["remote", "send_command", { entity_id: "remote.atv", command: "suspend" }],
    ]);
  });
  it("a refused command gives false", async () => {
    const h = house(sameDevice);
    h.callService = vi.fn(() => Promise.reject(new Error("no")));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendRemote(h, "remote.atv", "up")).toBe(false);
  });
});

describe("streaming box: the remote", () => {
  const html = (r) => renderToStaticMarkup(<HassProvider value={{ hass: house(sameDevice) }}><RemotePad e={player} remote={r} /></HassProvider>);
  it("shows pad, wake and sleep, and no typing field without an administrator", () => {
    const out = html(remote);
    for (const label of ["Omhoog", "Omlaag", "Links", "Rechts", "Selecteren", "Terug", "Beginscherm", "Wakker maken", "Slaapstand"]) expect(out).toContain(label);
    expect(out).not.toContain("remote-type");
  });
  it("an unreachable remote disables everything and says so", () => {
    const out = html(make("remote.atv", "unavailable"));
    expect(out).toContain("Niet bereikbaar");
    expect(out).not.toMatch(/<button(?![^>]*disabled)[^>]*aria-label="Omhoog"/);
  });
});
