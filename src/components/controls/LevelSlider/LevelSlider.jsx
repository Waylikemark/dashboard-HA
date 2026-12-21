import { useRef } from "react";
import { useLiveSend } from "../../../hass/useLiveSend.js";
import { useLiveValue } from "../../../hass/useLiveValue.js";

// Slider as in the iOS Control Center.
// - Dragging moves the value relative to where it was (like Apple), tapping sets it directly.
// - The new value only goes to Home Assistant when you let go (onChange).
// mode: "fill" (filled surface, for brightness) or "thumb" (a dot, for color temperature for example).
// value null: the device reports no value; then there is no dot until you choose one.
// content(value, dragging): content (icon, name, %) that changes color where the fill starts.
// inverted (vertical only): the fill hangs from the top and the value grows downwards, like a cloth you pull down.
// live: also send values while dragging (at most every 250 ms), so a lamp dims along with your finger.
// The fill is always the real state (except under your finger). requested: where it has to go,
// as long as that is not confirmed; a thin line.

export default function LevelSlider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  orientation = "horizontal",
  mode = "fill",
  label,
  format = (v) => `${Math.round(v)}%`,
  className = "",
  style,
  disabled = false,
  content,
  live = false,
  inverted = false,
  requested,
  children,
}) {
  const ref = useRef(null);
  const start = useRef(null);
  const liveSend = useLiveSend(onChange);
  const { shown: liveValue, dragging, setLive, stop } = useLiveValue(value);
  const unknown = liveValue == null;
  const shown = liveValue ?? min;
  const vertical = orientation === "vertical";
  const pct = (Math.min(max, Math.max(min, shown)) - min) / (max - min);

  const snap = (v) => Math.min(max, Math.max(min, Math.round(v / step) * step));
  const fractionAt = (ev) => {
    const r = ref.current.getBoundingClientRect();
    const f = vertical ? (inverted ? ev.clientY - r.top : r.bottom - ev.clientY) / r.height : (ev.clientX - r.left) / r.width;
    return Math.min(1, Math.max(0, f));
  };

  const onPointerDown = (ev) => {
    if (disabled) return;
    ref.current.setPointerCapture(ev.pointerId);
    const from = unknown ? snap(min + fractionAt(ev) * (max - min)) : shown;
    start.current = { x: ev.clientX, y: ev.clientY, value: from, moved: false };
    setLive(from);
  };
  const onPointerMove = (ev) => {
    const s = start.current;
    if (!s) return;
    const r = ref.current.getBoundingClientRect();
    const delta = vertical ? (inverted ? ev.clientY - s.y : s.y - ev.clientY) / r.height : (ev.clientX - s.x) / r.width;
    if (Math.abs(delta) > 0.01) s.moved = true;
    const v = snap(s.value + delta * (max - min));
    setLive(v);
    if (live && s.moved) liveSend.send(v);
  };
  const onPointerUp = (ev) => {
    const s = start.current;
    if (!s) return;
    start.current = null;
    liveSend.stop();
    const next = s.moved ? shown : snap(min + fractionAt(ev) * (max - min));
    stop();
    // Only send if this was not already requested (or already the case).
    if (next !== (requested ?? value)) onChange?.(next);
  };
  const onPointerCancel = () => {
    start.current = null;
    liveSend.stop();
    stop();
  };
  const onKeyDown = (ev) => {
    const delta = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[ev.key];
    if (!delta || disabled) return;
    ev.preventDefault();
    const next = snap((requested ?? shown) + delta * step * 5);
    onChange?.(next);
  };

  return (
    <div
      ref={ref}
      className={`level level-${orientation} level-mode-${mode} ${inverted ? "is-inverted" : ""} ${dragging ? "is-dragging" : ""} ${unknown ? "is-unknown" : ""} ${className}`}
      style={{ ...style, "--pct": pct }}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-orientation={orientation}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={unknown ? undefined : Math.round(shown)}
      aria-valuetext={unknown ? "Onbekend" : format(shown)}
      aria-disabled={disabled}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onKeyDown={onKeyDown}
    >
      {mode === "fill" ? <div className="level-fill" /> : <div className="level-thumb" />}
      {requested != null && !dragging && (unknown || Math.abs(requested - shown) >= (max - min) / 100) && (
        <div className="level-marker is-pending" aria-hidden style={{ "--marker": (Math.min(max, Math.max(min, requested)) - min) / (max - min) }} />
      )}
      {content && (
        <>
          <div className="level-layer">{content(shown, dragging)}</div>
          <div className="level-layer level-layer-on" aria-hidden>{content(shown, dragging)}</div>
        </>
      )}
      {typeof children === "function" ? children(shown) : children}
    </div>
  );
}
