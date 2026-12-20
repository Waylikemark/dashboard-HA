import { useRef } from "react";
import { useLiveValue } from "../../../hass/useLiveValue.js";
import { formatNumber } from "../../../hass/selectors.js";

// Round thermostat dial (270°). Drag the dot around to set the target temperature.
// tone: color of the arc ("orange" = heating, "blue" = cooling, "gray" = off).
const ARC_START = 135;
const ARC = 270;

function point(cx, cy, r, degrees) {
  const rad = (degrees * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}
function arc(cx, cy, r, from, to) {
  const [x1, y1] = point(cx, cy, r, from);
  const [x2, y2] = point(cx, cy, r, to);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}

export default function ThermostatDial({
  value,
  requested,
  current,
  min = 7,
  max = 30,
  step = 0.5,
  onChange,
  tone = "orange",
  size = 260,
  label,
  sublabel,
  disabled,
}) {
  const ref = useRef(null);
  const { shown, dragging, setLive, stop } = useLiveValue(requested ?? value);
  const c = 100;
  const r = 84;
  const f = (Math.min(max, Math.max(min, shown)) - min) / (max - min);
  const fCurrent = current != null ? (Math.min(max, Math.max(min, current)) - min) / (max - min) : null;
  const [kx, ky] = point(c, c, r, ARC_START + ARC * f);

  const valueAt = (ev) => {
    const b = ref.current.getBoundingClientRect();
    let a = (Math.atan2(ev.clientY - (b.top + b.height / 2), ev.clientX - (b.left + b.width / 2)) * 180) / Math.PI;
    if (a < 90) a += 360; // the arc runs from 135 to 405 degrees
    const fr = Math.min(1, Math.max(0, (a - ARC_START) / ARC));
    return Math.round((min + fr * (max - min)) / step) * step;
  };

  return (
    <div className={`dial ${dragging ? "is-dragging" : ""}`} style={{ width: size, height: size, "--tone": `var(--${tone})` }}>
      <svg
        ref={ref}
        viewBox="0 0 200 200"
        role="slider"
        aria-label={label ?? "Gewenste temperatuur"}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={shown}
        tabIndex={0}
        onPointerDown={(ev) => {
          if (disabled) return;
          ev.currentTarget.setPointerCapture(ev.pointerId);
          setLive(valueAt(ev));
        }}
        onPointerMove={(ev) => dragging && setLive(valueAt(ev))}
        onPointerCancel={stop}
        onPointerUp={(ev) => {
          if (!dragging) return;
          const v = valueAt(ev);
          stop();
          if (v !== (requested ?? value)) onChange?.(v);
        }}
        onKeyDown={(ev) => {
          const d = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step }[ev.key];
          if (!d) return;
          ev.preventDefault();
          const v = Math.min(max, Math.max(min, shown + d));
          onChange?.(v);
        }}
      >
        <path d={arc(c, c, r, ARC_START, ARC_START + ARC)} className="dial-track" />
        {/* tick marks */}
        {Array.from({ length: 55 }, (_, i) => {
          const g = ARC_START + (ARC * i) / 54;
          const [x1, y1] = point(c, c, 66, g);
          const [x2, y2] = point(c, c, i % 9 === 0 ? 58 : 62, g);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="dial-tick" />;
        })}
        <path d={arc(c, c, r, ARC_START, ARC_START + Math.max(0.5, ARC * f))} className="dial-value" />
        {fCurrent != null && (
          <circle cx={point(c, c, r, ARC_START + ARC * fCurrent)[0]} cy={point(c, c, r, ARC_START + ARC * fCurrent)[1]} r="3" className="dial-current" />
        )}
        <circle cx={kx} cy={ky} r="11" className="dial-knob" />
      </svg>
      <div className="dial-center">
        {sublabel && <span className="dial-sub">{sublabel}</span>}
        <span className={`dial-value-text ${requested != null ? "is-pending" : ""}`}>
          {formatNumber(shown)}
          <span className="dial-deg">°</span>
        </span>
        {current != null && <span className="dial-sub">Nu {formatNumber(current)}°</span>}
      </div>
    </div>
  );
}
