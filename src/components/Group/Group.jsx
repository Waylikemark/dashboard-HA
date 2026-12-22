import F1Block from "../F1/F1Block.jsx";
import { Problem } from "../F1/parts.jsx";
import Guard, { PROBLEM } from "../Guard/Guard.jsx";
import Tile from "../Tile/Tile.jsx";
import { sizeOf } from "../Tile/size.js";
import { useHass } from "../../hass/HassContext.jsx";
import { showsNow, useSession } from "../../f1/session.js";
import { isF1, sectionsOf, shouldShow } from "../../settings/layout.js";

// Grid of tiles, each in its own size.
export function Tiles({ tiles }) {
  return (
    <div className="tiles">
      {tiles.map((t) => {
        if (isF1(t)) return <div key={t.id} className="tiles-cell" style={{ "--b": 12, "--h": 1 }}><Guard name={t.f1} watch={[t]} fallback={<Problem block={t} text={PROBLEM} />}><F1Block block={t} /></Guard></div>;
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
  return (
    <Guard name="a group" watch={[group]} fallback={<section className="group">{group.name && <h2>{group.name}</h2>}<p className="guard-group">{PROBLEM}</p></section>}>
      <Sections group={group} />
    </Guard>
  );
}

function Sections({ group }) {
  const { hass } = useHass();
  const { active } = useSession(group.tiles.some((t) => isF1(t) && t.when)); // blocks can come and go with a session
  const sections = sectionsOf(group.tiles, (t) => shouldShow(hass, t) && (!isF1(t) || showsNow(t, active)));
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
