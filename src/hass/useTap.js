import { useEffect, useRef } from "react";

const HOLD_MS = 450; // ms
const DOUBLE_TAP_MS = 260;

function clearSelection() {
  try {
    window.getSelection?.()?.removeAllRanges();
  } catch (e) {
    // no selection to clear
  }
}

// Short tap, hold and double tap on one element. A right click counts as a hold.
// If your finger moves (scrolling, swiping), nothing happens.
// icon: another action for a tap on the icon (or on the cover art of a media player). doubleTap: only then does a single tap wait for a moment.
export function useTap(onTap, onHold, { icon, doubleTap } = {}) {
  const s = useRef({});
  const stop = () => clearTimeout(s.current.timer);
  useEffect(() => () => {
    clearTimeout(s.current.timer);
    clearTimeout(s.current.wait);
  }, []);
  return {
    onPointerDown: (ev) => {
      stop();
      if (ev.button) return;
      s.current = {
        ...s.current, x: ev.clientX, y: ev.clientY, held: false,
        timer: setTimeout(() => {
          s.current.held = true;
          clearSelection(); // the hold opens something under your finger: do not let the same press select text there
          onHold?.();
        }, HOLD_MS),
      };
    },
    onPointerMove: (ev) => {
      if (Math.hypot(ev.clientX - s.current.x, ev.clientY - s.current.y) > 10) stop();
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
    onContextMenu: (ev) => {
      ev.preventDefault();
      stop();
      if (!s.current.held) onHold?.();
      s.current.held = false;
    },
    onClick: (ev) => {
      stop();
      if (s.current.held) return void (s.current.held = false);
      const action = (icon && ev?.target?.closest?.(".tile-icon, .tile-art") && icon) || onTap;
      if (!doubleTap) return action?.();
      if (s.current.wait) {
        clearTimeout(s.current.wait);
        s.current.wait = null;
        return doubleTap();
      }
      s.current.wait = setTimeout(() => {
        s.current.wait = null;
        action?.();
      }, DOUBLE_TAP_MS);
    },
  };
}
