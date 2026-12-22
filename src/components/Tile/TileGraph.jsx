import { useEffect, useId, useState } from "react";
import { useHass } from "../../hass/HassContext.jsx";
import { useNow } from "../../hass/useNow.js";
import { formatNumber } from "../../hass/selectors.js";
import { fetchHistory, stats, trendRuns } from "../Detail/history.js";

const HOUR = 3600_000;
const STALE = 5 * 60_000; // away longer than this: measurements were missed, so load again

// The history of a number: loaded once, after that every new measurement is added to it.
function useTrend(hass, e, hours) {
  const [refresh, setRefresh] = useState(0);
  const key = `${e.entity_id} ${hours} ${refresh}`;
  const [state, setState] = useState({ key: null, points: null, failed: false });
  useEffect(() => {
    let current = true;
    const end = Date.now();
    fetchHistory(hass, e.entity_id, end - hours * HOUR, end).then(
      (points) => current && setState({ key, points, failed: false }),
      () => current && setState((s) => ({ ...s, key, failed: true })),
    );
    return () => { current = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = Date.parse(e.last_updated ?? e.last_changed);
    if (!Number.isFinite(t)) return;
    setState((s) => (s.points && t > (s.points.at(-1)?.t ?? 0) ? { ...s, points: [...s.points, { t, s: e.state }] } : s));
  }, [e.last_updated, e.last_changed, e.state, state.key]);

  // A phone or tablet that was asleep missed measurements.
  useEffect(() => {
    let hiddenAt = null;
    const onChange = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > STALE) setRefresh((n) => n + 1);
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return state;
}

// Small graph at the bottom of a tile. The numbers and the overlay are in the detail sheet; tapping the graph counts as tapping the tile.
export default function TileGraph({ e, hours, label }) {
  const { hass } = useHass();
  const id = useId();
  const { points, failed } = useTrend(hass, e, hours);
  const end = useNow(60_000).getTime();
  if (!points) return <div className="tile-graph">{failed && <span>Geschiedenis niet beschikbaar</span>}</div>;
  const newest = Math.max(end, points.at(-1)?.t ?? 0); // a measurement can be newer than our last tick
  const start = newest - hours * HOUR;
  const runs = trendRuns(points, start, newest);
  const s = stats(runs.flat());
  if (!s) return <div className="tile-graph"><span>Geen metingen in deze periode</span></div>;
  const pad = (s.max - s.min) * 0.12 || Math.abs(s.max) * 0.05 || 1;
  const lo = s.min - pad, hi = s.max + pad;
  const x = (t) => (((t - start) / (newest - start)) * 300).toFixed(1);
  const y = (v) => (100 - ((v - lo) / (hi - lo)) * 100).toFixed(1);
  const unit = e.attributes.unit_of_measurement ? ` ${e.attributes.unit_of_measurement}` : "";
  const period = hours > 24 ? `${hours / 24} dagen` : `${hours} uur`;
  return (
    <div className="tile-graph">
      <svg viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label={`${label}, laatste ${period}: laagste ${formatNumber(s.min)}${unit}, hoogste ${formatNumber(s.max)}${unit}`}>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color)" stopOpacity="0.32" />
          <stop offset="1" stopColor="var(--color)" stopOpacity="0.03" />
        </linearGradient>
        {runs.map((run) => {
          const line = run.map((p) => `${x(p.t)},${y(p.v)}`).join(" ");
          return (
            <g key={run[0].t}>
              <polygon points={`${x(run[0].t)},100 ${line} ${x(run.at(-1).t)},100`} fill={`url(#${id})`} />
              <polyline points={line} vectorEffect="non-scaling-stroke" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
