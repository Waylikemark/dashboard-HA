// Round values for the labels along a graph.
const HOUR = 3600_000;

// Round numbers between lo and hi, about `count` of them: [{ v, text }]. All with the same number of decimals.
export function valueTicks(lo, hi, count = 4) {
  if (!(hi > lo)) return [];
  const rough = (hi - lo) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough);
  const decimals = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const format = new Intl.NumberFormat("nl-NL", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const out = [];
  for (let i = Math.ceil(lo / step - 1e-9); i * step <= hi + step * 1e-9; i++) {
    const v = Number((i * step).toFixed(decimals));
    out.push({ v, text: format.format(v === 0 ? 0 : v) });
  }
  return out;
}

// Short units go behind the number; a long one would leave no room for the graph.
export const unitSuffix = (unit) => (!unit ? "" : /^°[CF]$/.test(unit) ? "°" : unit === "%" ? "%" : unit.length <= 4 ? ` ${unit}` : "");

// Round moments between start and end, on the clock of this device: [{ t, text }]. Every two hours, every six hours, or the days.
export function timeTicks(start, end) {
  const hours = (end - start) / HOUR;
  const step = hours <= 8 ? 2 : hours <= 14 ? 3 : hours <= 30 ? 6 : 24;
  const d = new Date(start);
  d.setHours(0, 0, 0, 0);
  const out = [];
  while (d.getTime() <= end) {
    const t = d.getTime();
    if (t >= start) out.push({ t, text: step === 24 ? d.toLocaleDateString("nl-NL", { weekday: "short" }) : d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" }) });
    if (step === 24) d.setDate(d.getDate() + 1);
    else d.setHours(d.getHours() + step);
    if (d.getTime() <= t) break; // never loop forever around a clock change
  }
  return out;
}
