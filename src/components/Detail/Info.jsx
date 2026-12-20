import { useEffect, useMemo, useState } from "react";
import Segmented from "../controls/Segmented/Segmented.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { useNow } from "../../hass/useNow.js";
import { detailRows } from "../../hass/content.js";
import { HVAC_TEXT, domainOf, formatNumber, statusText } from "../../hass/selectors.js";
import { downsample, fetchActivity, fetchHistory, hasActivity, historyKind, numbers, shares, stats, timeline, tone } from "./history.js";

const RANGES = [{ value: 6, label: "6 u" }, { value: 24, label: "24 u" }, { value: 168, label: "7 d" }];
const HOUR = 3600_000;

// What a state is called, as in history. Not statusText of the current attributes: those (brightness, position) belong to now.
export function stateLabel(hass, e, state) {
  if (state === "unavailable") return "Niet bereikbaar";
  if (domainOf(e.entity_id) === "climate") return HVAC_TEXT[state] ?? state;
  return statusText(hass, { ...e, state, attributes: { ...e.attributes, brightness: undefined, current_position: undefined } });
}

const percent = (share) => (share > 0 && share < 0.0005 ? "<0,1%" : `${formatNumber(share * 100, share >= 0.9995 ? 0 : 1)}%`);
const dayTime = (ms, now) => {
  const d = new Date(ms);
  const time = d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === now.toDateString() ? time : `${d.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" })} ${time}`;
};

