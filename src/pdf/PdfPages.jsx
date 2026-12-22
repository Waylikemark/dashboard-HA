import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Minus, Plus } from "@phosphor-icons/react";
import { canvasScale, clampZoom, scrollAfterZoom } from "./zoom.js";

const DOUBLE_TAP_MS = 300;
const STEP = 1.5;

// All pages below each other, as wide as the screen. Zoom with two fingers, a double tap, the buttons, or ctrl and the scroll wheel.
export default function PdfPages({ document: pdf, title }) {
  const view = useRef(null);
  const content = useRef(null);
  const zoom = useRef(1);
  const [pages, setPages] = useState([]); // sizes of the pages: { width, height } in points
  const [settled, setSettled] = useState(1); // the zoom the pages are drawn for; follows a moment after zooming
  const timer = useRef(null);

  useEffect(() => {
    let current = true;
    (async () => {
      const sizes = [];
      for (let n = 1; n <= pdf.numPages && current; n++) {
        const { width, height } = (await pdf.getPage(n)).getViewport({ scale: 1 });
        sizes.push({ width, height });
      }
      if (current) setPages(sizes);
    })();
    return () => void (current = false);
  }, [pdf]);

  const zoomTo = (next, x = view.current.clientWidth / 2, y = view.current.clientHeight / 2) => {
    const v = view.current;
    const from = zoom.current, to = clampZoom(next);
    if (from === to) return;
    const left = scrollAfterZoom(v.scrollLeft, x, from, to), top = scrollAfterZoom(v.scrollTop, y, from, to);
    zoom.current = to;
    content.current.style.width = `${to * 100}%`; // what is already drawn stretches along, sharp again when you stop
    v.scrollLeft = left;
    v.scrollTop = top;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSettled(to), 200);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // Native listeners: only those may stop the browser from doing something of its own with two fingers.
  useEffect(() => {
    const v = view.current;
    let pinch = null, tap = null;
    const at = (x, y) => {
      const r = v.getBoundingClientRect();
      return [x - r.left, y - r.top];
    };
    const spread = ([a, b]) => ({ distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), middle: at((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2) });
    const start = (ev) => {
      if (ev.touches.length !== 2) return;
      ev.preventDefault();
      tap = null;
      pinch = { ...spread(ev.touches), zoom: zoom.current };
    };
    const move = (ev) => {
      if (!pinch || ev.touches.length !== 2) return;
      ev.preventDefault();
      const { distance, middle } = spread(ev.touches);
      v.scrollLeft -= middle[0] - pinch.middle[0]; // moving both fingers moves the page along
      v.scrollTop -= middle[1] - pinch.middle[1];
      pinch.middle = middle;
      zoomTo((pinch.zoom * distance) / pinch.distance, ...middle);
    };
    const end = (ev) => {
      if (pinch) {
        if (ev.touches.length < 2) pinch = null;
        return;
      }
      const t = ev.changedTouches[0];
      const now = { time: ev.timeStamp, x: t.clientX, y: t.clientY };
      if (tap && now.time - tap.time < DOUBLE_TAP_MS && Math.hypot(now.x - tap.x, now.y - tap.y) < 30) {
        ev.preventDefault();
        zoomTo(zoom.current > 1.1 ? 1 : 2.2, ...at(now.x, now.y));
        tap = null;
      } else tap = now;
    };
    const wheel = (ev) => {
      if (!ev.ctrlKey) return;
      ev.preventDefault();
      zoomTo(zoom.current * Math.exp(-ev.deltaY / 200), ...at(ev.clientX, ev.clientY));
    };
    v.addEventListener("touchstart", start, { passive: false });
    v.addEventListener("touchmove", move, { passive: false });
    v.addEventListener("touchend", end, { passive: false });
    v.addEventListener("wheel", wheel, { passive: false });
    return () => {
      v.removeEventListener("touchstart", start);
      v.removeEventListener("touchmove", move);
      v.removeEventListener("touchend", end);
      v.removeEventListener("wheel", wheel);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="pdf">
      <div className="pdf-view" ref={view} tabIndex={0} role="document" aria-label={title}>
        <div className="pdf-content" ref={content}>
          {pages.map((size, i) => <Page key={i} pdf={pdf} number={i + 1} count={pages.length} size={size} zoom={settled} view={view} />)}
        </div>
      </div>
      {pages.length > 0 && (
        <div className="pdf-buttons">
          <button type="button" aria-label="Uitzoomen" disabled={settled <= 1} onClick={() => zoomTo(zoom.current / STEP)}><Minus size={18} weight="bold" /></button>
          <button type="button" aria-label="Inzoomen" onClick={() => zoomTo(zoom.current * STEP)}><Plus size={18} weight="bold" /></button>
        </div>
      )}
    </div>
  );
}

// One page. Only drawn when it is (nearly) in view: every canvas takes a lot of memory, and an iPhone does not have much for that.
function Page({ pdf, number, count, size, zoom, view }) {
  const box = useRef(null);
  const holder = useRef(null);
  const [near, setNear] = useState(number <= 2);
  const [width, setWidth] = useState(0); // of the screen, also after turning the device
  useLayoutEffect(() => {
    if (typeof IntersectionObserver === "undefined") return setNear(true);
    const seen = new IntersectionObserver(([x]) => setNear(x.isIntersecting), { root: view.current, rootMargin: "100% 0px" });
    seen.observe(box.current);
    const measure = () => setWidth(view.current?.clientWidth ?? 0);
    measure();
    const sized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    sized?.observe(view.current);
    return () => {
      seen.disconnect();
      sized?.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!near || !width) return;
    let task = null, current = true;
    (async () => {
      const page = await pdf.getPage(number);
      if (!current) return;
      const viewport = page.getViewport({ scale: canvasScale(size, width * zoom, window.devicePixelRatio || 1) });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.setAttribute("aria-hidden", "true");
      task = page.render({ canvas, viewport });
      await task.promise;
      if (current) holder.current.replaceChildren(canvas); // the old drawing stays until the new one is ready
    })().catch((error) => error?.name !== "RenderingCancelledException" && console.error(`page ${number} failed`, error));
    return () => {
      current = false;
      task?.cancel();
    };
  }, [near, width, zoom]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (near) return;
    const canvas = holder.current.firstChild;
    if (canvas) canvas.width = canvas.height = 0; // gives the memory back right away
    holder.current.replaceChildren();
  }, [near]);

  return <div ref={box} className="pdf-page" role="img" aria-label={`Pagina ${number} van ${count}`} style={{ aspectRatio: `${size.width} / ${size.height}` }}><div ref={holder} /></div>;
}
