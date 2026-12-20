import { useEffect, useRef } from "react";
import Glass from "../Glass/Glass.jsx";

// Floating tab bar at the bottom, as in iOS 26. If it does not fit, you can swipe the bar itself sideways.
// glass: liquid glass (default) or a nearly opaque bar.
// tabs: [{ id, label, icon }], active: id of the active tab.
export default function TabBar({ tabs, active, glass = true, onSelect }) {
  const index = Math.max(0, tabs.findIndex((t) => t.id === active));
  const row = useRef(null);
  useEffect(() => {
    const button = row.current?.querySelector('[aria-current="page"]');
    if (button) row.current.scrollTo({ left: button.offsetLeft - (row.current.clientWidth - button.offsetWidth) / 2, behavior: "smooth" });
  }, [index]);
  return (
    <nav className="tabbar-wrap" aria-label="Tabbladen">
      <Glass strong className={`tabbar ${glass ? "is-liquid" : ""}`} style={{ "--count": tabs.length, "--index": index }}>
        <div className="tabbar-row" ref={row}>
          <span className={`tabbar-indicator ${index % 2 ? "is-odd" : ""} ${index === 0 ? "is-first" : ""} ${index === tabs.length - 1 ? "is-last" : ""}`} aria-hidden />
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={id === active ? "page" : undefined}
              className={`tabbar-item ${id === active ? "is-active" : ""}`}
              onClick={() => onSelect(id)}
            >
              <Icon size={24} weight={id === active ? "fill" : "regular"} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </Glass>
    </nav>
  );
}
