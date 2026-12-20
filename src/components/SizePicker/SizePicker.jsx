import { useRef, useState } from "react";
import { Tiles } from "../Group/Group.jsx";
import { COLUMNS, MAX_ROWS, FULL_WIDTH, sizeOf, columnsNear } from "../Tile/size.js";

const ROW = 74; // height of a row plus the gap, see Group.css
const GAP = 10;

// The tile itself in the grid of its group: drag the corner to make it larger or smaller.
// With the keyboard: focus the corner and use the arrow keys.
export default function SizePicker({ tile, onChange }) {
  const box = useRef(null);
  const [drag, setDrag] = useState(null); // { columns, rows } under your finger
  const saved = sizeOf(tile);
  const { columns, rows } = drag ?? saved;
  const shownRows = Math.min(MAX_ROWS, Math.max(3, rows + (drag ? 1 : 0)));
  const sizeAt = (ev) => {
    const r = box.current.getBoundingClientRect();
    return {
      columns: columnsNear((ev.clientX - r.left + GAP / 2) / (r.width + GAP)),
      rows: Math.min(MAX_ROWS, Math.max(1, Math.round((ev.clientY - r.top + GAP / 2) / ROW))),
    };
  };
  const onKey = (ev) => {
    const i = COLUMNS.findIndex((k) => k.value === columns);
    const next = {
      ArrowRight: { columns: COLUMNS[i + 1]?.value ?? FULL_WIDTH }, ArrowLeft: { columns: COLUMNS[i - 1]?.value ?? COLUMNS[0].value },
      ArrowDown: { rows: Math.min(MAX_ROWS, rows + 1) }, ArrowUp: { rows: Math.max(1, rows - 1) },
    }[ev.key];
    if (!next) return;
    ev.preventDefault();
    onChange({ ...saved, ...next });
  };
  return (
    <div className={`size-picker ${drag ? "is-dragging" : ""}`} ref={box} style={{ height: shownRows * ROW - GAP }}>
      <div className="size-picker-grid" aria-hidden>
        {Array.from({ length: shownRows * 4 }, (_, i) => <span key={i} />)}
      </div>
      <div className="size-picker-tile" inert="" aria-hidden><Tiles tiles={[{ ...tile, columns, rows }]} /></div>
      <button
        type="button" className="size-picker-handle" aria-label={`Formaat: ${columns} van 12 breed, ${rows} hoog. Sleep of gebruik de pijltjes.`}
        style={{ left: `calc((100% + ${GAP}px) * ${columns / FULL_WIDTH} - ${GAP}px)`, top: rows * ROW - GAP }}
        onKeyDown={onKey}
        onPointerDown={(ev) => {
          ev.preventDefault();
          ev.currentTarget.setPointerCapture(ev.pointerId);
          setDrag(saved);
        }}
        onPointerMove={(ev) => {
          if (!drag) return;
          const next = sizeAt(ev);
          if (next.columns !== columns || next.rows !== rows) setDrag(next);
        }}
        onPointerUp={() => {
          if (!drag) return;
          if (columns !== saved.columns || rows !== saved.rows) onChange(drag);
          setDrag(null);
        }}
        onPointerCancel={() => setDrag(null)}
      />
    </div>
  );
}