// Loads something from Home Assistant. Keeps showing the old answer while a new one comes in; on failure `failed` is true.
function useRemote(load, deps) {
  const [state, setState] = useState({ data: null, failed: false, loading: true });
  useEffect(() => {
    let current = true;
    setState((s) => ({ ...s, loading: true }));
    load().then(
      (data) => current && setState({ data, failed: false, loading: false }),
      () => current && setState({ data: null, failed: true, loading: false }),
    );
    return () => { current = false; };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}

function Section({ title, aside, children }) {
  return (
    <section className="detail-section">
      <div className="detail-section-head"><h3>{title}</h3>{aside}</div>
      {children}
    </section>
  );
}

// Bar of colours like the history of HA: every state a colour, below it how much of the time.
function Timeline({ hass, e, segments, start, now }) {
  const domain = domainOf(e.entity_id);
  const legend = shares(segments).slice(0, 5);
  return (
    <>
      <div className="timeline" role="img" aria-label={legend.map((x) => `${stateLabel(hass, e, x.state)} ${percent(x.share)}`).join(", ")}>
        {segments.map((s) => (
          <span key={s.from} className={s.state === "unavailable" ? "is-unavailable" : ""} style={{ flexGrow: s.to - s.from, background: `var(--${tone(s.state, domain)})` }} title={`${stateLabel(hass, e, s.state)} · ${dayTime(s.from, now)}`} />
        ))}
      </div>
      <div className="timeline-axis"><span>{dayTime(start, now)}</span><span>nu</span></div>
      <ul className="legend">
        {legend.map((x) => (
          <li key={x.state}><i style={{ background: `var(--${tone(x.state, domain)})` }} className={x.state === "unavailable" ? "is-unavailable" : ""} />{stateLabel(hass, e, x.state)}<b>{percent(x.share)}</b></li>
        ))}
      </ul>
    </>
  );
}

// Line of a number over time, with lowest, average and highest below it.
function Graph({ e, series, start, end, now }) {
  const s = stats(series);
  if (!s) return <p className="detail-empty">Geen metingen in deze periode.</p>;
  const unit = e.attributes.unit_of_measurement ?? "";
  const pad = (s.max - s.min) * 0.1 || Math.abs(s.max) * 0.05 || 1;
  const lo = s.min - pad, hi = s.max + pad;
  const x = (t) => ((t - start) / (end - start)) * 300;
  const y = (v) => 80 - ((v - lo) / (hi - lo)) * 80;
  const points = series.map((p) => `${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`);
  const text = (n) => `${formatNumber(n, Math.abs(n) >= 100 ? 0 : 1)}${unit ? ` ${unit}` : ""}`;
  return (
    <>
      <svg className="graph" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label={`Laagste ${text(s.min)}, hoogste ${text(s.max)}`}>
        <polygon points={`${x(series[0].t).toFixed(1)},80 ${points.join(" ")} ${x(series.at(-1).t).toFixed(1)},80`} className="graph-fill" />
        <polyline points={points.join(" ")} className="graph-line" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="timeline-axis"><span>{dayTime(start, now)}</span><span>nu</span></div>
      <dl className="stats">
        <div><dt>Laagste</dt><dd>{text(s.min)}</dd></div>
        <div><dt>Gemiddeld</dt><dd>{text(s.avg)}</dd></div>
        <div><dt>Hoogste</dt><dd>{text(s.max)}</dd></div>
      </dl>
    </>
  );
}

function History({ e, kind, now }) {
  const { hass } = useHass();
  const [hours, setHours] = useState(24);
  // The period ends at the moment of loading; it is not shifted every half minute. A graph is loaded once, states again when they change.
  const refresh = kind === "graph" ? 0 : e.last_changed;
  const { start, end } = useMemo(() => ({ start: Date.now() - hours * HOUR, end: Date.now() }), [hours, e.entity_id, refresh]); // eslint-disable-line react-hooks/exhaustive-deps
  const { data, failed, loading } = useRemote(() => fetchHistory(hass, e.entity_id, start, end), [start, end, e.entity_id]);
  return (
    <Section title="Geschiedenis">
      <div className="detail-range"><Segmented label="Periode" value={hours} onChange={setHours} options={RANGES} /></div>
      {failed ? <p className="detail-empty">Geschiedenis is nu niet beschikbaar.</p>
        : !data ? <div className="detail-skeleton" aria-busy={loading} />
        : !data.length ? <p className="detail-empty">Geen geschiedenis in deze periode.</p>
        : kind === "graph" ? <Graph e={e} series={downsample(numbers(data))} start={start} end={end} now={now} />
        : <Timeline hass={hass} e={e} segments={timeline(data, start, end)} start={start} now={now} />}
    </Section>
  );
}

function Activity({ e, now }) {
  const { hass } = useHass();
  const { data, failed } = useRemote(() => fetchActivity(hass, e.entity_id, Date.now() - 24 * HOUR, Date.now()), [e.entity_id, e.last_changed]);
  const domain = domainOf(e.entity_id);
  if (failed) return <Section title="Activiteit"><p className="detail-empty">Activiteit is nu niet beschikbaar.</p></Section>;
  if (!data) return <Section title="Activiteit"><div className="detail-skeleton" /></Section>;
  return (
    <Section title="Activiteit" aside={<span className="detail-aside">laatste 24 uur</span>}>
      {!data.length ? <p className="detail-empty">Niets gebeurd in de laatste 24 uur.</p> : (
        <ul className="activity">
          {data.map((row) => (
            <li key={`${row.t}-${row.state}`}>
              <i style={{ background: row.state ? `var(--${tone(row.state, domain)})` : "var(--blue)" }} className={row.state === "unavailable" ? "is-unavailable" : ""} />
              <span>{row.state ? stateLabel(hass, e, row.state) : "Uitgevoerd"}</span>
              <time>{dayTime(row.t, now)}</time>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Details({ e, now }) {
  const { hass } = useHass();
  const rows = detailRows(hass, e, now);
  return (
    <Section title="Details">
      <dl className="detail-list">
        {rows.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}
        <div><dt>Entiteit</dt><dd className="mono">{e.entity_id}</dd></div>
      </dl>
    </Section>
  );
}

// Below the controls of the sheet; becomes visible when you pull the sheet up.
export default function Info({ e }) {
  const now = useNow();
  const kind = historyKind(e);
  return (
    <div className="detail-info">
      {kind && <History e={e} kind={kind} now={now} />}
      {hasActivity(e) && <Activity e={e} now={now} />}
      <Details e={e} now={now} />
    </div>
  );
}
