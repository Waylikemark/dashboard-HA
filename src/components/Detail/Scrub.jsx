import { useRef, useState } from "react";

// Touch or hover a graph and drag: a line follows you with a bubble that tells what it was at that moment.
// The bubble goes away when you let go (or the mouse leaves). Vertical swiping on a phone keeps scrolling the sheet.
// describe(t) -> null, or { rows: [{ color, label, value }], dots: [{ y (0 = top, 1 = bottom of the graph), color }] }.
export default function Scrub({ start, end, time, describe, children }) {
  const box = useRef(null);
  const [x, setX] = useState(null);
  const follow = (ev) => {
    const r = box.current.getBoundingClientRect();
    if (r.width > 0) setX(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)));
  };
  const hide = () => setX(null);
  const t = x == null ? null : start + x * (end - start);
  const info = t == null ? null : describe(t);
  return (
    <div className="scrub" ref={box} onPointerDown={follow} onPointerMove={follow} onPointerUp={hide} onPointerCancel={hide} onPointerLeave={hide}>
      {children}
      {info && (
        <div className="scrub-overlay" aria-hidden style={{ "--x": x, left: `${x * 100}%` }}>
          <span className="scrub-line" />
          {info.dots?.map((d, i) => <span key={i} className="scrub-dot" style={{ top: `${d.y * 100}%`, background: d.color }} />)}
          <div className="scrub-tip">
            <time>{time(t)}</time>
            {info.rows.map((r, i) => (
              <div key={i} className="scrub-row">
                {r.color && <i style={{ background: r.color }} className={r.hatched ? "is-unavailable" : ""} />}
                <span>{r.label}</span>
                {r.value && <b>{r.value}</b>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
