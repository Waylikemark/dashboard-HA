import { useState } from "react";

// For sliders and dials: the value under your finger while dragging, then back to
// the value that comes in. What you have requested but is not confirmed yet is in
// entity._requested (see requested.js); components show that separately.
export function useLiveValue(value) {
  const [live, setLive] = useState(null);
  return { shown: live ?? value, dragging: live !== null, setLive, stop: () => setLive(null) };
}
