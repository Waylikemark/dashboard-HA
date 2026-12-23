import { useEffect, useMemo, useState } from "react";
import Segmented from "../controls/Segmented/Segmented.jsx";
import { useHass } from "../../hass/HassContext.jsx";
import { useNow } from "../../hass/useNow.js";
import { useWoke } from "../../hass/useWoke.js";
import { detailRows } from "../../hass/content.js";
import { ACTION_TEXT, HVAC_TEXT, domainOf, formatNumber, statusText } from "../../hass/selectors.js";
import { at, average, climateSeries, fetchActivity, fetchClimate, fetchHistory, hasActivity, hasAverage, historyKind, linePath, numbers, pointOf, since, segmentAt, shares, stats, thin, timeline, tone, trendRuns } from "./history.js";
import { timeTicks, unitSuffix, valueTicks } from "./axis.js";
import { isStreamer, streamerPast } from "../../hass/appletv.js";
import { useSettings } from "../../settings/store.js";
import Scrub from "./Scrub.jsx";
import { causeText, loadAccounts, userNames } from "./cause.js";
import { useRemote } from "./useRemote.js";

const RANGES = [{ value: 6, label: "6 u" }, { value: 24, label: "24 u" }, { value: 168, label: "7 d" }];
const HOUR = 3600_000;

// What a state is called, as in history. Not statusText of the current attributes: those (brightness, position, title) belong to now.
export function stateLabel(hass, e, state) {
  if (state == null) return "Geen gegevens";
  if (state === "unavailable") return "Niet bereikbaar";
  if (state === "unknown") return "Onbekend";
  if (domainOf(e.entity_id) === "climate") return HVAC_TEXT[state] ?? state;
  if (domainOf(e.entity_id) === "media_player" && isStreamer(hass, e) && streamerPast(state)) return streamerPast(state);
  return statusText(hass, { ...e, state, attributes: { ...e.attributes, brightness: undefined, current_position: undefined } });
}

const percent = (share) => (share > 0 && share < 0.0005 ? "<0,1%" : `${formatNumber(share * 100, share >= 0.9995 ? 0 : 1)}%`);
const dayTime = (ms, now) => {
  const d = new Date(ms);
  const time = d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === now.toDateString() ? time : `${d.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" })} ${time}`;
};

function Section({ title, aside, children }) {
  return (
    <section className="detail-section">
      <div className="detail-section-head"><h3>{title}</h3>{aside}</div>
      {children}
    </section>
  );
}

// The labels around a graph: values on the left, times below, with thin lines through the graph. They can be turned off (settings › appearance).
// yTicks: [{ y (0 = top, 1 = bottom), text }], leave out for a bar without values.
function Axes({ start, end, yTicks = [], children }) {
  const { graphLabels } = useSettings().values.appearance;
  if (!graphLabels) return children;
  // Not where a label would stick out on the left or run into "nu".
  const xTicks = timeTicks(start, end).map((k) => ({ ...k, x: (k.t - start) / (end - start) })).filter((k) => k.x > 0.04 && k.x < 0.88);
  return (
    <div className={`axes ${yTicks.length ? "has-values" : ""}`}>
      {yTicks.length > 0 && (
        <div className="axes-y" aria-hidden>
          {/* Invisible: together these make the column as wide as the longest label. */}
          {yTicks.map((k) => <span key={k.text} className="axes-width">{k.text}</span>)}
          {yTicks.map((k) => <span key={`y${k.text}`} style={{ top: `${k.y * 100}%` }}>{k.text}</span>)}
        </div>
      )}
      <div className="axes-plot">
        {children}
        {yTicks.length > 0 && (
          <div className="axes-lines" aria-hidden>
            {yTicks.map((k) => <i key={k.text} style={{ top: `${k.y * 100}%` }} />)}
            {xTicks.map((k) => <i key={k.t} className="is-time" style={{ left: `${k.x * 100}%` }} />)}
          </div>
        )}
      </div>
      <div className="axes-x" aria-hidden>
        {xTicks.map((k) => <span key={k.t} style={{ left: `${k.x * 100}%` }}>{k.text}</span>)}
        <span className="is-now">nu</span>
      </div>
    </div>
  );
}

