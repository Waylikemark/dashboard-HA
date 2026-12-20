import { useEffect, useRef, useState } from "react";
import Glass from "../Glass/Glass.jsx";
import { GRAB_PX, lensOffset, nearestTab, tabCenters } from "./drag.js";

// Floating tab bar at the bottom, as in iOS 26. If it does not fit, you can swipe the bar itself sideways.
// You can also grab the lens (the active tab) and drag it to another tab; the tab changes when you let go.
// glass: liquid glass (default) or a nearly opaque bar.
// tabs: [{ id, label, icon }], active: id of the active tab.
export default function TabBar({ tabs, active, glass = true, onSelect }) {
  const index = Math.max(0, tabs.findIndex((t) => t.id === active));
  const row = useRef(null);
  const lens = useRef(null);
  const grab = useRef(null); // the press on the active tab: { pointer, startX, centers, from, hover, dragging }
  const justDragged = useRef(false); // a drag ends in a click: ignore that one
  const settleTimer = useRef();
  // null = at rest. { hover, settling }: hover is the tab under the lens; settling = you let go and the lens glides to it.
  const [drag, setDrag] = useState(null);

  useEffect(() => {
    const button = row.current?.querySelector('[aria-current="page"]');
    if (button) row.current.scrollTo({ left: button.offsetLeft - (row.current.clientWidth - button.offsetWidth) / 2, behavior: "smooth" });
  }, [index]);
  // The parent has switched tabs (or the number of tabs changed): the lens may use its normal place again.
  useEffect(() => {
    setDrag(null);
    lens.current?.style.removeProperty("--drag-x");
  }, [index, tabs.length]);
  useEffect(() => () => clearTimeout(settleTimer.current), []);

  const place = (x, centers) => lens.current?.style.setProperty("--drag-x", `${lensOffset(x, centers)}px`);
  const stopGrab = () => {
    grab.current = null;
    lens.current?.style.removeProperty("--drag-x");
  };

  const onPointerDown = (ev) => {
    if (ev.button || tabs.length < 2) return;
    const item = ev.target.closest?.(".tabbar-item");
    if (!item || item.getAttribute("aria-current") !== "page") return; // only the lens can be grabbed
    clearTimeout(settleTimer.current);
    const centers = tabCenters(row.current.querySelectorAll(".tabbar-item"));
    grab.current = { pointer: ev.pointerId, startX: ev.clientX, centers, from: centers[index], hover: index, dragging: false };
  };
  const onPointerMove = (ev) => {
    const g = grab.current;
    if (!g || ev.pointerId !== g.pointer) return;
    if (!g.dragging) {
      if (Math.abs(ev.clientX - g.startX) < GRAB_PX) return;
      g.dragging = true;
      try { row.current.setPointerCapture(ev.pointerId); } catch { /* not supported: the drag still works while the pointer stays on the bar */ }
      setDrag({ hover: index });
    }
    const x = g.from + (ev.clientX - g.startX); // the lens moves with your finger, so it does not jump to it
    place(x, g.centers);
    const hover = nearestTab(x, g.centers);
    if (hover !== g.hover) {
      g.hover = hover;
      setDrag({ hover });
    }
  };
  const onPointerUp = (ev) => {
    const g = grab.current;
    if (!g || ev.pointerId !== g.pointer) return;
    if (!g.dragging) return void (grab.current = null); // an ordinary tap: the click does the rest
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 150);
    grab.current = null;
    place(g.centers[g.hover], g.centers); // glide to the tab you stopped at
    setDrag({ hover: g.hover, settling: true });
    if (g.hover === index) {
      settleTimer.current = setTimeout(() => (setDrag(null), lens.current?.style.removeProperty("--drag-x")), 480);
    } else {
      onSelect(tabs[g.hover].id);
      // Safety: if the tab did not change (for example it was refused), go back to the normal place.
      settleTimer.current = setTimeout(() => (setDrag(null), lens.current?.style.removeProperty("--drag-x")), 900);
    }
  };
  const onPointerCancel = () => {
    stopGrab();
    setDrag(null);
  };

  const shown = drag ? drag.hover : index; // the tab that looks selected
  return (
    <nav className="tabbar-wrap" aria-label="Tabbladen">
      <Glass strong className={`tabbar ${glass ? "is-liquid" : ""}`} style={{ "--count": tabs.length, "--index": index }}>
        <div
          className={`tabbar-row ${drag && !drag.settling ? "is-dragging" : ""}`}
          ref={row}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <span
            ref={lens}
            className={`tabbar-indicator ${index % 2 ? "is-odd" : ""} ${index === 0 ? "is-first" : ""} ${index === tabs.length - 1 ? "is-last" : ""} ${drag ? "is-moved" : ""} ${drag && !drag.settling ? "is-grabbed" : ""}`}
            aria-hidden
          />
          {tabs.map(({ id, label, icon: Icon }, i) => (
            <button
              key={id}
              type="button"
              aria-current={id === active ? "page" : undefined}
              className={`tabbar-item ${i === shown ? "is-active" : ""}`}
              onClick={() => justDragged.current || onSelect(id)}
            >
              <Icon size={24} weight={i === shown ? "fill" : "regular"} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </Glass>
    </nav>
  );
}
