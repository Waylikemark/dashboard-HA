import { useLayoutEffect, useRef, useState } from "react";

// Touch or hover a graph and drag: a line follows you with a bubble that tells what it was at that moment.
// The bubble goes away when you let go (or the mouse leaves). Vertical swiping on a phone keeps scrolling the sheet.
// describe(t) -> null, or { rows: [{ color, label, value }], dots: [{ y (0 = top, 1 = bottom of the graph), color }] }.
export default function Scrub({ start, end, time, describe, children }) {
  const box = useRef(null);
  const tip = useRef(null);
  const [x, setX] = useState(null);
  const [below, setBelow] = useState(false);
  const follow = (ev) => {
    const r = box.current.getBoundingClientRect();
    if (r.width > 0) setX(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)));
  };
  const hide = () => setX(null);
  const t = x == null ? null : start + x * (end - start);
  const info = t == null ? null : describe(t);
  const move = (next) => setX(Math.min(1, Math.max(0, next)));
  const onKeyDown = (ev) => {
    const current = x ?? 0;
    const step = ev.shiftKey ? 0.1 : 0.01;
    if (ev.key === "ArrowRight" || ev.key === "ArrowUp") move(current + step);
    else if (ev.key === "ArrowLeft" || ev.key === "ArrowDown") move(current - step);
    else if (ev.key === "PageUp") move(current + 0.1);
    else if (ev.key === "PageDown") move(current - 0.1);
    else if (ev.key === "Home") move(0);
    else if (ev.key === "End") move(1);
    else return;
    ev.preventDefault();
  };
  useLayoutEffect(() => {
    if (x == null || !tip.current || !box.current) return;
    const scroll = box.current.closest(".detail-scroll");
    if (!scroll) return;
    const boxTop = box.current.getBoundingClientRect().top;
    const tipHeight = tip.current.getBoundingClientRect().height;
    const scrollTop = scroll.getBoundingClientRect().top;
    const shouldBeBelow = boxTop - tipHeight - 10 < scrollTop;
    setBelow((current) => current === shouldBeBelow ? current : shouldBeBelow);
  }, [x]);
  const valueText = info
    ? `${time(t)}; ${info.rows.map((row) => [row.label, row.value].filter(Boolean).join(": ")).join("; ")}`
    : "Geen tijd geselecteerd";
  return (
    <div
      className="scrub"
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label="Tijdstip in de geschiedenis"
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={1000}
      aria-valuenow={Math.round((x ?? 0) * 1000)}
      aria-valuetext={valueText}
      onKeyDown={onKeyDown}
      onFocus={() => setX((value) => value ?? 0)}
      onPointerDown={follow}
      onPointerMove={follow}
      onPointerUp={hide}
      onPointerCancel={hide}
      onPointerLeave={hide}
    >
      {children}
      {info && (
        <div className="scrub-overlay" aria-hidden style={{ "--x": x, left: `${x * 100}%` }}>
          <span className="scrub-line" />
          {info.dots?.map((d, i) => <span key={i} className="scrub-dot" style={{ top: `${d.y * 100}%`, background: d.color }} />)}
          <div ref={tip} className={`scrub-tip${below ? " is-below" : ""}`}>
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
