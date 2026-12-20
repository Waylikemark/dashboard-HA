import Tile from "../Tile/Tile.jsx";
import { sizeOf } from "../Tile/size.js";
import { useHass } from "../../hass/HassContext.jsx";
import { shouldShow } from "../../settings/layout.js";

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

// Heading with tiles. If conditions leave nothing to show, the whole group disappears.
export default function Group({ group }) {
  const { hass } = useHass();
  const tiles = group.tiles.filter((t) => shouldShow(hass, t));
  if (!tiles.length) return null;
  return (
    <section className="group">
      {group.name && <h2>{group.name}</h2>}
      <Tiles tiles={tiles} />
    </section>
  );
}
