import { describe, expect, it, vi } from "vitest";
import { MAX_ZOOM, canvasScale, clampZoom, scrollAfterZoom } from "../src/pdf/zoom.js";
import { fetchPdf } from "../src/pdf/load.js";

describe("zooming in a pdf", () => {
  it("keeps what is under your fingers in place", () => {
    const scroll = scrollAfterZoom(100, 50, 1, 2); // the point at 150 is at 300 after zooming
    expect(scroll + 50).toBe(300);
    expect(scrollAfterZoom(scroll, 50, 2, 1)).toBe(100);
    expect(scrollAfterZoom(0, 50, 2, 1)).toBe(0); // never past the edge
  });
  it("never gets smaller than the width of the screen", () => expect([0.2, 1.5, 99].map(clampZoom)).toEqual([1, 1.5, MAX_ZOOM]));
  it("draws sharp, but not larger than an iPhone can handle", () => {
    const a4 = { width: 595, height: 842 };
    expect(canvasScale(a4, 595, 3)).toBe(3);
    const scale = canvasScale(a4, 595 * 5, 3);
    expect(a4.width * scale * a4.height * scale).toBeLessThanOrEqual(12_000_001);
  });
});

describe("fetching a pdf through Home Assistant", () => {
  it("asks once, and hands out a fresh copy every time", async () => {
    const callWS = vi.fn(async () => ({ response: { returncode: 0, stdout: btoa("%PDF-") } }));
    const first = await fetchPdf({ callWS }, "https://www.fia.com/a.pdf");
    first.fill(0); // pdf.js takes the bytes away
    expect(String.fromCharCode(...(await fetchPdf({ callWS }, "https://www.fia.com/a.pdf")))).toBe("%PDF-");
    expect(callWS).toHaveBeenCalledTimes(1);
    expect(callWS.mock.calls[0][0]).toMatchObject({ service: "calm_dashboard_pdf", service_data: { url: "https://www.fia.com/a.pdf" }, return_response: true });
  });
  it("fails when Home Assistant could not get it, and does not remember that", async () => {
    const callWS = vi.fn(async () => ({ response: { returncode: 1, stdout: "", stderr: "De FIA gaf fout 404" } }));
    await expect(fetchPdf({ callWS }, "https://www.fia.com/b.pdf")).rejects.toThrow("404");
    await expect(fetchPdf({ callWS }, "https://www.fia.com/b.pdf")).rejects.toThrow();
    expect(callWS).toHaveBeenCalledTimes(2);
  });
});
