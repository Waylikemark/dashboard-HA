// The documents of the stewards, from the attributes of "fia_documents".
const KINDS = [
  [/^infringement\b/i, "Overtreding", "red"], [/^summons\b/i, "Oproep", "orange"], [/^decision\b/i, "Beslissing", "blue"], [/^offence\b/i, "Overtreding", "red"],
];
const HOSTS = ["fia.com", "www.fia.com"];

// Only documents of the FIA itself are opened inside the dashboard.
export function safeUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && HOSTS.includes(u.hostname) && /\.pdf$/i.test(u.pathname) ? u.href : null;
  } catch {
    return null;
  }
}

// "Doc 64 - Decision - Car 31 - Causing a collision" -> number 64, kind Beslissing, title "Car 31 - Causing a collision"
export function parseDocument({ name, url, published }) {
  const text = String(name ?? "").trim();
  const [, number, rest] = /^doc(?:ument)?\.?\s*(?:no\.?\s*)?(\d+)\s*[-–:]\s*(.+)$/i.exec(text) ?? [null, null, text];
  const [re, kind, color] = KINDS.find(([r]) => r.test(rest)) ?? [];
  const title = (re ? rest.replace(re, "").replace(/^\s*[-–:]\s*/, "") : rest) || rest;
  const date = published ? new Date(published) : null;
  return { id: url, url: safeUrl(url), number: number ? Number(number) : null, kind: kind ?? null, color: color ?? "gray", title, date: date && !isNaN(date) ? date : null };
}

// Newest first; without a time the number decides.
export const documentsOf = (data) =>
  (Array.isArray(data?.documents) ? data.documents : [])
    .filter((x) => x && typeof x === "object" && x.url)
    .map(parseDocument)
    .sort((a, b) => (a.date && b.date ? b.date - a.date : 0) || (b.number ?? 0) - (a.number ?? 0));