// Bar of colours like the history of HA: every state a colour, below it how much of the time.
function Timeline({ hass, e, segments, start, end, now }) {
  const domain = domainOf(e.entity_id);
  const legend = shares(segments);
  const range = end - start;
  return (
    <>
      <Axes start={start} end={end}>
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
      </Axes>
      <ul className="legend">
        {legend.map((x) => (
          <li key={x.state}><i style={{ background: `var(--${tone(x.state, domain)})` }} className={`${x.state === "unavailable" ? "is-unavailable" : ""} ${x.state == null ? "is-no-data" : ""}`} />{stateLabel(hass, e, x.state)}<b>{percent(x.share)}</b></li>
        ))}
      </ul>
    </>
  );
}

// Line of a number over time, with lowest, average and highest below it.
function Graph({ hass, e, allSeries, historyPoints, start, end, now }) {
  const s = stats(allSeries);
  if (!s) return <p className="detail-empty">Geen metingen in deze periode.</p>;
  const avg = hasAverage(e) ? average(historyPoints.map((p) => ({ t: p.t, v: Number.parseFloat(p.s) })), end) : null;
  const unit = e.attributes.unit_of_measurement ?? "";
  const pad = (s.max - s.min) * 0.1 || Math.abs(s.max) * 0.05 || 1;
  const lo = s.min - pad, hi = s.max + pad;
  const x = (t) => ((t - start) / (end - start)) * 300;
  const y = (v) => 80 - ((v - lo) / (hi - lo)) * 80;
  // A value holds until something else is reported, so the line runs on to now; a stretch without reports stays a gap.
  const runs = trendRuns(historyPoints, start, end, 90);
  const suffix = unitSuffix(unit);
  const yTicks = valueTicks(lo, hi).map((k) => ({ y: y(k.v) / 80, text: k.text + suffix }));
  const text = (n) => `${formatNumber(n, Math.abs(n) >= 100 ? 0 : 1)}${unit ? ` ${unit}` : ""}`;
  return (
    <>
      <Axes start={start} end={end} yTicks={yTicks}>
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
          {runs.map((run) => {
            const line = linePath(run, x, y);
            return (
              <g key={run[0].t}>
                <path d={`${line} V80 H${x(run[0].t).toFixed(1)} Z`} className="graph-fill" />
                <path d={line} className="graph-line" vectorEffect="non-scaling-stroke" />
              </g>
            );
          })}
        </svg>
      </Scrub>
      </Axes>
      <dl className="stats">
        <div><dt>Laagste</dt><dd>{text(s.min)}</dd></div>
        {avg != null && <div><dt>Gemiddeld</dt><dd>{text(avg)}</dd></div>}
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
  const avg = average(current.filter((p) => !p.projected), end);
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
  const lines = segments(current).map(({ points: run, end: until }) => linePath([...thin(run, 120), { t: until, v: run.at(-1).v }], x, y));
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
      <Axes start={start} end={end} yTicks={valueTicks(lo, hi).map((k) => ({ y: y(k.v) / 80, text: `${k.text}°` }))}>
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
          <svg className="graph" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label={s ? `Gemeten tussen ${degrees(s.min)} en ${degrees(s.max)}` : "Temperatuur"}>
            {band(heating, "graph-heating")}
            {band(cooling, "graph-cooling")}
            {steps.map((path, i) => <path key={i} d={path} className="graph-target" vectorEffect="non-scaling-stroke" />)}
            {lines.map((line, i) => <path key={i} d={line} className="graph-line" vectorEffect="non-scaling-stroke" />)}
          </svg>
      </Scrub>
      </Axes>
      <ul className="legend">
        {validCurrent.length > 0 && <li><i className="key-line" />Gemeten temperatuur</li>}
        {validTarget.length > 0 && <li><i className="key-steps" />Ingestelde temperatuur</li>}
        {reportsAction && <li><i className="key-heating" />Verwarmen<b>{percent(share(heating))}</b></li>}
        {cooling.length > 0 && <li><i className="key-cooling" />Koelen<b>{percent(share(cooling))}</b></li>}
      </ul>
      {s && (
        <dl className="stats">
          <div><dt>Laagste</dt><dd>{degrees(s.min)}</dd></div>
          {avg != null && <div><dt>Gemiddeld</dt><dd>{degrees(avg)}</dd></div>}
          <div><dt>Hoogste</dt><dd>{degrees(s.max)}</dd></div>
        </dl>
      )}
    </>
  );
}

