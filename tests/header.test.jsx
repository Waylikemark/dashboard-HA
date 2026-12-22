// Subtitle and badges under the title of a tab: defaults, cleaning up stored values, and the hard rule (only facts).
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { badgesOf, itemText, showsName, subtitleOf } from "../src/settings/header.js";
import { sanitize } from "../src/settings/store.js";
import { HassProvider } from "../src/hass/HassContext.jsx";
import { Badges, Subtitle } from "../src/components/TabHeader/TabHeader.jsx";

const make = (entity_id, state, attributes = {}) => ({ entity_id, state, attributes });
const house = (...list) => ({ states: Object.fromEntries(list.map((e) => [e.entity_id, e])), callService: () => Promise.resolve() });
const values = { weather: null, hiddenPeople: [] };
const html = (hass, node) => renderToStaticMarkup(<HassProvider value={{ hass }}>{node}</HassProvider>);

describe("defaults until you choose", () => {
  const hass = house(make("person.a", "home"), make("person.b", "not_home"));
  it("the start screen shows date, weather and the people", () => {
    expect(subtitleOf({}, 0, values).map((x) => x.type)).toEqual(["date", "weather"]);
    expect(badgesOf(hass, {}, 0, values).map((x) => x.entity)).toEqual(["person.a", "person.b"]);
  });
  it("keeps the chosen weather entity and the hidden people of before", () => {
    expect(subtitleOf({}, 0, { ...values, weather: "weather.x" })[1].entity).toBe("weather.x");
    expect(badgesOf(hass, {}, 0, { ...values, hiddenPeople: ["person.b"] }).map((x) => x.entity)).toEqual(["person.a"]);
  });
  it("other tabs start empty", () => {
    expect(subtitleOf({}, 1, values)).toEqual([]);
    expect(badgesOf(hass, {}, 1, values)).toEqual([]);
  });
  it("an empty choice stays empty (the start screen without any subtitle)", () => {
    expect(subtitleOf({ subtitle: [] }, 0, values)).toEqual([]);
    expect(badgesOf(hass, { badges: [] }, 0, values)).toEqual([]);
  });
});

describe("stored values are cleaned up", () => {
  it("drops items that are broken, keeps the rest", () => {
    const tab = sanitize({
      tabs: [{ id: "t", name: "T", groups: [], subtitle: [{ id: "a", type: "date" }, { id: "b", type: "entity" }, { type: "weather" }, { id: "c", type: "nope" }, { id: "d", type: "entity", entity: "sensor.x" }], badges: [{ id: "e", entity: "sensor.y" }, { id: "f" }, null] }],
    }).tabs[0];
    expect(tab.subtitle.map((x) => x.id)).toEqual(["a", "d"]);
    expect(tab.badges.map((x) => x.id)).toEqual(["e"]);
  });
  it("not chosen is not the same as empty", () => {
    const tab = sanitize({ tabs: [{ id: "t", name: "T", groups: [] }, { id: "u", name: "U", groups: [], subtitle: [], badges: [] }] }).tabs;
    expect(tab[0].subtitle).toBeUndefined();
    expect(tab[1].subtitle).toEqual([]);
  });
});

