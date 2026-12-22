import { useEffect, useState } from "react";

const STALE = 5 * 60_000; // away longer than this: measurements were missed

// Goes up by one when a phone or tablet was asleep (or the page hidden) for so long that a graph has to be loaded again.
export function useWoke() {
  const [woke, setWoke] = useState(0);
  useEffect(() => {
    let hiddenAt = null;
    const onChange = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > STALE) setWoke((n) => n + 1);
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return woke;
}
