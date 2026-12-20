import { useEffect, useMemo, useState } from "react";
import Segmented from "../controls/Segmented/Segmented.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { useNow } from "../../hass/useNow.js";
import { detailRows } from "../../hass/content.js";
import { ACTION_TEXT, HVAC_TEXT, domainOf, formatNumber, statusText } from "../../hass/selectors.js";
import { at, climateSeries, downsample, fetchActivity, fetchClimate, fetchHistory, hasActivity, historyKind, numbers, segmentAt, shares, stats, timeline, tone } from "./history.js";
import Scrub from "./Scrub.jsx";

const RANGES = [{ value: 6, label: "6 u" }, { value: 24, label: "24 u" }, { value: 168, label: "7 d" }];
const HOUR = 3600_000;

// What a state is called, as in history. Not statusText of the current attributes: those (brightness, position) belong to now.
export function stateLabel(hass, e, state) {
  if (state == null) return "Geen gegevens";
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

// Loads something from Home Assistant. Only returns an answer for the current request.
function useRemote(load, deps) {
  const key = JSON.stringify(deps);
  const [state, setState] = useState({ key: null, data: null, failed: false, loading: true });
  useEffect(() => {
    let current = true;
    setState({ key, data: null, failed: false, loading: true });
    load().then(
      (data) => current && setState({ key, data, failed: false, loading: false }),
      () => current && setState({ key, data: null, failed: true, loading: false }),
    );
    return () => { current = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state : { key, data: null, failed: false, loading: true };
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
function Timeline({ hass, e, segments, start, end, now }) {
  const domain = domainOf(e.entity_id);
  const legend = shares(segments);
  const range = end - start;
  return (
    <>
      <Scrub
        start={start} end={end} time={(t) => dayTime(t, now)}
        describe={(t) => {
          const s = segmentAt(segments, t);
          if (!s) return null;
          return { rows: [{ color: `var(--${tone(s.state, domain)})`, hatched: s.state === "unavailable" || s.state == null, label: stateLabel(hass, e, s.state), value: s.from > start ? `sinds ${dayTime(s.from, now)}` : null }] };
        }}
      >
        <div className="timeline" role="img" aria-label={legend.map((x) => `${stateLabel(hass, e, x.state)} ${percent(x.share)}`).join(", ")}>
          {segments.map((s) => (
            <span
              key={s.from}
              className={`${s.state === "unavailable" ? "is-unavailable" : ""} ${s.state == null ? "is-no-data" : ""}`}
              style={{ left: `${((s.from - start) / range) * 100}%`, width: `${((s.to - s.from) / range) * 100}%`, background: `var(--${tone(s.state, domain)})` }}
            />
          ))}
        </div>
      </Scrub>
      <div className="timeline-axis"><span>{dayTime(start, now)}</span><span>nu</span></div>
      <ul className="legend">
        {legend.map((x) => (
          <li key={x.state}><i style={{ background: `var(--${tone(x.state, domain)})` }} className={`${x.state === "unavailable" ? "is-unavailable" : ""} ${x.state == null ? "is-no-data" : ""}`} />{stateLabel(hass, e, x.state)}<b>{percent(x.share)}</b></li>
        ))}
      </ul>
    </>
  );
}

// Line of a number over time, with lowest, average and highest below it.
function Graph({ hass, e, series, allSeries, historyPoints, start, end, now }) {
  const s = stats(allSeries);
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
      <Scrub
        start={start} end={end} time={(t) => dayTime(t, now)}
        describe={(t) => {
          const p = at(historyPoints, t);
          if (!p) return { rows: [{ label: "Nog geen gegevens" }] };
          const value = Number.parseFloat(p.s);
          return Number.isFinite(value)
            ? { rows: [{ color: "var(--blue)", label: "Waarde", value: text(value) }], dots: [{ y: y(value) / 80, color: "var(--blue)" }] }
            : { rows: [{ label: stateLabel(hass, e, p.s) }] };
        }}
      >
        <svg className="graph" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label={`Laagste ${text(s.min)}, hoogste ${text(s.max)}`}>
          <polygon points={`${x(series[0].t).toFixed(1)},80 ${points.join(" ")} ${x(series.at(-1).t).toFixed(1)},80`} className="graph-fill" />
          <polyline points={points.join(" ")} className="graph-line" vectorEffect="non-scaling-stroke" />
        </svg>
      </Scrub>
      <div className="timeline-axis"><span>{dayTime(start, now)}</span><span>nu</span></div>
      <dl className="stats">
        <div><dt>Laagste</dt><dd>{text(s.min)}</dd></div>
        <div><dt>Gemiddeld</dt><dd>{text(s.avg)}</dd></div>
        <div><dt>Hoogste</dt><dd>{text(s.max)}</dd></div>
      </dl>
    </>
  );
}

// Thermostat, as in Home Assistant: the measured temperature as a line, the set temperature as steps and the time it was heating
// (or cooling) as a coloured band behind it. Only what the thermostat has reported; no band if it does not report what it is doing.
function ClimateGraph({ points, start, end, now }) {
  const { current, target, heating, cooling, reportsAction } = climateSeries(points, start, end);
  const validCurrent = current.filter((p) => p.v != null && !p.projected);
  const validTarget = target.filter((p) => p.v != null);
  const all = [...validCurrent, ...validTarget];
  const s = stats(validCurrent);
  if (!all.length) return <p className="detail-empty">Geen temperaturen in deze periode.</p>;
  const lo0 = Math.min(...all.map((p) => p.v)), hi0 = Math.max(...all.map((p) => p.v));
  const pad = (hi0 - lo0) * 0.12 || 1;
  const lo = lo0 - pad, hi = hi0 + pad;
  const x = (t) => (((Math.max(start, Math.min(end, t))) - start) / (end - start)) * 300;
  const y = (v) => 80 - ((v - lo) / (hi - lo)) * 80;
  const segments = (series) => {
    const out = [];
    let segment = [];
    for (const p of series) {
      if (p.v == null) {
        if (segment.length) out.push({ points: segment, end: p.t });
        segment = [];
      } else segment.push(p);
    }
    if (segment.length) out.push({ points: segment, end });
    return out;
  };
  const lines = segments(current).map(({ points: run }) => downsample(run, 120).map((p) => `${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(" "));
  const steps = segments(target).map(({ points: run, end: segmentEnd }) => {
    const startPoint = run[0];
    let path = `M${x(startPoint.t).toFixed(1)},${y(startPoint.v).toFixed(1)}`;
    for (const p of run.slice(1)) path += ` H${x(p.t).toFixed(1)} V${y(p.v).toFixed(1)}`;
    return `${path} H${x(segmentEnd).toFixed(1)}`;
  });
  const degrees = (n) => `${formatNumber(n, 1)}°`;
  const share = (list) => list.reduce((sum, r) => sum + (r.to - r.from), 0) / (end - start);
  const band = (list, className) => list.map((r) => <rect key={r.from} className={className} x={x(r.from)} width={Math.max(0.6, x(r.to) - x(r.from))} y="0" height="80" />);
  return (
    <>
      <Scrub
        start={start} end={end} time={(t) => dayTime(t, now)}
        describe={(t) => {
          const p = at(points, t);
          if (!p) return { rows: [{ label: "Nog geen gegevens" }] };
          if (p.state === "unavailable" || p.state === "unknown") return { rows: [{ color: "var(--label-3)", hatched: true, label: "Niet bereikbaar" }] };
          return {
            rows: [
              p.current != null && { color: "var(--blue)", label: "Gemeten", value: degrees(p.current) },
              p.target != null && { color: "var(--label-2)", label: "Ingesteld", value: degrees(p.target) },
              p.action != null && { color: p.action === "heating" ? "var(--orange)" : p.action === "cooling" ? "var(--teal)" : "var(--gray)", label: ACTION_TEXT[p.action] ?? p.action },
            ].filter(Boolean),
            dots: [
              p.current != null && { y: y(p.current) / 80, color: "var(--blue)" },
              p.target != null && { y: y(p.target) / 80, color: "var(--label-2)" },
            ].filter(Boolean),
          };
        }}
      >
        <div className="graph-wrap">
          <svg className="graph" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label={s ? `Gemeten tussen ${degrees(s.min)} en ${degrees(s.max)}` : "Temperatuur"}>
            {band(heating, "graph-heating")}
            {band(cooling, "graph-cooling")}
            {steps.map((path, i) => <path key={i} d={path} className="graph-target" vectorEffect="non-scaling-stroke" />)}
            {lines.map((line, i) => <polyline key={i} points={line} className="graph-line" vectorEffect="non-scaling-stroke" />)}
          </svg>
          <span className="graph-y graph-y-top">{degrees(hi0)}</span>
          <span className="graph-y graph-y-bottom">{degrees(lo0)}</span>
        </div>
      </Scrub>
      <div className="timeline-axis"><span>{dayTime(start, now)}</span><span>nu</span></div>
      <ul className="legend">
        {validCurrent.length > 0 && <li><i className="key-line" />Gemeten temperatuur</li>}
        {validTarget.length > 0 && <li><i className="key-steps" />Ingestelde temperatuur</li>}
        {reportsAction && <li><i className="key-heating" />Verwarmen<b>{percent(share(heating))}</b></li>}
        {cooling.length > 0 && <li><i className="key-cooling" />Koelen<b>{percent(share(cooling))}</b></li>}
      </ul>
      {s && (
        <dl className="stats">
          <div><dt>Laagste</dt><dd>{degrees(s.min)}</dd></div>
          <div><dt>Gemiddeld</dt><dd>{degrees(s.avg)}</dd></div>
          <div><dt>Hoogste</dt><dd>{degrees(s.max)}</dd></div>
        </dl>
      )}
    </>
  );
}

function History({ e, kind, now, mode }) {
  const { hass } = useHass();
  const [hours, setHours] = useState(24);
  // The period ends at the moment of loading; it is not shifted every half minute. A graph is loaded once, states again when they change.
  const refresh = kind === "timeline" ? e.last_changed : 0;
  const { start, end } = useMemo(() => ({ start: Date.now() - hours * HOUR, end: Date.now() }), [hours, e.entity_id, refresh]); // eslint-disable-line react-hooks/exhaustive-deps
  const load = kind === "climate" ? fetchClimate : fetchHistory;
  const { data, failed, loading } = useRemote(() => load(hass, e.entity_id, start, end), [start, end, e.entity_id]);
  const series = data && kind === "graph" ? numbers(data) : null;
  return (
    <Section title="Geschiedenis">
      <div className="detail-range"><Segmented label="Periode" value={hours} onChange={setHours} options={RANGES} tabIndex={mode === "full" ? undefined : -1} /></div>
      {failed ? <p className="detail-empty">Geschiedenis is nu niet beschikbaar.</p>
        : !data ? <div className="detail-skeleton" aria-busy={loading} />
        : !data.length ? <p className="detail-empty">Geen geschiedenis in deze periode.</p>
        : kind === "climate" ? <ClimateGraph points={data} start={start} end={end} now={now} />
        : kind === "graph" ? <Graph hass={hass} e={e} series={downsample(series)} allSeries={series} historyPoints={data} start={start} end={end} now={now} />
        : <Timeline hass={hass} e={e} segments={timeline(data, start, end)} start={start} end={end} now={now} />}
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
            <li key={`${row.t}-${row.state}-${row.message}`}>
              <i style={{ background: row.state ? `var(--${tone(row.state, domain)})` : "var(--blue)" }} className={row.state === "unavailable" ? "is-unavailable" : ""} />
              <span>{row.message ?? (row.state ? stateLabel(hass, e, row.state) : row.execution ? "Uitgevoerd" : "Activiteit")}</span>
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
export default function Info({ e, mode }) {
  const now = useNow();
  const kind = historyKind(e);
  return (
    <div className="detail-info">
      {kind && <History e={e} kind={kind} now={now} mode={mode} />}
      {hasActivity(e) && <Activity e={e} now={now} />}
      <Details e={e} now={now} />
    </div>
  );
}
