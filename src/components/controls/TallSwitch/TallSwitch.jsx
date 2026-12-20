import { useRef, useState } from "react";
import { Power } from "@phosphor-icons/react";

// Large upright switch, as in the Home app for a lamp that cannot dim: up is on, down is off.
// Tap or slide. The block is where the device really is; until Home Assistant reports the new state
// it pulses softly. It only runs ahead under your finger.
export default function TallSwitch({ on, pending, label, icon: Icon = Power, onChange }) {
  const s = useRef(null);
  const dragged = useRef(false);
  const [position, setPosition] = useState(null); // 0 = top (on) … 1 = bottom (off), only while dragging
  const positionAt = (ev) => Math.min(1, Math.max(0, (on ? 0 : 1) + (ev.clientY - s.current.y) / s.current.travel));
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label}
      className={`tall-switch ${on ? "is-on" : ""} ${position != null ? "is-dragging" : ""}`} style={{ "--position": position ?? (on ? 0 : 1) }}
      onPointerDown={(ev) => {
        ev.currentTarget.setPointerCapture(ev.pointerId);
        s.current = { y: ev.clientY, travel: ev.currentTarget.clientHeight / 2 };
        dragged.current = false;
      }}
      onPointerMove={(ev) => {
        if (!s.current) return;
        if (Math.abs(ev.clientY - s.current.y) > 6) dragged.current = true;
        if (dragged.current) setPosition(positionAt(ev));
      }}
      onPointerUp={(ev) => {
        if (dragged.current && positionAt(ev) < 0.5 !== on) onChange(!on);
        s.current = null;
        setPosition(null);
      }}
      onPointerCancel={() => {
        s.current = null;
        setPosition(null);
      }}
      onClick={() => {
        if (!dragged.current) onChange(!on);
        dragged.current = false;
      }}
    >
      <span className="tall-switch-track"><span className={`tall-switch-block ${pending ? "is-pending" : ""}`}><Icon size={38} weight="fill" /></span></span>
    </button>
  );
}
