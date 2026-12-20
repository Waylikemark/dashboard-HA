// Navigation bar at the top: buttons left and right, and a small title
// that appears once the large title scrolls out of view (as in iOS).
export default function TopBar({ title, compact, leading, trailing }) {
  return (
    <div className={`topbar ${compact ? "is-compact" : ""}`}>
      <div className="topbar-side">{leading}</div>
      <div className="topbar-title" aria-hidden={!compact}>{title}</div>
      <div className="topbar-side topbar-trailing">{trailing}</div>
    </div>
  );
}
