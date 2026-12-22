import { problemText, useF1 } from "../../f1/connection.js";
import { blockName } from "../../f1/blocks.js";
import { rowsOfInvestigations } from "../../f1/investigations.js";
import { Head, Problem, Stale } from "./parts.jsx";

// What the stewards are looking at, and the penalties that still have to be served.
export default function Investigations({ block }) {
  const f1 = useF1("investigations");
  const drivers = useF1("driver_list");
  const problem = problemText(f1, "Geen onderzoeken of straffen", true);
  if (problem) return <Problem block={block} text={problem} />;
  return <InvestigationsView block={block} data={f1.data} drivers={drivers.data?.drivers} status={f1.status} />;
}

export function InvestigationsView({ block, data, drivers, status }) {
  const rows = rowsOfInvestigations(data);
  if (!rows.length) return <Problem block={block} text="Geen onderzoeken of straffen" />;
  const known = new Map((Array.isArray(drivers) ? drivers : []).map((d) => [d.tla, d]));
  return (
    <div className="f1">
      <Head title={blockName(block)} />
      <ul className="f1-list">
        {rows.map((r) => (
          <li key={r.id} className="f1-incident">
            <span className="f1-drivers">
              {r.drivers.map((tla) => <span key={tla} title={known.get(tla)?.last_name} style={{ "--team": known.get(tla)?.team_color ?? "var(--gray)" }}>{tla}</span>)}
            </span>
            <span className="f1-name">
              <span style={{ color: `var(--${r.tone})` }}>{r.what}</span>
              {r.about && <small lang="en">{r.about}</small>}
            </span>
            {r.lap != null && <span className="f1-time">R{r.lap}</span>}
          </li>
        ))}
      </ul>
      <Stale status={status} />
    </div>
  );
}
