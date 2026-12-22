import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import Guard, { AppProblem } from "./components/Guard/Guard.jsx";
import { HassProvider } from "./hass/HassContext.jsx";
import { resetEdges } from "./hass/edges.js";

// Home Assistant creates this element and sets four properties:
// hass (the complete state of your home), narrow, route and panel.
// On every change the property is set again, and we render again.
class CalmDashboard extends HTMLElement {
  constructor() {
    super();
    // Our own isolated box (shadow DOM): our CSS and that of Home Assistant
    // do not affect each other.
    this._shadow = this.attachShadow({ mode: "open" });

    // Home Assistant sometimes creates the element (and sets hass, route etc.) before this script
    // has fully loaded. Those values are then plain properties on the element and would hide
    // our setters below: the page stayed empty until you left and came back.
    // So we take them over here (the proper way for a web component).
    for (const name of ["hass", "narrow", "route", "panel"]) {
      if (Object.prototype.hasOwnProperty.call(this, name)) {
        const value = this[name];
        delete this[name];
        this[name] = value;
      }
    }
  }

  set hass(v) { this._hass = v; this._render(); }
  get hass() { return this._hass; }
  set narrow(v) { this._narrow = v; this._render(); }
  get narrow() { return this._narrow; }
  set route(v) { this._route = v; this._render(); }
  get route() { return this._route; }
  set panel(v) { this._panel = v; this._render(); }
  get panel() { return this._panel; }

  connectedCallback() {
    // The panel fills the whole area Home Assistant has for it. The HA element in between
    // (ha-panel-custom) has no height of its own; we give it one here.
    this.style.display = "block";
    this.style.height = "100%";
    const parent = this.parentElement;
    if (parent?.localName === "ha-panel-custom") {
      parent.style.display = "block";
      parent.style.height = "100%";
    }
    if (!this._root) this._root = createRoot(this._shadow);
    this._render();
  }

  // Home Assistant removes the page when you go to another screen:
  // then we clean up React, otherwise everything keeps running in the background.
  disconnectedCallback() {
    this._root?.unmount();
    resetEdges(); // restore Home Assistant's background and theme color
    this._root = null;
  }

  _render() {
    if (!this._root || !this._hass) return;
    this._root.render(
      <HassProvider
        value={{ hass: this._hass, narrow: this._narrow, route: this._route, panel: this._panel, element: this }}
      >
        <Guard name="the dashboard" fallback={AppProblem}>
          <App />
        </Guard>
      </HassProvider>
    );
  }
}

if (!customElements.get("calm-dashboard")) {
  customElements.define("calm-dashboard", CalmDashboard);
}
