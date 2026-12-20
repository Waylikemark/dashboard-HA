import { useState } from "react";
import { CaretDown, Power } from "@phosphor-icons/react";
import { TileText, sizeClasses } from "../Tile/Tile.jsx";
import { Buttons, coverButtons } from "../Tile/Control.jsx";
import { FULL_WIDTH } from "../Tile/size.js";
import { Tiles } from "../Group/Group.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { domainOf, isOn, isUnavailable, lampStyle, coverCan, kindOf } from "../../hass/selectors.js";
import { moveCover, toggle } from "../../hass/actions.js";
import { entityIcon } from "../../icons/index.js";

// Summary of what the members really do right now. Unavailable members do not count, but are mentioned.
export function bundleNow(hass, members) {
  const all = members.map((l) => hass.states[l.entity]);
  const reachable = all.filter((e) => e && !isUnavailable(e));
  const kinds = new Set(members.map((l) => kindOf(l.entity)));
  const kind = kinds.size === 1 ? [...kinds][0] : "mixed";
  const unavailable = all.length - reachable.length;
  const active = reachable.filter((e) => (kind === "cover" ? ["open", "opening", "closing"].includes(e.state) : isOn(e)));
  let text;
  if (!members.length) text = "Nog leeg";
  else if (!reachable.length) text = "Niet bereikbaar";
  else if (kind === "cover" || kind === "toggle") {
    const [onWord, offWord] = kind === "cover" ? ["open", "dicht"] : ["aan", "uit"];
    text = !active.length ? `Alles ${offWord}` : active.length === reachable.length ? `Alles ${onWord}` : `${active.length} van ${reachable.length} ${onWord}`;
  } else text = `${members.length} apparaten`;
  if (unavailable && reachable.length) text += ` · ${unavailable} niet bereikbaar`;
  return { kind, reachable, active, text };
}

// Several devices in one card: control them together, or expand to control them one by one.
export default function Bundle({ tile, size }) {
  const { hass } = useHass();
  const [open, setOpen] = useState(false);
  const { kind, reachable, active, text } = bundleNow(hass, tile.members);
  const first = tile.members[0];
  const Icon = entityIcon(first?.entity ?? "", hass.states[first?.entity], tile.icon, tile.name);
  const label = tile.name || "Groep";
  const pending = reachable.some((e) => e._requested);
  const lamps = reachable.length > 0 && reachable.every((e) => domainOf(e.entity_id) === "light");
  const can = (command) => reachable.some((e) => coverCan(e)[command]);
  const fits = open || size.rows > 1 || size.columns === FULL_WIDTH; // otherwise only the summary
  const lit = lamps && active.length > 0;
  return (
    <div
      className={`tile bundle ${open ? "is-open" : ""} ${lit ? "lamp is-lit" : active.length ? "is-active" : ""} ${open ? "" : sizeClasses(size)}`}
      style={{ "--color": `var(--${kind === "cover" ? "blue" : "green"})`, ...(lit && lampStyle(active[0])) }}
    >
      <div className="bundle-head">
        <button type="button" className="tile-in tile-head" aria-expanded={open} onClick={() => setOpen(!open)}>
          <TileText icon={Icon} name={label} status={text} filled={active.length > 0} />
          <CaretDown size={15} weight="bold" className="bundle-caret" />
        </button>
        {fits && kind === "cover" && (
          <Buttons
            label={label} unavailable={!reachable.length} pending={pending}
            buttons={coverButtons({ open: can("open"), stop: can("stop"), close: can("close") }, (command) => reachable.forEach((e) => moveCover(hass, e, command)))}
          />
        )}
        {fits && kind === "toggle" && (
          <span className={`tile-buttons ${pending ? "is-pending" : ""}`}>
            <button
              type="button" role="switch" aria-checked={active.length > 0} aria-label={`${label}: alles`} disabled={!reachable.length}
              onClick={() => (active.length ? active : reachable).forEach((e) => toggle(hass, e))}
            >
              <Power size={20} weight="bold" />
            </button>
          </span>
        )}
      </div>
      {open && <Tiles tiles={tile.members} />}
    </div>
  );
}
