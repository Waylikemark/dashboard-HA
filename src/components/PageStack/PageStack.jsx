import { useLayoutEffect, useRef, useState } from "react";

const DURATION = 500; // ms, same as the animation in PageStack.css
const RELEASE_DURATION = 350; // ms, finishing the swipe after you let go
const PARALLAX = 0.3; // the page underneath moves along by 30% (as in iOS)
const DIM = 0.25; // how dark the page underneath is when fully covered

// Page stack like the navigation in iOS:
// - deeper (dashboard → settings, say): the new page slides in from the right over the old one,
//   which moves slightly to the left and gets a little darker;
// - back: exactly the other way around;
// - swiping from the left edge: the page follows your finger. Let go far (or fast) enough
//   and you go back; otherwise it springs back into place.
// Pages underneath stay mounted (hidden), so they keep their state when you return:
// selected tab, scroll position, expanded parts.
//
// pageKey: unique name of the page (its path, say), depth: how deep (0 = start page),
// children: the page itself, onBack(keyOfPreviousPage): go back (after a swipe).
export default function PageStack({ pageKey, depth, onBack, children }) {
  const [stack, setStack] = useState([{ key: pageKey, depth, el: children }]);
  const [leaving, setLeaving] = useState(null); // page that slides out when going back
  const [direction, setDirection] = useState(null); // "push" | "pop" | null
  const [swiping, setSwiping] = useState(false); // swiping from the edge (or finishing the swipe)
  const timer = useRef();
  const panes = useRef(new Map()); // key → DOM element of each pane
  const swipe = useRef(null); // data of the current swipe gesture
  const skipNextAnimation = useRef(false); // after a successful swipe the page is already gone

  const top = stack[stack.length - 1];
  const last = stack.length - 1;

  useLayoutEffect(() => {
    if (pageKey === top.key) return;
    const next = { key: pageKey, depth, el: children };
    const sameIndex = stack.findIndex((p) => p.key === pageKey);
    const withoutAnimation =
      skipNextAnimation.current || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    skipNextAnimation.current = false;

    if (sameIndex >= 0) {
      // Back to a page that is already in the stack.
      setLeaving(top);
      setStack(stack.slice(0, sameIndex + 1));
      setDirection("pop");
    } else if (depth > top.depth) {
      setLeaving(null);
      setStack([...stack, next]);
      setDirection("push");
    } else if (depth < top.depth) {
      // Back to a page that was not in the stack yet (after a direct link, say).
      setLeaving(top);
      setStack([...stack.filter((p) => p.depth < depth), next]);
      setDirection("pop");
    } else {
      // Same level: just switch.
      setLeaving(null);
      setStack([...stack.slice(0, -1), next]);
      setDirection(null);
    }
    if (withoutAnimation) {
      setDirection(null);
      setLeaving(null);
    }
    // This ends any swipe gesture: everything back to its normal position.
    swipe.current = null;
    setSwiping(false);
    for (const el of panes.current.values()) applyPosition(el, null);

    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setLeaving(null);
      setDirection(null);
    }, DURATION);
  }, [pageKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => () => clearTimeout(timer.current), []);

  // ---- Swiping from the left edge ----

  const canSwipe = stack.length > 1 && !direction && !leaving;

  const begin = (e) => {
    if (!canSwipe || swipe.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    const width = e.currentTarget.parentElement.offsetWidth;
    try {
      e.currentTarget.setPointerCapture(e.pointerId); // the finger stays ours, also outside the strip
    } catch {
      /* no real pointer (simulated, say): continue without */
    }
    swipe.current = { id: e.pointerId, startX: e.clientX, x: e.clientX, t: e.timeStamp, v: 0, width, busy: false };
  };

  const move = (e) => {
    const g = swipe.current;
    if (!g || g.id !== e.pointerId || g.done) return;
    const dx = Math.max(0, e.clientX - g.startX);
    if (!g.busy) {
      if (dx < 6) return; // still a tap, not a swipe
      g.busy = true;
      setSwiping(true);
    }
    const dt = e.timeStamp - g.t;
    if (dt > 0) g.v = 0.7 * ((e.clientX - g.x) / dt) + 0.3 * g.v; // px per ms, smoothed
    g.x = e.clientX;
    g.t = e.timeStamp;
    show(dx / g.width, false);
  };

  const end = (e) => {
    const g = swipe.current;
    if (!g || g.id !== e.pointerId || g.done) return;
    if (!g.busy) {
      swipe.current = null;
      return;
    }
    g.done = true;
    const p = Math.max(0, g.x - g.startX) / g.width;
    const back = e.type !== "pointercancel" && (p > 0.4 || (g.v > 0.35 && p > 0.05)) && g.v > -0.2;
    show(back ? 1 : 0, true);
    setTimeout(() => {
      if (swipe.current !== g) return;
      if (back) {
        // The page has already slid away: the address change need not animate again.
        skipNextAnimation.current = true;
        onBack?.(stack[last - 1].key);
        // Safety net: if the address did not change after all, put the page back.
        setTimeout(() => {
          if (swipe.current !== g) return;
          skipNextAnimation.current = false;
          swipe.current = null;
          setSwiping(false);
          for (const el of panes.current.values()) applyPosition(el, null);
        }, 1500);
      } else {
        swipe.current = null;
        setSwiping(false);
        for (const el of panes.current.values()) applyPosition(el, null);
      }
    }, RELEASE_DURATION);
  };

  // p = how far the top page has slid away (0 = in place, 1 = completely gone).
  function show(p, animate) {
    const topEl = panes.current.get(stack[last].key);
    const belowEl = panes.current.get(stack[last - 1].key);
    applyPosition(topEl, { x: `${p * 100}%`, animate });
    applyPosition(belowEl, { x: `${-(1 - p) * PARALLAX * 100}%`, dim: (1 - p) * DIM, animate });
  }

  const classFor = (i) => {
    if (swiping && i === last) return "is-top is-dragging";
    if (swiping && i === last - 1) return "is-peeking";
    if (i === last) return direction === "push" ? "is-entering" : direction === "pop" ? "is-revealed" : "is-top";
    if (i === last - 1 && direction === "push") return "is-covered";
    return "is-hidden";
  };

  return (
    <div className="page-stack">
      {stack.map((p, i) => (
        <div
          key={p.key}
          ref={(el) => (el ? panes.current.set(p.key, el) : panes.current.delete(p.key))}
          className={`page-stack-item ${classFor(i)}`}
          aria-hidden={i !== last || undefined}
          inert={i !== last ? "" : undefined}
        >
          {/* The top page always gets the newest element; the others stay as they were.
              Note: right after an address change (before the stack is updated) `children` already
              belongs to the new page; the old pane must not draw it, or its state is lost. */}
          {i === last && p.key === pageKey ? children : p.el}
          {/* Narrow strip along the left edge for swiping back (only if there is something to go back to). */}
          {i === last && canSwipe && (
            <div
              className="page-stack-edge"
              aria-hidden
              onPointerDown={begin}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
            />
          )}
        </div>
      ))}
      {/* Same key as when it was on top: React keeps the page (and its scroll position). */}
      {leaving && (
        <div key={leaving.key} className="page-stack-item is-leaving" aria-hidden inert="">
          {leaving.el}
        </div>
      )}
    </div>
  );
}

// Sets the position (and darkness) of a pane during the swipe; null = back to what the CSS says.
function applyPosition(el, position) {
  if (!el) return;
  if (!position) {
    el.style.transform = "";
    el.style.transition = "";
    el.style.removeProperty("--dim");
    el.style.removeProperty("--dim-duration");
    return;
  }
  el.style.setProperty("--dim-duration", position.animate ? `${RELEASE_DURATION}ms` : "0ms");
  el.style.transition = position.animate ? `transform ${RELEASE_DURATION}ms cubic-bezier(0.32, 0.72, 0, 1)` : "none";
  el.style.transform = `translateX(${position.x})`;
  if (position.dim !== undefined) el.style.setProperty("--dim", position.dim);
}
