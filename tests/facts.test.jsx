// Hard rule: the dashboard only shows states that Home Assistant has really reported.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { settle, withRequested, expectState } from "../src/hass/requested.js";
import { selectOption, playPause, moveCover, toggle, turn, execute, setTargetTemp, setBrightness, setColor, setMode, setPosition, setVolume, selectSource, setPower } from "../src/hass/actions.js";
import { contentChoice, contentText } from "../src/hass/content.js";
import { brightnessPct, hsColor, kelvin, currentColor, statusText, thermostatNow, momentText, isAssumed, stepsVolume } from "../src/hass/selectors.js";
import { HassProvider } from "../src/hass/HassContext.jsx";
import Tile from "../src/components/Tile/Tile.jsx";
import { bundleNow } from "../src/components/Bundle/Bundle.jsx";
import OnOffButtons from "../src/components/Detail/OnOffButtons.jsx";
import { RaceControlView } from "../src/components/F1/RaceControl.jsx";

const make = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes });
const house = (...list) => ({
  states: Object.fromEntries(list.map((e) => [e.entity_id, e])),
  callService: vi.fn(() => Promise.resolve()),
});
const thermostat = (state, hvac_action, more = {}) =>
  make("climate.t", state, { temperature: 19.5, current_temperature: 20.4, min_temp: 7, max_temp: 30, target_temp_step: 0.5, hvac_modes: ["off", "heat"], hvac_action, ...more });

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.advanceTimersByTime(200000); // let outstanding commands expire
  vi.useRealTimers();
});

describe("the displayed state is always the real one", () => {
  const cases = [
    ["lamp on", make("light.a", "off"), (h, e) => toggle(h, e), { on: true }],
    ["switch with an unknown state", make("switch.u", "unknown"), (h, e) => turn(h, e, true), { on: true }],
    ["brightness", make("light.a", "on", { brightness: 51 }), (h, e) => setBrightness(h, e, 80), { brightness: 80 }],
    ["color", make("light.k", "on", { color_mode: "hs", hs_color: [0, 100] }), (h, e) => setColor(h, e, [220, 80]), { color: [220, 80] }],
    ["cover", make("cover.a", "closed", { current_position: 0 }), (h, e) => setPosition(h, e, 100), { position: 100 }],
    ["mode", thermostat("off", "off"), (h, e) => setMode(h, e, "heat"), { mode: "heat" }],
    ["target temperature", thermostat("heat", "idle"), (h, e) => setTargetTemp(h, e, 22), { temperature: 22 }],
    ["cover with button", make("cover.b", "closed", { current_position: 0 }), (h, e) => moveCover(h, e, "open"), { position: 100 }],
    ["cover without position", make("cover.c", "closed"), (h, e) => moveCover(h, e, "open"), { mode: "open" }],
    ["pick list", make("select.a", "Stil", { options: ["Stil", "Sterk"] }), (h, e) => selectOption(h, e, "Sterk"), { mode: "Sterk" }],
    ["music", make("media_player.a", "paused"), (h, e) => playPause(h, e), { playing: true }],
    ["volume", make("media_player.b", "playing", { volume_level: 0.2 }), (h, e) => setVolume(h, e, 50), { volume: 50 }],
    ["power on", make("media_player.d", "off"), (h, e) => setPower(h, e, true), { power: true }],
    ["power off", make("media_player.e", "idle"), (h, e) => setPower(h, e, false), { power: false }],
    ["app", make("media_player.c", "playing", { source: "TV", source_list: ["TV", "Netflix"] }), (h, e) => selectSource(h, e, "Netflix"), { source: "Netflix" }],
  ];
  it.each(cases)("%s", (_, e, run, requested) => {
    const h = house(e);
    run(h, e);
    const { _requested, ...shown } = withRequested(h).states[e.entity_id];
    expect(shown).toEqual(e);
    expect(_requested).toEqual(requested);
  });

  it("drops the marker as soon as the device reports the state", () => {
    expectState("light.a", "on", true);
    const on = house(make("light.a", "on"));
    settle(on.states);
    expect(withRequested(on).states["light.a"]._requested).toBeUndefined();
  });

  it("drops the marker when Home Assistant returns an error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const e = make("light.a", "off");
    const h = { ...house(e), callService: () => Promise.reject(new Error("no")) };
    expect(await toggle(h, e)).toBe(false);
    expect(withRequested(h).states["light.a"]).toEqual(e);
    expect(await execute(h, make("scene.a", ""))).toBe(false);
  });

  it("drops the marker after the waiting time", () => {
    const h = house(make("light.a", "off"));
    expectState("light.a", "on", true);
    vi.advanceTimersByTime(7000);
    expect(withRequested(h).states["light.a"]._requested).toBeUndefined();
  });
});

