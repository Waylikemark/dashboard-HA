import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Select from "../src/components/controls/Select/Select.jsx";
import { HassProvider } from "../src/hass/HassContext.jsx";
import Tile from "../src/components/Tile/Tile.jsx";

const options = [{ value: null, label: "Automatisch" }, { value: "a", label: "Keuken" }, { value: "b", label: "Woonkamer" }];

describe("select menu", () => {
  it("is our own button, not a native select", () => {
    const html = renderToStaticMarkup(<Select label="Plek" value="a" options={options} onChange={() => {}} />);
    expect(html).not.toContain("<select");
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain("Keuken");
  });
  it("shows the option without a value when the value is null", () => {
    expect(renderToStaticMarkup(<Select value={null} options={options} onChange={() => {}} />)).toContain("Automatisch");
  });
  it("shows the placeholder when the value is not in the list", () => {
    const html = renderToStaticMarkup(<Select value="x" placeholder="Geen effect" options={options.slice(1)} onChange={() => {}} />);
    expect(html).toContain("Geen effect");
  });
  it("stays closed until it is opened", () => {
    expect(renderToStaticMarkup(<Select value="a" options={options} onChange={() => {}} />)).not.toContain('role="listbox"');
  });
  it("a pick list tile uses it", () => {
    const e = { entity_id: "select.a", state: "Stil", attributes: { friendly_name: "Modus", options: ["Stil", "Sterk"] } };
    const hass = { states: { [e.entity_id]: e }, callService: () => {}, callWS: async () => [], locale: { language: "nl" }, config: { unit_system: {} } };
    const html = renderToStaticMarkup(<HassProvider value={{ hass }}><Tile tile={{ id: "t", entity: e.entity_id }} /></HassProvider>);
    expect(html).toContain("tile-select");
    expect(html).not.toContain("<select");
  });
});
