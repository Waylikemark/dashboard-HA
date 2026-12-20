import { useEffect, useState } from "react";

// The current time, updated every `ms` milliseconds.
export function useNow(ms = 30_000) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function greetingFor(date) {
  const hour = date.getHours();
  return hour < 6 ? "Goedenacht" : hour < 12 ? "Goedemorgen" : hour < 18 ? "Goedemiddag" : "Goedenavond";
}

export const dateText = (d, options = { weekday: "long", day: "numeric", month: "long" }) =>
  d.toLocaleDateString("nl-NL", options);

export const timeText = (d) => d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