describe("thermostat", () => {
  it("is only orange while it is really heating", () => {
    expect(thermostatNow(thermostat("heat", "idle"))).toMatchObject({ color: "gray", text: "In rust", heating: false });
    expect(thermostatNow(thermostat("heat", "heating"))).toMatchObject({ color: "orange", text: "Verwarmt", heating: true });
    expect(thermostatNow(thermostat("cool", "cooling")).color).toBe("blue");
    expect(thermostatNow(thermostat("unknown", undefined))).toEqual({ color: "gray", text: "Onbekend", heating: false });
  });
  it("claims nothing when hvac_action is missing", () => {
    expect(thermostatNow(thermostat("heat", undefined))).toEqual({ color: "gray", text: "Stand: verwarmen", heating: false });
  });
  it("the card stays neutral after you raise the temperature", () => {
    const e = thermostat("heat", "idle");
    const h = house(e);
    setTargetTemp(h, e, 22);
    const html = renderToStaticMarkup(
      <HassProvider value={{ hass: h }}><Tile tile={{ id: "t", entity: e.entity_id }} /></HassProvider>
    );
    expect(html).toContain("22,0°");
    expect(html).toContain("is-pending");
    expect(html).toContain("In rust");
    expect(html).not.toMatch(/orange|is-active/);
  });
  it("hides inline controls for an unavailable light", () => {
    const e = make("light.a", "unavailable", {
      supported_color_modes: ["brightness", "color_temp", "hs"],
      color_mode: "hs",
      brightness: 128,
      hs_color: [1, 100],
      effect_list: ["effect"],
    });
    const h = house(e);
    const html = renderToStaticMarkup(
      <HassProvider value={{ hass: h }}><Tile tile={{ id: "t", entity: e.entity_id, columns: 12, inline: true }} /></HassProvider>
    );
    expect(html).not.toContain("brightness-bar");
    expect(html).not.toContain("kelvin-slider");
    expect(html).not.toContain('class="swatches"');
    expect(html).not.toContain("color-bar");
    expect(html).not.toContain('class="tile-select"');
  });
  it("quick taps become one command", async () => {
    const e = thermostat("heat", "idle");
    const h = house(e);
    for (const t of [20, 20.5, 21]) setTargetTemp(h, e, t);
    await vi.advanceTimersByTimeAsync(800);
    expect(h.callService).toHaveBeenCalledTimes(1);
    expect(h.callService).toHaveBeenCalledWith("climate", "set_temperature", { entity_id: "climate.t", temperature: 21 });
  });
});

describe("a media player says whether it plays", () => {
  const shown = (state, more) => {
    const e = make("media_player.s", state, { friendly_name: "Speaker", media_title: "Lied", media_artist: "Zanger", entity_picture: "/hoes.jpg", ...more });
    const html = renderToStaticMarkup(<HassProvider value={{ hass: house(e) }}><Tile tile={{ id: "t", entity: e.entity_id }} /></HassProvider>);
    const part = (c) => new RegExp(`class="${c}">([^<]*)<`).exec(html)?.[1];
    return [part("tile-name"), part("tile-status"), html.includes("hoes.jpg")];
  };
  it.each([
    ["playing", ["Lied", "Zanger · Speaker", true]],
    ["paused", ["Lied", "Gepauzeerd · Zanger · Speaker", true]],
    ["buffering", ["Lied", "Laadt · Zanger · Speaker", true]],
    ["idle", ["Speaker", "Niet actief", false]],
    ["standby", ["Speaker", "Stand-by", false]],
    ["off", ["Speaker", "Uit", false]],
    ["unknown", ["Speaker", "Onbekend", false]],
    ["unavailable", ["Speaker", "Niet bereikbaar", false]],
  ])("%s", (state, expected) => expect(shown(state)).toEqual(expected));
  it("without a title it says the state", () => expect(shown("playing", { media_title: undefined })).toEqual(["Speaker", "Speelt", false]));
});

