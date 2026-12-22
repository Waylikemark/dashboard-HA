import Tile from "../Tile/Tile.jsx";
import { sizeOf } from "../Tile/size.js";
import { useHass } from "../../hass/HassContext.jsx";
import { sectionsOf, shouldShow } from "../../settings/layout.js";

// Grid of tiles, each in its own size.
export function Tiles({ tiles }) {
  return (
    <div className="tiles">
      {tiles.map((t) => {
        const { columns, rows } = sizeOf(t);
        return (
          <div key={t.id} className="tiles-cell" style={{ "--b": columns, "--h": rows }}>
            <Tile tile={t} />
          </div>
        );
      })}
    </div>
  );
}

// Heading with tiles, possibly with more titles in between. If conditions leave nothing to show, the whole group disappears.
export default function Group({ group }) {
  const { hass } = useHass();
  const sections = sectionsOf(group.tiles, (t) => shouldShow(hass, t));
  if (!sections.length) return null;
  return (
    <section className="group">
      {group.name && <h2>{group.name}</h2>}
      {sections.map(({ headings, tiles }) => (
        <div key={tiles[0].id} className="group-section">
          {headings.map((h) => (h.sub ? <h3 key={h.id}>{h.heading}</h3> : <h2 key={h.id}>{h.heading}</h2>))}
          <Tiles tiles={tiles} />
        </div>
      ))}
    </section>
  );
}
