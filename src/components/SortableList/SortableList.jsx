import { useRef, useState } from "react";
import { DotsSixVertical } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";

// iOS-style list that you reorder by dragging the handle on the right.
// With the keyboard: focus the handle and press arrow up/down.
// items: [{ id, label, selectable?: false, ... }], renderRow(item) → content of the row, onReorder(ids) → new order.
export default function SortableList({ items, renderRow, onReorder, onSelect }) {
  const list = useRef(null);
  const [drag, setDrag] = useState(null); // { index, dy, height }

  const target = drag
    ? Math.max(0, Math.min(items.length - 1, drag.index + Math.round(drag.dy / drag.height)))
    : -1;

  const moveRow = (from, to) => {
    if (from === to) return;
    const ids = items.map((i) => i.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(to, 0, moved);
    onReorder(ids);
  };

  const begin = (ev, index) => {
    ev.preventDefault();
    ev.currentTarget.setPointerCapture(ev.pointerId);
    const row = list.current.children[index];
    setDrag({ index, dy: 0, startY: ev.clientY, height: row.offsetHeight });
  };
  const move = (ev) => drag && setDrag({ ...drag, dy: ev.clientY - drag.startY });
  const end = () => {
    if (!drag) return;
    moveRow(drag.index, target);
    setDrag(null);
  };

  // How far each row has to move to make room for the row you are dragging.
  const shift = (i) => {
    if (!drag) return 0;
    if (i === drag.index) return drag.dy;
    if (drag.index < i && i <= target) return -drag.height;
    if (target <= i && i < drag.index) return drag.height;
    return 0;
  };

  return (
    <Glass className={`list-group sortable ${drag ? "is-sorting" : ""}`}>
      <div ref={list} role="list">
        {items.map((item, i) => (
          <div
            key={item.id}
            role="listitem"
            className={`list-row sortable-row ${drag?.index === i ? "is-dragging" : ""}`}
            style={{ transform: `translateY(${shift(i)}px)` }}
          >
            {onSelect && item.selectable !== false ? (
              <button type="button" className="sortable-main" onClick={() => onSelect(item)}>
                {renderRow(item)}
              </button>
            ) : (
              <div className="sortable-main">{renderRow(item)}</div>
            )}
            <button
              type="button"
              className="sortable-handle"
              aria-label={`${item.label} verplaatsen`}
              onPointerDown={(ev) => begin(ev, i)}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={() => setDrag(null)}
              onKeyDown={(ev) => {
                if (ev.key === "ArrowUp" && i > 0) moveRow(i, i - 1);
                else if (ev.key === "ArrowDown" && i < items.length - 1) moveRow(i, i + 1);
                else return;
                ev.preventDefault();
              }}
            >
              <DotsSixVertical size={22} weight="bold" />
            </button>
          </div>
        ))}
      </div>
    </Glass>
  );
}