describe("status text", () => {
  const text = (id, state, a) => statusText({}, make(id, state, a));
  it("unavailable is never 'off' or 'closed'", () => {
    for (const id of ["light.a", "switch.a", "cover.a", "climate.a", "sensor.a", "binary_sensor.a"])
      expect(text(id, "unavailable", { device_class: "timestamp" })).toBe("Niet bereikbaar");
  });
  it("a cover without a position shows no percentage", () => {
    expect(text("cover.a", "open")).toBe("Open");
    expect(text("cover.a", "open", { current_position: 40 })).toBe("Open · 40%");
    expect(text("cover.a", "closing", { current_position: 40 })).toBe("Gaat dicht · 40%");
  });
  it("moments", () => {
    const now = new Date(2026, 11, 20, 14, 0);
    const at = (u, m, d = 20) => momentText(new Date(2026, 11, d, u, m).toISOString(), now);
    expect(at(15, 25)).toBe("over 1 u 25 min");
    expect(at(14, 42)).toBe("over 42 min");
    expect(at(16, 0)).toBe("over 2 u");
    expect(at(13, 5)).toBe("om 13:05");
    expect(text("sensor.a", "unknown", { device_class: "timestamp" })).toBe("Geen tijd bekend");
  });
});

describe("a bundle only summarizes facts", () => {
  const summaryOf = (domain, states) => {
    const list = states.map((s, i) => make(`${domain}.r${i}`, s));
    return bundleNow(house(...list), list.map((e) => ({ id: e.entity_id, entity: e.entity_id }))).text;
  };
  it.each([
    [["open", "open"], "Alles open"],
    [["closed", "closed"], "Alles dicht"],
    [["open", "closed", "closed"], "1 van 3 open"],
    [["unavailable"], "Niet bereikbaar"],
    // "Alles" only if it is true for all of them; unknown is never closed
    [["open", "unavailable"], "1 open · 1 niet bereikbaar"],
    [["closed", "closed", "unknown"], "2 dicht · 1 onbekend"],
    [["open", "closed", "unknown"], "1 open · 1 dicht · 1 onbekend"],
    [["unknown", "unknown"], "Onbekend"],
    [["unknown", "unavailable"], "1 onbekend · 1 niet bereikbaar"],
    [["closing", "closing"], "Gaat dicht"],
    [["closing", "closed", "unknown"], "Gaat dicht · 1 onbekend"],
    [["opening", "closing"], "Gaat open"],
  ])("covers: %s", (states, text) => expect(summaryOf("cover", states)).toBe(text));
  it.each([
    [["on", "on"], "Alles aan"],
    [["off", "off"], "Alles uit"],
    [["on", "off"], "1 van 2 aan"],
    [["off", "unknown"], "1 uit · 1 onbekend"],
    [["unknown"], "Onbekend"],
  ])("lamps: %s", (states, text) => expect(summaryOf("light", states)).toBe(text));
});

it("a lamp that is on is never at 0%, and without a brightness it counts as full", () => {
  const pct = (state, a) => brightnessPct(make("light.a", state, a));
  expect([pct("on", { brightness: 1 }), pct("on", { brightness: 128 }), pct("on", { brightness: 255 }), pct("on", {}), pct("off", {})]).toEqual([1, 50, 100, 100, 0]);
  expect(statusText({}, make("light.a", "on", { brightness: 1 }))).toBe("1%");
  expect(statusText({}, make("light.a", "on", {}))).toBe("Aan"); // no number that nobody reported
});

