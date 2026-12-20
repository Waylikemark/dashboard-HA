import { useRef } from "react";
import { useHass } from "../../hass/HassContext.jsx";
import { useLiveSend } from "../../hass/useLiveSend.js";
import { useLiveValue } from "../../hass/useLiveValue.js";
import { brightnessPct } from "../../hass/selectors.js";
import { setBrightness } from "../../hass/actions.js";

const THRESHOLD = 8; // px sideways before a tap becomes a drag

// The tile itself as a dimmer: dragging sideways dims, tapping and holding keep working. Up and down just scrolls.
// The fill is the real brightness, except under your finger; a thin line shows what was requested.
// children(pct): the content. pct is only set while dragging.
export default function DimSurface({ e, label, children }) {
  const { hass } = useHass();
  const real = brightnessPct(e);
  const requested = e._requested?.brightness;
  const { shown, dragging, setLive, stop } = useLiveValue(real);
  const live = useLiveSend((p) => setBrightness(hass, e, p));
  const s = useRef(null);
  const dragged = useRef(false);
  const valueAt = (ev) => Math.round(Math.min(100, Math.max(0, s.current.from + ((ev.clientX - s.current.x) / s.current.width) * 100)));
  const finish = () => {
    live.stop();
    s.current = null;
    stop();
  };
  return (
    <div
      className={`dim-surface ${dragging ? "is-dragging" : ""}`} style={{ "--level": shown / 100 }}
      onPointerDown={(ev) => {
        dragged.current = false;
        if (!ev.button) s.current = { x: ev.clientX, y: ev.clientY, from: requested ?? real, width: ev.currentTarget.clientWidth };
      }}
      onPointerMove={(ev) => {
        if (!s.current) return;
        const dx = Math.abs(ev.clientX - s.current.x);
        if (!dragged.current) {
          if (dx < THRESHOLD || dx < Math.abs(ev.clientY - s.current.y)) return;
          dragged.current = true;
          s.current.x = ev.clientX; // count from here, so it does not jump
          ev.currentTarget.setPointerCapture(ev.pointerId);
        }
        const p = valueAt(ev);
        setLive(p);
        if (p > 0) live.send(p); // only really off when you let go
      }}
      onPointerUp={(ev) => {
        if (!s.current) return;
        const p = dragged.current ? valueAt(ev) : null;
        finish();
        if (p != null && p !== (requested ?? real)) setBrightness(hass, e, p);
      }}
      onPointerCancel={finish}
      onPointerLeave={() => !dragged.current && (s.current = null)}
      onClickCapture={(ev) => {
        if (!dragged.current) return;
        ev.stopPropagation();
        dragged.current = false;
      }}
    >
      <span className="lamp-fill" aria-hidden />
      {requested != null && !dragging && <span className="dim-surface-target is-pending" aria-hidden style={{ left: `${requested}%` }} />}
      {children(dragging ? shown : null)}
      {/* For keyboard and screen reader */}
      <input type="range" className="dim-surface-input" min={0} max={100} step={5} value={requested ?? real} aria-label={`Helderheid ${label}`} onChange={(ev) => setBrightness(hass, e, Number(ev.target.value))} />
    </div>
  );
}
