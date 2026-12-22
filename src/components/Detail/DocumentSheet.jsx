import { useEffect, useRef, useState } from "react";
import { X } from "@phosphor-icons/react";
import Glass from "../Glass/Glass.jsx";
import GlassButton from "../GlassButton/GlassButton.jsx";
import { settle, velocityOf } from "./detents.js";

// A pdf in a sheet, always at full height. The browser shows the pdf itself, like the webpage card of Home Assistant does. What happens in the
// pdf (scrolling, zooming) is up to the browser, so the sheet is pulled down by its title. Not in a sandbox: Chrome then refuses to show a
// pdf. That is why only links to the FIA get here (safeUrl in f1/documents.js).
export default function DocumentSheet({ doc, close }) {
  const root = useRef(null);
  const sheet = useRef(null);
  const drag = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const shift = (px) => sheet.current?.style.setProperty("--sheet-shift", `${Math.max(0, px)}px`);
  const dismiss = () => {
    if (!root.current || root.current.classList.contains("is-closing")) return;
    root.current.classList.add("is-closing");
    sheet.current.classList.add("is-settling");
    shift(sheet.current.offsetHeight + 60);
    setTimeout(close, 300);
  };
  useEffect(() => {
    const onKey = (ev) => ev.key === "Escape" && dismiss();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const down = (ev) => {
    if (ev.target.closest("button") || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    ev.currentTarget.setPointerCapture(ev.pointerId); // also follow a mouse that ends up above the pdf
    drag.current = { y0: ev.clientY, samples: [{ t: ev.timeStamp, y: ev.clientY }] };
  };
  const move = (ev) => {
    if (!drag.current) return;
    drag.current.samples.push({ t: ev.timeStamp, y: ev.clientY });
    shift(ev.clientY - drag.current.y0);
  };
  const up = (ev) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const full = sheet.current.offsetHeight;
    const go = ev.type === "pointercancel" ? "full" : settle({ height: full - (ev.clientY - d.y0), velocity: velocityOf(d.samples), medium: full, full, requiresFull: true });
    if (go === "close") return dismiss();
    sheet.current.classList.add("is-settling");
    shift(0);
    setTimeout(() => sheet.current?.classList.remove("is-settling"), 450);
  };
  return (
    <div className="detail" ref={root}>
      <div className="detail-backdrop" onClick={dismiss} />
      <Glass strong ref={sheet} className="detail-sheet document-sheet" style={{ "--sheet-t": 1 }} role="dialog" aria-modal="true" aria-label={doc.title}>
        <div className="detail-grab" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <span className="detail-grabber" aria-hidden />
          <header>
            <div>
              <h2 lang="en">{doc.title}</h2>
              <p>{[doc.number && `Doc ${doc.number}`, doc.kind].filter(Boolean).join(" · ")}</p>
            </div>
            <GlassButton icon={X} label="Sluiten" onClick={dismiss} />
          </header>
        </div>
        <div className="document-page">
          {!loaded && <p>Laden…</p>}
          <iframe title={doc.title} src={doc.url} onLoad={() => setLoaded(true)} allow="fullscreen" />
        </div>
        <a className="detail-more document-away" href={doc.url} target="_blank" rel="noopener noreferrer">Zie je niets? Open buiten het dashboard</a>
      </Glass>
    </div>
  );
}