// What was reported while the sheet is open.
function useAdded(e, climate) {
  const key = e.entity_id;
  const [state, setState] = useState({ key, points: [] });
  const points = state.key === key ? state.points : [];
  useEffect(() => {
    const p = pointOf(e, climate);
    if (p) setState((s) => (s.key !== key ? { key, points: [p] } : p.t > (s.points.at(-1)?.t ?? 0) ? { key, points: [...s.points, p] } : s));
  }, [key, e.state, e.last_updated]); // eslint-disable-line react-hooks/exhaustive-deps
  return points;
}

function History({ e, kind, now, mode }) {
  const { hass } = useHass();
  const [hours, setHours] = useState(24);
  // Loaded once (and again after the phone was asleep); after that every new report is added and the period moves on, so "nu" stays now.
  const woke = useWoke();
  const loaded = useMemo(() => Date.now(), [hours, e.entity_id, woke]); // eslint-disable-line react-hooks/exhaustive-deps
  const load = kind === "climate" ? fetchClimate : fetchHistory;
  const { data: past, failed, loading, of } = useRemote(
    () => load(hass, e.entity_id, loaded - hours * HOUR, loaded), [loaded, hours, e.entity_id], e.entity_id, { hours, loaded },
  );
  const added = useAdded(e, kind === "climate");
  const latest = past?.at(-1)?.t ?? 0;
  // After choosing another period the previous graph stays until the new one is there, with its own period on the axis.
  const shown = of ?? { hours, loaded };
  const end = Math.max(now.getTime(), shown.loaded, added.at(-1)?.t ?? 0), start = end - shown.hours * HOUR;
  const data = past && since([...past, ...added.filter((p) => p.t > latest)], start);
  const series = data && kind === "graph" ? numbers(data) : null;
  return (
    <Section title="Geschiedenis">
      <div className="detail-range"><Segmented label="Periode" value={hours} onChange={setHours} options={RANGES} tabIndex={mode === "full" ? undefined : -1} /></div>
      {failed ? <p className="detail-empty">Geschiedenis is nu niet beschikbaar.</p>
        : !data ? <div className={`detail-skeleton ${kind === "timeline" ? "" : "is-graph"}`} aria-busy="true" />
        : (
          <div className={`detail-history ${loading ? "is-refreshing" : ""}`} aria-busy={loading}>
            {!data.length ? <p className="detail-empty">Geen geschiedenis in deze periode.</p>
              : kind === "climate" ? <ClimateGraph points={data} start={start} end={end} now={now} />
              : kind === "graph" ? <Graph hass={hass} e={e} allSeries={series} historyPoints={data} start={start} end={end} now={now} />
              : <Timeline hass={hass} e={e} segments={timeline(data, start, end)} start={start} end={end} now={now} />}
          </div>
        )}
    </Section>
  );
}

// Home Assistant saves what happened with a delay of about five seconds, so right after a change the last row is not there yet. The number
// this returns goes up when it should be.
const SAVED_MS = 7000;
function useSaved(e) {
  const [n, setN] = useState(0);
  const at = Date.parse(e.last_changed);
  useEffect(() => {
    const wait = at + SAVED_MS - Date.now();
    if (!(wait > 0)) return undefined;
    const t = setTimeout(() => setN((x) => x + 1), Math.min(wait, SAVED_MS));
    return () => clearTimeout(t);
  }, [at]);
  return n;
}

const Cause = ({ text }) => (text ? <small>{text}</small> : null);

function Activity({ e, now }) {
  const { hass } = useHass();
  const saved = useSaved(e);
  const { data, failed } = useRemote(() => fetchActivity(hass, e.entity_id, Date.now() - 24 * HOUR, Date.now()), [e.entity_id, e.last_changed, e.attributes.last_triggered, saved], e.entity_id);
  const [accounts, setAccounts] = useState(null);
  const names = userNames(hass, accounts);
  const stranger = Boolean(data?.some((row) => row.cause.user && !names.has(row.cause.user)));
  useEffect(() => {
    let current = true;
    if (stranger) loadAccounts(hass).then((list) => current && setAccounts(list));
    return () => void (current = false);
  }, [stranger]); // eslint-disable-line react-hooks/exhaustive-deps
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
              <span>
                {row.message ?? (row.state ? stateLabel(hass, e, row.state) : row.execution ? "Uitgevoerd" : "Activiteit")}
                <Cause text={causeText(hass, row, e.entity_id, names)} />
              </span>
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