describe("color of a lamp", () => {
  it("is only a fact once the lamp reports it", () => {
    expect(currentColor(make("light.a", "off", { hs_color: [0, 100] }))).toBeNull();
    expect(currentColor(make("light.a", "on", { hs_color: [28, 60], color_mode: "color_temp" }))).toBeNull();
    expect(kelvin(make("light.a", "off", {}))).toBeNull();
    const e = make("light.a", "on", { color_mode: "hs", hs_color: [219.4, 81] });
    expectState("light.a", "color", [220, 80]);
    settle(house(e).states);
    expect(withRequested(house(e)).states["light.a"]._requested).toBeUndefined();
  });
  it("converts colors correctly", () => {
    expect([[0, 100], [120, 100], [240, 100], [0, 0]].map(hsColor)).toEqual(["rgb(255, 0, 0)", "rgb(0, 255, 0)", "rgb(0, 0, 255)", "rgb(255, 255, 255)"]);
  });
});

describe("custom text", () => {
  const e = { ...make("climate.a", "heat", { current_temperature: 20.4 }), last_changed: "2026-12-20T12:00:00Z" };
  const now = new Date("2026-12-20T14:05:00Z");
  it("leaves out what is not reported, and never hides that something is unavailable", () => {
    expect(contentText({}, e, ["attr:current_temperature", "changed", "attr:humidity"], "x", now)).toBe("20,4° · 2 u geleden");
    expect(contentText({}, e, [], "x", now)).toBeNull();
    expect(contentText({}, { ...e, state: "unavailable" }, [], "Niet bereikbaar", now)).toBe("Niet bereikbaar");
  });
});

describe("race control", () => {
  const show = (props) => renderToStaticMarkup(<RaceControlView block={{ id: "f", f1: "race_control" }} items={[]} session={{}} {...props} />);
  it("says it when the state of the track could not be updated", () => {
    const track = "RED", text = "Bijwerken van de baanstatus lukte niet";
    expect(show({ track, trackStale: true })).toContain(text);
    expect(show({ track })).not.toContain(text);
    expect(show({ track: null, trackStale: true })).not.toContain(text); // no state shown, so nothing to warn about
  });
});

describe("a device that never reports back", () => {
  it("is recognized by what Home Assistant says, not when it is unavailable", () => {
    expect(isAssumed(make("switch.a", "on", { assumed_state: true }))).toBe(true);
    expect(isAssumed(make("switch.a", "on"))).toBe(false);
    expect(isAssumed(make("switch.a", "unavailable", { assumed_state: true }))).toBe(false);
  });
  it("colors what is assumed, and nothing when it is unknown", () => {
    const pressed = (on) => [...renderToStaticMarkup(<OnOffButtons on={on} label="x" onChoose={() => {}} />).matchAll(/aria-pressed="(\w+)"/g)].map((m) => m[1]);
    expect(pressed(true)).toEqual(["true", "false"]);
    expect(pressed(false)).toEqual(["false", "true"]);
    expect(pressed(null)).toEqual(["false", "false"]);
  });
  it("keeps the volume buttons when a player is only assumed to be off", () => {
    expect(stepsVolume(make("media_player.a", "off", { supported_features: 1024, assumed_state: true }))).toBe(true);
    expect(stepsVolume(make("media_player.a", "off", { supported_features: 1024 }))).toBe(false);
  });
});

describe("order of the text below the name", () => {
  const e = { ...make("climate.a", "heat", { current_temperature: 20.4, humidity: 50 }), last_changed: "2026-12-23T10:00:00Z" };
  it("follows the order you chose", () => {
    expect(contentText({}, e, ["attr:humidity", "attr:current_temperature"], "x")).toBe("50 · 20,4°");
    expect(contentText({}, e, ["attr:current_temperature", "attr:humidity"], "x")).toBe("20,4° · 50");
  });
  it("offers what you chose first, in your order, then the rest", () => {
    const { chosen, rest } = contentChoice({}, e, ["attr:humidity", "state"]);
    expect(chosen.map((o) => o.label)).toEqual(["Vochtigheid", "Stand"]);
    expect(rest.map((o) => o.id)).toEqual(["changed", "attr:current_temperature"]);
  });
  it("keeps something in the list that the device does not report now", () => {
    expect(contentChoice({}, e, ["attr:battery_level", "area"]).chosen).toEqual([{ id: "attr:battery_level", label: "Batterij" }, { id: "area", label: "Ruimte" }]);
  });
});
