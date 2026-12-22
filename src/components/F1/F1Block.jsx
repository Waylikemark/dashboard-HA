import { useState } from "react";
import { CaretDown } from "@phosphor-icons/react";
import { dateText, timeText, useNow } from "../../hass/useNow.js";
import { problemText, useF1 } from "../../f1/connection.js";
import { PHASES, SESSION_NAMES, useSession } from "../../f1/session.js";
import Delay from "./Delay.jsx";
import Documents from "./Documents.jsx";
import Investigations from "./Investigations.jsx";
import RaceControl from "./RaceControl.jsx";
import { Problem, Stale } from "./parts.jsx";
import { TOP, blockName } from "../../f1/blocks.js";
import { countdown, countryOf, sessionsOf } from "../../f1/race.js";
import { rowsOf } from "../../f1/standings.js";

// A block with data of F1 Sensor, full width between the tiles. If something is wrong, only this block says so.
export default function F1Block({ block }) {
  if (block.f1 === "next_race") return <NextRace block={block} />;
  if (block.f1 === "standings") return <Standings block={block} />;
  if (block.f1 === "race_control") return <RaceControl block={block} />;
  if (block.f1 === "investigations") return <Investigations block={block} />;
  if (block.f1 === "delay") return <Delay block={block} />;
  if (block.f1 === "documents") return <Documents block={block} />;
  return null; // from a newer version of the dashboard
}

function NextRace({ block }) {
  const now = useNow();
  const f1 = useF1("next_race");
  const session = useSession();
  const problem = problemText(f1, "Geen race bekend");
  if (problem) return <Problem block={block} text={problem} />;
  const race = f1.data;
  const all = sessionsOf(race, now);
  const shown = sessionsOf(race, now, { practice: !block.noPractice });
  // While something is planned to be going on, that is what matters; otherwise count to the first one to come.
  const current = shown.find((s) => s.phase === "now") ?? shown.find((s) => s.phase === "next");
  const { flag, name } = countryOf(race);
  return (
    <div className="f1">
      <div className="f1-head">
        <span className="f1-title">
          <strong>{race.race_name}</strong>
          <span>{[race.circuit_name, name && `${flag} ${name}`.trim()].filter(Boolean).join(" · ")}</span>
        </span>
        {["live", "suspended", "break"].includes(session.phase) ? (
          <span className="f1-count"><strong>{PHASES[session.phase]}</strong><span>{SESSION_NAMES[session.name] ?? "Sessie"}</span></span>
        ) : current && (
          <span className="f1-count">
            <strong>{current.phase === "now" ? "Nu gepland" : countdown(current, now)}</strong>
            <span>{current.phase === "now" ? current.label : `tot ${current.key === "race" ? "de race" : current.label.toLowerCase()}`}</span>
          </span>
        )}
      </div>
      <ul className="f1-list">
        {shown.map((s) => (
          <li key={s.key} className={`f1-session is-${s.phase}`}>
            <span className="f1-name">{s.label}</span>
            <span>{dateText(s.date, { weekday: "short", day: "numeric", month: "short" })}</span>
            <span className="f1-time">{s.start ? timeText(s.start) : "Tijd onbekend"}</span>
          </li>
        ))}
      </ul>
      {(all.length === 1 || all.some((s) => s.estimated)) && (
        <p className="f1-note">
          {[all.some((s) => s.estimated) && "De racetijd is voorlopig.", all.length === 1 && "De andere sessies zijn nog niet bekend."].filter(Boolean).join(" ")}
        </p>
      )}
      <Stale {...f1} />
    </div>
  );
}

function Standings({ block }) {
  const [open, setOpen] = useState(false);
  const kind = block.teams ? "teams" : "drivers";
  const f1 = useF1(block.teams ? "constructor_standings" : "driver_standings");
  const rows = rowsOf(kind, f1.data);
  const problem = problemText(f1, "Nog geen stand bekend") ?? (rows.length ? null : "Nog geen stand bekend");
  if (problem) return <Problem block={block} text={problem} />;
  const top = block.top ?? TOP;
  const { season, round } = f1.data;
  return (
    <div className="f1">
      <div className="f1-head">
        <span className="f1-title">
          <strong>{blockName(block)}</strong>
          {season && <span>{round ? `${season}, na race ${round}` : season}</span>}
        </span>
      </div>
      <ol className="f1-list">
        {(open ? rows : rows.slice(0, top)).map((r) => (
          <li key={r.id} className="f1-row">
            <span className="f1-position">{r.position}</span>
            <span className="f1-team" style={{ background: r.color }} aria-hidden />
            <span className="f1-name">{r.name}{r.team && <small>{r.team}</small>}</span>
            <span className="f1-points">{r.points}<small> pt</small></span>
          </li>
        ))}
      </ol>
      {rows.length > top && (
        <button type="button" className={`f1-more ${open ? "is-open" : ""}`} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Minder" : `Alle ${rows.length}`} <CaretDown size={13} weight="bold" />
        </button>
      )}
      <Stale {...f1} />
    </div>
  );
}
