import { useEffect, useRef } from "react";

// Safari (and so the iPhone app) sometimes keeps showing the OLD backdrop in glass (backdrop-filter) when the color behind it changes,
// until something repaints the glass, for example your next tap. While the color changes we therefore make a tiny change to
// the blur of every glass surface, every frame (see `[data-glass-refresh]` in Glass.css). That makes the browser redraw the backdrop each frame,
// so the glass also follows the color while it fades. Nothing visible changes: the blur changes by a quarter pixel.
//
// ref: element that contains the glass. trigger: when it changes (after the first render), the refresh runs for `ms`.
export function useGlassRefresh(ref, trigger, ms = 1300) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = ref.current;
    if (!el) return;
    const start = performance.now();
    let frame;
    let on = false;
    const tick = (now) => {
      on = !on;
      el.toggleAttribute("data-glass-refresh", on);
      if (now - start < ms) frame = requestAnimationFrame(tick);
      else el.removeAttribute("data-glass-refresh");
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.removeAttribute("data-glass-refresh");
    };
  }, [trigger]); // eslint-disable-line react-hooks/exhaustive-deps
}
