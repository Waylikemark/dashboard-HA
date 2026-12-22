import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Guard from "../src/components/Guard/Guard.jsx";
import { allSettings, followSettings, save, saveAll } from "../src/settings/store.js";
import { answerWith } from "./loaded.js";

const mine = { views: [{ id: "a", name: "Telefoon", tabs: [{ id: "t", name: "Thuis", groups: [] }] }, { id: "b", name: "Tablet", tabs: [] }], assign: { u: "b" }, start: {} };

describe("saving before the layout was loaded", () => {
  let warn;
  beforeEach(() => {
    vi.useFakeTimers();
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.useRealTimers();
    warn.mockRestore();
  });
  const hass = () => ({ callWS: vi.fn(() => Promise.resolve()) });

  it("sends nothing while there is no answer, also after the waiting time", async () => {
    const h = hass();
    const stop = followSettings({ subscribeMessage: () => new Promise(() => {}) });
    await save(h, (v) => ({ ...v, weather: "weather.demo" }));
    vi.advanceTimersByTime(5000);
    await saveAll(h, () => ({ views: [] }));
    expect(h.callWS).not.toHaveBeenCalled();
    stop();
  });
  it("tries again when Home Assistant refuses, and can save once the layout is there", async () => {
    const h = hass();
    const subscribeMessage = vi.fn().mockRejectedValueOnce(new Error("lost")).mockImplementation(answerWith(mine).subscribeMessage);
    const stop = followSettings({ subscribeMessage });
    await vi.advanceTimersByTimeAsync(100);
    await save(h, (v) => ({ ...v, weather: "weather.demo" }));
    expect(h.callWS).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(allSettings().views.map((v) => v.name)).toEqual(["Telefoon", "Tablet"]);
    await save(h, (v) => ({ ...v, weather: "weather.demo" }));
    expect(h.callWS.mock.calls[0][0].value.views.map((v) => v.name)).toEqual(["Telefoon", "Tablet"]);
    stop();
  });
  it("stops trying when the dashboard is closed", async () => {
    const subscribeMessage = vi.fn().mockRejectedValue(new Error("lost"));
    const stop = followSettings({ subscribeMessage });
    await vi.advanceTimersByTimeAsync(100);
    stop();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(subscribeMessage).toHaveBeenCalledTimes(1);
  });
});

// Without a browser React does not run error boundaries, so here only the parts; the whole was checked in the demo.
describe("guard", () => {
  const guard = (props, state) => Object.assign(new Guard(props), { props, state, setState(s) { this.state = { ...this.state, ...s }; } });
  it("shows the content, and the fallback after an error", () => {
    expect(renderToStaticMarkup(<Guard fallback="x"><b>ok</b></Guard>)).toBe("<b>ok</b>");
    expect(guard({ fallback: "x", children: "ok" }, Guard.getDerivedStateFromError()).render()).toBe("x");
  });
  it("tries again when what it watches changes, and only then", () => {
    const g = guard({ watch: [1, 2] }, { failed: true });
    g.componentDidUpdate({ watch: [1, 2] });
    expect(g.state.failed).toBe(true);
    g.componentDidUpdate({ watch: [1, 1] });
    expect(g.state.failed).toBe(false);
  });
});
