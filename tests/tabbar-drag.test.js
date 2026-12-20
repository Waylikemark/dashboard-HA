// Dragging the lens of the tab bar: which tab is chosen, and where does the lens go.
import { describe, expect, it } from "vitest";
import { clampLens, lensOffset, nearestTab, tabCenters } from "../src/components/TabBar/drag.js";

const centers = [50, 140, 230, 320]; // four tabs, 90px apart

describe("tab bar drag", () => {
  it("reads the middle of every tab", () => {
    const buttons = [{ offsetLeft: 7, offsetWidth: 86 }, { offsetLeft: 93, offsetWidth: 86 }];
    expect(tabCenters(buttons)).toEqual([50, 136]);
  });

  it("picks the nearest tab", () => {
    expect(nearestTab(50, centers)).toBe(0);
    expect(nearestTab(94, centers)).toBe(0);
    expect(nearestTab(96, centers)).toBe(1);
    expect(nearestTab(230, centers)).toBe(2);
    expect(nearestTab(9999, centers)).toBe(3);
    expect(nearestTab(-500, centers)).toBe(0);
  });

  it("keeps the lens between the first and the last tab", () => {
    expect(clampLens(-20, centers)).toBe(50);
    expect(clampLens(400, centers)).toBe(320);
    expect(clampLens(180, centers)).toBe(180);
  });

  it("measures the lens from the first tab, which is where it rests at index 0", () => {
    expect(lensOffset(50, centers)).toBe(0);
    expect(lensOffset(230, centers)).toBe(180);
    expect(lensOffset(-100, centers)).toBe(0);
    expect(lensOffset(900, centers)).toBe(270);
  });

  it("works with a single tab", () => {
    expect(nearestTab(10, [60])).toBe(0);
    expect(lensOffset(10, [60])).toBe(0);
  });
});
