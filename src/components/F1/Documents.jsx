import { useState } from "react";
import { CaretRight } from "@phosphor-icons/react";
import { dateText, timeText } from "../../hass/useNow.js";
import { problemText, useF1 } from "../../f1/connection.js";
import { TOP, blockName } from "../../f1/blocks.js";
import { documentsOf } from "../../f1/documents.js";
import { useDetail } from "../Detail/Detail.jsx";
import { Head, MoreButtons, Problem, Stale } from "./parts.jsx";

// Documents of the stewards for this weekend. A tap opens the pdf in a sheet.
export default function Documents({ block }) {
  const f1 = useF1("fia_documents");
  const problem = problemText(f1, "Nog geen documenten");
  if (problem) return <Problem block={block} text={problem} />;
  return <DocumentsView block={block} data={f1.data} status={f1.status} />;
}

export function DocumentsView({ block, data, status }) {
  const { openDocument } = useDetail();
  const top = block.top ?? TOP;
  const [count, setCount] = useState(top);
  const all = documentsOf(data);
  if (!all.length) return <Problem block={block} text="Nog geen documenten" />;
  return (
    <div className="f1">
      <Head title={blockName(block)} sub={data.race?.race_name} />
      <ul className="f1-list">
        {all.slice(0, Math.max(top, count)).map((d) => (
          <li key={d.id}>
            <button type="button" className="f1-document" disabled={!d.url} onClick={() => openDocument(d)}>
              <span className="f1-team" style={{ background: `var(--${d.color})` }} aria-hidden />
              <span className="f1-name">
                <span lang="en">{d.title}</span>
                <small>{[d.number && `Doc ${d.number}`, d.kind, d.date && `${dateText(d.date, { weekday: "short" })} ${timeText(d.date)}`].filter(Boolean).join(" · ")}</small>
              </span>
              <CaretRight size={14} weight="bold" color="var(--label-3)" />
            </button>
          </li>
        ))}
      </ul>
      <MoreButtons total={all.length} {...{ top, count, setCount }} />
      <Stale status={status} />
    </div>
  );
}
