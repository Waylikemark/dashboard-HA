import { useState } from "react";
import { useHass } from "../../hass/HassContext.jsx";
import { isUnavailable } from "../../hass/selectors.js";
import { problemText, useF1 } from "../../f1/connection.js";
import { blockName } from "../../f1/blocks.js";
import { MAX_DELAY, canMeasure, delayEntities, matchNow, outcomeText, setDelay, startMeasuring, stopMeasuring } from "../../f1/delay.js";
import { useSession } from "../../f1/session.js";
import { Head, Problem } from "./parts.jsx";

// How much later the live data should come, so it matches the tv. Set it by hand, or measure it: tap when you see the moment on tv.
// It applies to the whole of F1 Sensor, so to every screen.
export default function Delay({ block }) {
  const { hass } = useHass();
  const map = useF1("entities");
  const session = useSession();
  const [asked, setAsked] = useState(false); // measured from this screen: then also say how it ended
  const [failed, setFailed] = useState(false);
  const problem = problemText(map, "Niet beschikbaar");
  if (problem) return <Problem block={block} text={problem} />;
  const found = delayEntities(hass, map.data);
  const { delay, calibration } = found;
  if (!delay) return <Problem block={block} text="De entiteit voor de vertraging is niet gevonden" />;
  if (isUnavailable(delay) || isNaN(Number(delay.state))) return <Problem block={block} text="Niet bereikbaar" />;

  const pending = delay._requested?.value;
  const seconds = pending ?? Number(delay.state);
  const mode = calibration?.attributes.mode;
  const measuring = mode === "waiting" || mode === "running";
  const can = calibration && found.reference && found.match ? canMeasure(session) : null;
  const run = async (action) => {
    setFailed(false);
    setFailed(!(await action()));
  };
  const step = (d) => (
    <button key={d} type="button" aria-label={`${Math.abs(d)} ${Math.abs(d) === 1 ? "seconde" : "seconden"} ${d < 0 ? "minder" : "meer"}`} disabled={d < 0 ? seconds <= 0 : seconds >= MAX_DELAY} onClick={() => setDelay(hass, delay, seconds + d)}>
      {d < 0 ? "−" : "+"}{Math.abs(d)}
    </button>
  );
  const outcome = asked && !measuring && calibration ? outcomeText(calibration.attributes) : null;
  return (
    <div className="f1">
      <Head title={blockName(block)} sub="Geldt voor alle schermen" />
      {measuring ? (
        <Measuring lap={calibration.attributes.reference?.includes("lap") || calibration.attributes.recorded_lap != null} {...{ mode }} recorded={calibration.attributes.recorded_lap} elapsed={calibration.attributes.elapsed}
          onMatch={() => run(() => matchNow(hass, found))} onCancel={() => run(() => stopMeasuring(hass, found))} />
      ) : (
        <>
          <div className="f1-delay">
            {step(-5)}{step(-1)}
            <strong className={pending != null ? "is-pending" : ""}>{seconds} s</strong>
            {step(1)}{step(5)}
          </div>
          {can && (
            <button type="button" className="f1-more" onClick={() => { setAsked(true); run(() => startMeasuring(hass, found, can)); }}>
              {can === "session" ? "Meten bij de start" : "Meten op de volgende ronde"}
            </button>
          )}
          {outcome && <p className="f1-note" aria-live="polite">{outcome}</p>}
        </>
      )}
      {failed && <p className="f1-note" role="alert">Home Assistant heeft de opdracht geweigerd.</p>}
    </div>
  );
}

function Measuring({ mode, lap, recorded, elapsed, onMatch, onCancel }) {
  const running = mode === "running";
  return (
    <div className="f1-measure">
      <p aria-live="polite">
        {running
          ? lap ? <>Tik zodra ronde {recorded} op tv klaar is, dus als de teller op {Number(recorded) + 1} springt.</> : "Tik zodra je de start op tv ziet: de lichten gaan uit, of de pitstraat gaat open."
          : lap ? "Wacht tot de volgende ronde klaar is…" : "Wacht op de start van de sessie…"}
      </p>
      {running && <button type="button" className="f1-match" onClick={onMatch}>Nu op tv<span>{Math.round(elapsed ?? 0)} s</span></button>}
      <button type="button" className="f1-more" onClick={onCancel}>Stoppen met meten</button>
    </div>
  );
}
