// Switching background color: a new layer fades in over the old one.
import { describe, expect, it } from "vitest";
import { MAX_LAYERS, addLayer, keyOf, settleLayers } from "../src/components/Background/layers.js";

describe("background layers", () => {
  it("starts with one layer that does not fade (nothing to fade from)", () => {
    const layers = addLayer([], ["blue", "blue"], 0);
    expect(layers).toHaveLength(1);
    expect(layers[0].fade).toBe(false);
  });

  it("puts a new layer on top that does fade in", () => {
    const layers = addLayer(addLayer([], ["blue", "blue"], 0), ["purple", "purple"], 1);
    expect(layers.map((l) => l.one)).toEqual(["blue", "purple"]);
    expect(layers[1].fade).toBe(true);
  });

  it("drops everything below the newest layer once it has faded in", () => {
    let layers = addLayer([], ["blue", "blue"], 0);
    layers = addLayer(layers, ["orange", "orange"], 1);
    layers = addLayer(layers, ["teal", "teal"], 2);
    expect(settleLayers(layers).map((l) => l.one)).toEqual(["teal"]);
    expect(settleLayers(layers)[0].fade).toBe(false);
  });

  it("keeps only the newest few layers when you switch very quickly", () => {
    let layers = [];
    for (let i = 0; i < 10; i++) layers = addLayer(layers, [`c${i}`, `c${i}`], i);
    expect(layers).toHaveLength(MAX_LAYERS);
    expect(layers.at(-1).one).toBe("c9");
  });

  it("a plain surface has no layers at all, and the next color fades in over the plain surface", () => {
    expect(addLayer([{ id: 0 }], null, 1)).toEqual([]);
    expect(addLayer([], ["blue", "teal"], 2)[0].fade).toBe(false);
    expect(keyOf(null)).toBe("");
    expect(keyOf(["blue", "teal"])).toBe("blue|teal");
  });
});
