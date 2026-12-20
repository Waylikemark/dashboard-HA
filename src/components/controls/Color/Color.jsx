import { useRef } from "react";
import { Sun } from "@phosphor-icons/react";
import LevelSlider from "../LevelSlider/LevelSlider.jsx";
import { useHass } from "../../../hass/HassContext.jsx";
import { useLiveValue } from "../../../hass/useLiveValue.js";
import { brightnessPct, hsColor, canColorTemp, kelvin, kelvinRange, currentColor, lampStyle, sameColor } from "../../../hass/selectors.js";
import { setBrightness, setColor, setColorTemp } from "../../../hass/actions.js";

// Everything to set the light of a lamp. A dot or ring only appears if the lamp really reports that color.

// The large surface from the Home app, filled with the color of the light. The percentage is at the top of the sheet.
export function BrightnessSlider({ e, label }) {
  const { hass } = useHass();
  return (
    <LevelSlider
      className="tall lamp-dimmer" style={lampStyle(e)} orientation="vertical" label={`Helderheid ${label}`} live
      value={brightnessPct(e)} requested={e._requested?.brightness} onChange={(p) => setBrightness(hass, e, p)}
      content={() => <span className="slider-content"><Sun size={34} weight="fill" /></span>}
    />
  );
}

// Brightness as a bar in a tile, beside the text or below it. The fill is the real brightness, except under your finger.
export function BrightnessBar({ e, label }) {
  const { hass } = useHass();
  return (
    <LevelSlider
      className="tile-slider brightness-bar" style={lampStyle(e)} label={`Helderheid ${label}`} live disabled={e.state === "unavailable"}
      value={brightnessPct(e)} requested={e._requested?.brightness} onChange={(p) => setBrightness(hass, e, p)}
      content={(v, dragging) => <span className="slider-content"><Sun size={20} weight="fill" />{dragging && <b>{Math.round(v)}%</b>}</span>}
    />
  );
}

// All colors of the rainbow on a bar.
export function ColorBar({ e, label }) {
  const { hass } = useHass();
  const current = currentColor(e);
  const saturation = current?.[1] > 20 ? current[1] : 100;
  return (
    <LevelSlider
      className="color-bar" mode="thumb" min={0} max={360} step={2} label={`Kleur ${label}`} live
      value={current ? current[0] : null} requested={e._requested?.color?.[0]} format={(t) => `tint ${Math.round(t)}`}
      onChange={(hue) => setColor(hass, e, [hue, saturation])}
    />
  );
}

const SWATCHES = [["Rood", [4, 92]], ["Oranje", [26, 92]], ["Geel", [48, 85]], ["Groen", [125, 75]], ["Turquoise", [175, 80]], ["Blauw", [222, 85]], ["Paars", [275, 75]], ["Roze", [328, 70]]];

// Fixed colors to tap; starts with warm white if the lamp can do that.
export function Swatches({ e }) {
  const { hass } = useHass();
  const current = currentColor(e);
  const warm = canColorTemp(e) && Math.max(2700, kelvinRange(e)[0]);
  const swatch = (name, color, is, pending, run) => (
    <button key={name} type="button" aria-label={name} title={name} aria-pressed={is} className={pending ? "is-pending" : ""} style={{ "--swatch": color }} onClick={run} />
  );
  return (
    <div className="swatches">
      {warm && swatch("Warm wit", "rgb(255, 205, 140)", kelvin(e) != null && Math.abs(kelvin(e) - warm) < 100, e._requested?.kelvin === warm, () => setColorTemp(hass, e, warm))}
      {SWATCHES.map(([name, hs]) =>
        swatch(name, hsColor(hs), Boolean(current && sameColor(current, hs)), Boolean(e._requested?.color && sameColor(e._requested.color, hs)), () => setColor(hass, e, hs)))}
    </div>
  );
}

// Color wheel: the angle is the hue, the distance to the center is the saturation.
export function ColorWheel({ e }) {
  const { hass } = useHass();
  const box = useRef(null);
  const last = useRef(0);
  const { shown, dragging, setLive, stop } = useLiveValue(currentColor(e));
  const colorAt = (ev) => {
    const r = box.current.getBoundingClientRect();
    const x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2;
    return [(Math.atan2(y, x) * 180 / Math.PI + 450) % 360, Math.min(100, (Math.hypot(x, y) / (r.width / 2)) * 100)];
  };
  const dotStyle = ([h, s]) => {
    const angle = ((h - 90) * Math.PI) / 180;
    return { left: `${50 + Math.cos(angle) * s * 0.5}%`, top: `${50 + Math.sin(angle) * s * 0.5}%`, background: hsColor([h, s]) };
  };
  const requested = !dragging && e._requested?.color;
  return (
    <div
      ref={box} className="color-wheel" role="application" aria-label="Kleurenwiel"
      onPointerDown={(ev) => {
        box.current.setPointerCapture(ev.pointerId);
        last.current = Date.now();
        setLive(colorAt(ev));
      }}
      onPointerMove={(ev) => {
        if (!dragging) return;
        const k = colorAt(ev);
        setLive(k);
        if (Date.now() - last.current < 250) return; // as with dimming: the lamp follows along without being flooded
        last.current = Date.now();
        setColor(hass, e, k);
      }}
      onPointerUp={(ev) => {
        if (!dragging) return;
        setColor(hass, e, colorAt(ev));
        stop();
      }}
      onPointerCancel={stop}
    >
      {shown && <span className={`color-dot ${dragging ? "is-large" : ""}`} style={dotStyle(shown)} />}
      {requested && <span className="color-dot is-pending is-small" style={dotStyle(requested)} />}
    </div>
  );
}
