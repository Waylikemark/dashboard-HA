import { useState } from "react";
import { timeText } from "../../hass/useNow.js";
import { problemText, useF1 } from "../../f1/connection.js";
import { TOP, blockName } from "../../f1/blocks.js";
import { TRACK, messageColor, shownMessages } from "../../f1/raceControl.js";
import { PHASES, SESSION_NAMES, useSession } from "../../f1/session.js";
import { Head, Problem } from "./parts.jsx";

const MORE = 20; // every tap on "Meer" shows this many extra

// Messages of race control, newest first, with the state of the track.
export default function RaceControl({ block }) {
  const log = useF1("race_control_log");
  const track = useF1("track_status");
  const session = useSession();
  const problem = problemText(log, "Nog geen berichten");
  if (problem) return <Problem block={block} text={problem} />;
  return <RaceControlView block={block} items={log.data} track={track.state} session={session} />;
}

export function RaceControlView({ block, items, track, session }) {
  const top = block.top ?? TOP;
  const [count, setCount] = useState(top);
  const shown = shownMessages(items, block);
  const [trackText, trackColor] = TRACK[track] ?? [];
  const sub = session.phase && [SESSION_NAMES[session.name], PHASES[session.phase]].filter(Boolean).join(" · ");
  return (
    <div className="f1">
      <Head title={blockName(block)} sub={sub}>
        {trackText && <span className="f1-pill" style={{ "--color": `var(--${trackColor})` }}>{trackText}</span>}
      </Head>
      <ul className="f1-list" aria-live="polite">
        {shown.slice(0, Math.max(top, count)).map((x) => {
          const time = new Date(x.utc);
          return (
            <li key={x.event_id} className="f1-message">
              <span className="f1-team" style={{ background: messageColor(x) }} aria-hidden />
              <span className="f1-name" lang="en">{x.message}</span>
              <span className="f1-time">{isNaN(time) ? "" : timeText(time)}</span>
            </li>
          );
        })}
      </ul>
      {!shown.length && <p className="f1-note">Alleen blauwe vlaggen of track limits tot nu toe.</p>}
      {shown.length > top && (
        <div className="f1-buttons">
          {count > top && <button type="button" className="f1-more" onClick={() => setCount(top)}>Minder</button>}
          {shown.length > count && <button type="button" className="f1-more" onClick={() => setCount(Math.max(count, top) + MORE)}>Meer</button>}
        </div>
      )}
    </div>
  );
}
