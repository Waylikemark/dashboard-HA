import { useRef } from "react";

const INTERVAL = 250; // ms

// Send along while dragging, at most four times per second, so a lamp dims with your finger.
// send(v): immediately if it has been a while, otherwise the last value a little later. stop(): send nothing more.
export function useLiveSend(fn) {
  const s = useRef({ time: 0, timer: null });
  const stop = () => clearTimeout(s.current.timer);
  const send = (v) => {
    stop();
    const run = () => {
      s.current.time = Date.now();
      fn?.(v);
    };
    const wait = INTERVAL - (Date.now() - s.current.time);
    if (wait <= 0) run();
    else s.current.timer = setTimeout(run, wait);
  };
  return { send, stop };
}
