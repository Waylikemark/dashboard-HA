import { beforeEach, describe, expect, it } from "vitest";
import { sanitize, save, settings } from "../src/settings/store.js";
import { addHeading, mergeWithPrevious, sectionsOf, splitAtHeading, tileEntities } from "../src/settings/layout.js";
import { loadSettings } from "./loaded.js";

loadSettings();

const t = (id) => ({ id, entity: `light.${id}` });
const h = (heading, sub) => ({ id: `h-${heading}`, heading, ...(sub && { sub: true }) });
const hass = { callWS: async () => null };
const groups = () => settings().tabs[0].groups;
const brief = (g) => [g.name, ...g.tiles.map((x) => x.heading ?? x.id)];
const shown = (tiles, hidden = []) => sectionsOf(tiles, (x) => !hidden.includes(x.id)).map((s) => [s.headings.map((x) => x.heading), s.tiles.map((x) => x.id)]);

beforeEach(() => save(hass, () => ({ tabs: [{ id: "tab", name: "Thuis", groups: [
  { id: "g1", name: "Woonkamer", tiles: [t("a"), { ...t("b"), columns: 12 }] }, { id: "g2", name: "Balkon", tiles: [t("c")] }, { id: "g3", name: "", tiles: [t("d")] },
] }] })));

describe("titles between tiles", () => {
  it("divide the group into stretches", () => {
    expect(shown([t("a"), h("Balkon"), t("b"), t("c")])).toEqual([[[], ["a"]], [["Balkon"], ["b", "c"]]]);
  });
  it("disappear when nothing under them is shown, but a title also counts what is under its subtitles", () => {
    const tiles = [h("Overig"), h("Keuken", true), t("a"), h("Slaapkamer", true), t("b"), h("Leeg")];
    expect(shown(tiles)).toEqual([[["Overig", "Keuken"], ["a"]], [["Slaapkamer"], ["b"]]]);
    expect(shown(tiles, ["a"])).toEqual([[["Overig", "Slaapkamer"], ["b"]]]);
    expect(shown(tiles, ["a", "b"])).toEqual([]);
  });
  it("do not show without text, and do not move under another title", () => {
    expect(shown([{ id: "x", heading: "" }, t("a")])).toEqual([[[], ["a"]]]);
    expect(shown([h("Een"), t("a"), h("Twee"), t("b")], ["a"])).toEqual([[["Twee"], ["b"]]]);
  });
  it("survive storing, and damaged ones are dropped", () => {
    const tiles = [{ id: "1", heading: "Balkon", sub: true }, { id: "2", heading: 5 }, { heading: "x" }, t("a")];
    expect(sanitize({ tabs: [{ id: "t", groups: [{ id: "g", tiles }] }] }).tabs[0].groups[0].tiles).toEqual([tiles[0], tiles[3]]);
    expect(tileEntities(tiles[0])).toEqual([]);
  });
});

describe("merging and splitting groups", () => {
  it("puts a group under the previous one with its name as title, keeping every option", async () => {
    await mergeWithPrevious(hass, "tab", "g2");
    expect(groups().map(brief)).toEqual([["Woonkamer", "a", "b", "Balkon", "c"], ["", "d"]]);
    expect(groups()[0].tiles[1]).toEqual({ ...t("b"), columns: 12 });
    await mergeWithPrevious(hass, "tab", "g3"); // no name: no title
    expect(groups().map(brief)).toEqual([["Woonkamer", "a", "b", "Balkon", "c", "d"]]);
    await mergeWithPrevious(hass, "tab", "g1"); // the first one has nothing above it
    expect(groups()).toHaveLength(1);
  });
  it("splitting is the way back", async () => {
    const before = groups().map(brief);
    await mergeWithPrevious(hass, "tab", "g2");
    splitAtHeading(hass, "tab", "g1", groups()[0].tiles.find((x) => x.heading).id);
    expect(groups().map(brief)).toEqual(before);
  });
  it("splits up to the next title and takes subtitles along", async () => {
    await save(hass, (w) => ({ ...w, tabs: [{ id: "tab", name: "T", groups: [{ id: "g", name: "A", tiles: [t("a"), h("B"), t("b"), h("b2", true), t("c"), h("C"), t("d")] }] }] }));
    splitAtHeading(hass, "tab", "g", "h-B");
    expect(groups().map(brief)).toEqual([["A", "a", "C", "d"], ["B", "b", "b2", "c"]]);
  });
  it("adds an empty title at the end", () => {
    const id = addHeading(hass, "tab", "g1");
    expect(groups()[0].tiles.at(-1)).toEqual({ id, heading: "" });
  });
});
