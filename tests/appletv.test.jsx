import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HassProvider } from "../src/hass/HassContext.jsx";
import RemotePad from "../src/components/Detail/RemotePad.jsx";
import { NO_REMOTE, appOf, isStreamer, keyboardOf, remoteOf, sourcesOf, streamerStatus } from "../src/hass/appletv.js";
import { stateLabel } from "../src/components/Detail/Info.jsx";
import { selectSource, sendRemote, setPower, stepVolume } from "../src/hass/actions.js";
import { settle, withRequested } from "../src/hass/requested.js";
import { effectText, isPlayerOn, statusText, stepsVolume } from "../src/hass/selectors.js";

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
  it("sends remote buttons to the remote entity", async () => {
    const h = house(sameDevice);
    await sendRemote(h, "remote.atv", "select");
    await sendRemote(h, "remote.atv", "home", { hold: 1 });
    expect(h.callService.mock.calls).toEqual([
      ["remote", "send_command", { entity_id: "remote.atv", command: "select" }],
      ["remote", "send_command", { entity_id: "remote.atv", command: "home", hold_secs: 1 }],
    ]);
  });
  it("on and off go through the media player", async () => {
    const h = house(sameDevice);
    await setPower(h, player, true);
    await setPower(h, player, false);
    expect(h.callService.mock.calls).toEqual([
      ["media_player", "turn_on", { entity_id: "media_player.atv" }],
      ["media_player", "turn_off", { entity_id: "media_player.atv" }],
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
  it("shows the pad, and no typing field without an administrator", () => {
    const out = html(remote);
    for (const label of ["Omhoog", "Omlaag", "Links", "Rechts", "Selecteren", "Terug", "Beginscherm"]) expect(out).toContain(label);
    expect(out).not.toContain("remote-type");
  });
  it("switched off: the buttons are off and say what to do", () => {
    const out = renderToStaticMarkup(<HassProvider value={{ hass: house(sameDevice) }}><RemotePad e={{ ...player, state: "off" }} remote={remote} /></HassProvider>);
    expect(out).toContain("Zet hem aan om te bedienen");
  });
  it("an unreachable remote disables everything and says so", () => {
    const out = html(make("remote.atv", "unavailable"));
    expect(out).toContain("Niet bereikbaar");
    expect(out).not.toMatch(/<button(?![^>]*disabled)[^>]*aria-label="Omhoog"/);
  });
});

describe("streaming box: what it says", () => {
  const at = (state, attributes = {}) => make("media_player.atv", state, attributes);
  it("off is Uit, everything else is on", () => {
    expect(streamerStatus(at("off"))).toBe("Uit");
    expect(streamerStatus(at("idle"))).toBe("Aan");
  });
  it("on without playing: the app when Home Assistant reports it", () => {
    expect(streamerStatus(at("idle", { source: "Netflix" }))).toBe("Aan · Netflix");
  });
  it("playing: what plays, behind Aan", () => {
    expect(streamerStatus(at("playing", { media_title: "Severance" }))).toBe("Aan · Severance");
    expect(streamerStatus(at("paused", { media_title: "Severance" }))).toBe("Aan · Severance · Gepauzeerd");
    expect(streamerStatus(at("playing"))).toBe("Aan · Speelt");
  });
  it("an unknown state gets the normal text", () => {
    expect(streamerStatus(at("weird"))).toBeNull();
  });
  it("only streaming boxes get this text, other players keep theirs", () => {
    const h = { ...house(sameDevice), formatEntityState: () => "Inactief" };
    expect(statusText(h, at("idle"))).toBe("Aan");
    const sonos = make("media_player.keuken", "idle", { friendly_name: "Keuken" });
    expect(isStreamer(h, sonos)).toBe(false);
    expect(statusText(h, sonos)).toBe("Inactief");
  });
});

it("the history shows only the state: the title and app of now say nothing about earlier", () => {
  const now = make("media_player.atv", "playing", { friendly_name: "Apple TV", media_title: "Film van nu", source: "Netflix" });
  const hass = { states: { [now.entity_id]: now } };
  expect(["off", "idle", "playing", "paused", "unavailable"].map((x) => stateLabel(hass, now, x))).toEqual(["Uit", "Aan", "Speelt", "Gepauzeerd", "Niet bereikbaar"]);
  expect(statusText(hass, now)).toBe("Aan · Film van nu"); // now it is true
});

it("the app: as source, or as app_name like an Apple TV reports it; a choice is confirmed by either", async () => {
  const atv = (app_name) => make("media_player.atv_app", "idle", { app_name, source_list: ["TV", "Netflix"] });
  expect([appOf(atv("Netflix")), appOf(make("media_player.x", "on", { source: "HDMI 1", app_name: "TV" })), appOf(atv())]).toEqual(["Netflix", "HDMI 1", null]);
  expect(streamerStatus(atv("Netflix"))).toBe("Aan · Netflix");
  const hass = (e) => ({ states: { [e.entity_id]: e }, callService: () => Promise.resolve() });
  await selectSource(hass(atv("TV")), atv("TV"), "Netflix");
  expect(withRequested(hass(atv("TV"))).states["media_player.atv_app"]._requested).toEqual({ source: "Netflix" });
  settle(hass(atv("Netflix")).states);
  expect(withRequested(hass(atv("Netflix"))).states["media_player.atv_app"]._requested).toBeUndefined();
});
it("a list never claims there is no effect unless the lamp says so", () => {
  expect(["Haardvuur", "off", null, undefined].map(effectText)).toEqual(["Haardvuur", "Geen effect", "Kies een effect", "Kies een effect"]);
});

it("volume − and + only when the player can do that, is on and does not say how loud it is", async () => {
  const p = (state, features, volume_level) => make("media_player.v", state, { supported_features: features, volume_level });
  expect([p("playing", 1024), p("idle", 1024 | 4), p("playing", 1024, 0.3), p("playing", 4), p("off", 1024), p("unavailable", 1024)].map(stepsVolume)).toEqual([true, true, false, false, false, false]);
  const hass = { callService: vi.fn(() => Promise.resolve()) };
  await stepVolume(hass, p("playing", 1024), true);
  await stepVolume(hass, p("playing", 1024), false);
  expect(hass.callService.mock.calls).toEqual([["media_player", "volume_up", { entity_id: "media_player.v" }], ["media_player", "volume_down", { entity_id: "media_player.v" }]]);
});

it("stand-by and unknown are not on, as in Home Assistant", async () => {
  const p = (state) => make("media_player.p", state, { supported_features: 128 | 256 });
  expect(["playing", "paused", "buffering", "idle", "on", "off", "standby", "unknown", "unavailable"].map((x) => isPlayerOn(p(x)))).toEqual([true, true, true, true, true, false, false, false, false]);
  const hass = (e) => ({ states: { [e.entity_id]: e }, callService: () => Promise.resolve() });
  await setPower(hass(p("idle")), p("idle"), false);
  settle(hass(p("standby")).states); // switched off, and this player calls that stand-by
  expect(withRequested(hass(p("standby"))).states["media_player.p"]._requested).toBeUndefined();
});
