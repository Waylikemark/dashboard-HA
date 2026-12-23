// Loader for calm-dashboard: always loads the latest version (see vite.config.js).
const folder = new URL(".", import.meta.url);
const remember = (value) => {
  try {
    if (value) localStorage.setItem("calm-dashboard-version", value);
    return localStorage.getItem("calm-dashboard-version");
  } catch (e) {
    return null;
  }
};
let version = remember() || "0";
try {
  // Wait 3 seconds at most; otherwise use the last known version (from the browser cache).
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 3000);
  const response = await fetch(new URL("calm-dashboard-version.txt?t=" + Date.now(), folder), {
    cache: "no-store",
    signal: stop.signal,
  });
  clearTimeout(timer);
  if (response.ok) {
    version = (await response.text()).trim();
    remember(version);
  }
} catch (e) {
  // No (quick) answer: use the last known version.
}
await import(new URL("calm-dashboard-app-" + version + ".js", folder).href);