describe("only facts", () => {
  const tab = { subtitle: [{ id: "w", type: "weather" }, { id: "s", type: "entity", entity: "sensor.t" }, { id: "m", type: "entity", entity: "sensor.weg" }] };
  it("an unreachable weather entity says so instead of disappearing or showing numbers", () => {
    const out = html(house(make("weather.h", "unavailable", { temperature: 12 }), make("sensor.t", "unavailable")), <Subtitle tab={tab} index={1} />);
    expect(out).toContain("Weer niet bereikbaar");
    expect(out).not.toContain("12°");
  });
  it("unknown weather also says so", () => {
    expect(html(house(make("weather.h", "unknown")), <Subtitle tab={tab} index={1} />)).toContain("Weer niet bereikbaar");
  });
  it("weather without a temperature shows no dash degrees", () => {
    const out = html(house(make("weather.h", "sunny")), <Subtitle tab={{ subtitle: [{ id: "w", type: "weather" }] }} index={1} />);
    expect(out).toContain("Zonnig");
    expect(out).not.toContain("–°");
  });
  it("no weather entity in Home Assistant: nothing, no made-up weather", () => {
    expect(html(house(), <Subtitle tab={{ subtitle: [{ id: "w", type: "weather" }] }} index={1} />)).not.toContain("Weer");
  });
  it("the chosen weather entity is gone: says so, and never shows another one", () => {
    const other = house(make("weather.other", "sunny", { temperature: 21 }));
    const out = html(other, <Subtitle tab={{ subtitle: [{ id: "w", type: "weather", entity: "weather.gone" }] }} index={1} />);
    expect(out).toContain("Weer niet gevonden");
    expect(out).not.toContain("21°");
    expect(html(other, <Subtitle tab={{ subtitle: [{ id: "w", type: "weather" }] }} index={1} />)).toContain("21°"); // automatic
  });
  it("an unreachable sensor shows Niet bereikbaar, a missing one Niet gevonden", () => {
    const out = html(house(make("sensor.t", "unavailable")), <Subtitle tab={tab} index={1} />);
    expect(out).toContain("Niet bereikbaar");
    expect(out).toContain("Niet gevonden");
  });
  it("a badge of an unreachable device says so and cannot be opened when it does not exist", () => {
    const out = html(house(make("sensor.t", "unavailable")), <Badges tab={{ badges: [{ id: "a", entity: "sensor.t" }, { id: "b", entity: "sensor.weg" }] }} index={1} />);
    expect(out).toContain("Niet bereikbaar");
    expect(out).toMatch(/disabled=""[^>]*>.*Niet gevonden/s);
  });
});

describe("what an item shows", () => {
  const t = make("climate.t", "heat", { current_temperature: 20.4, temperature: 21, hvac_action: "heating" });
  it("the state by default, the attribute you choose otherwise", () => {
    expect(itemText(house(t), t, {}, new Date())).toBe("Verwarmt");
    expect(itemText(house(t), t, { content: ["attr:current_temperature"] }, new Date())).toContain("20,4");
    expect(itemText(house(t), t, { content: [] }, new Date())).toBeNull();
  });
  it("unreachable is always said, whatever you chose", () => {
    const off = make("climate.t", "unavailable", { current_temperature: 20.4 });
    expect(itemText(house(off), off, { content: ["attr:current_temperature"] }, new Date())).toBe("Niet bereikbaar");
  });
  it("an attribute the device does not report is left out, not made up", () => {
    expect(itemText(house(t), t, { content: ["attr:humidity"] }, new Date())).toBeNull();
  });
  it("a missing entity says so", () => {
    expect(itemText(house(), undefined, { content: ["state"] }, new Date())).toBe("Niet gevonden");
  });
  it("name and icon of a subtitle item come from your choice", () => {
    const out = html(house(make("sensor.t", "18.9", { unit_of_measurement: "°C" })), <Subtitle tab={{ subtitle: [{ id: "s", type: "entity", entity: "sensor.t", name: "Slaapkamer" }] }} index={1} />);
    expect(out).toContain("Slaapkamer ");
  });
});

describe("the name can be left out", () => {
  const sensor = make("sensor.t", "18.9", { friendly_name: "Slaapkamer temperatuur", unit_of_measurement: "°C" });
  it("by default a badge shows its name and the subtitle only when you gave one", () => {
    expect(showsName({}, "badges")).toBe(true);
    expect(showsName({}, "subtitle")).toBe(false);
    expect(showsName({ name: "Slaapkamer" }, "subtitle")).toBe(true);
  });
  it("your choice wins", () => {
    expect(showsName({ showName: false, name: "Slaapkamer" }, "subtitle")).toBe(false);
    expect(showsName({ showName: false }, "badges")).toBe(false);
    expect(showsName({ showName: true }, "subtitle")).toBe(true);
  });
  it("a badge without name shows only the value, with name the name too", () => {
    const tab = (showName) => ({ badges: [{ id: "a", entity: "sensor.t", showName }] });
    expect(html(house(sensor), <Badges tab={tab(true)} index={1} />)).toContain("Slaapkamer temperatuur");
    const out = html(house(sensor), <Badges tab={tab(false)} index={1} />);
    expect(out).not.toContain("Slaapkamer temperatuur");
    expect(out).toContain("18,9");
  });
  it("the subtitle can show the name from Home Assistant when you switch it on", () => {
    const out = html(house(sensor), <Subtitle tab={{ subtitle: [{ id: "s", type: "entity", entity: "sensor.t", showName: true }] }} index={1} />);
    expect(out).toContain("Slaapkamer temperatuur");
  });
});
