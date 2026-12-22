import { describe, expect, it } from "vitest";
import { greets } from "../src/settings/header.js";
import { sanitize } from "../src/settings/store.js";

describe("greeting on the start screen", () => {
  it("is on by default, only on the first tab", () => {
    expect(greets({ id: "a" }, 0)).toBe(true);
    expect(greets({ id: "b" }, 1)).toBe(false);
  });
  it("can be turned off, and that survives storing", () => {
    const [tab] = sanitize(JSON.parse(JSON.stringify({ tabs: [{ id: "a", name: "Thuis", greeting: false }] }))).tabs;
    expect(greets(tab, 0)).toBe(false);
  });
});
