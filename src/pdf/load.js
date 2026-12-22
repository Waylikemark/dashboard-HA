// Getting a pdf on the screen: the file comes through Home Assistant (a browser may not read files of another site), the library from
// its own file next to the dashboard. If one of the two is not there, this fails and the sheet falls back to what the browser can do.
const SERVICE = "calm_dashboard_pdf"; // shell_command in ha/calm_dashboard.yaml
const KEEP = 5;
const files = new Map(); // url -> Uint8Array, the last few: opening again is instant

const library = () =>
  import.meta.env.DEV ? import("./viewer.js") : import(/* @vite-ignore */ new URL(__PDF_FILE__, import.meta.url).href);

export async function fetchPdf(hass, url) {
  if (files.has(url)) return files.get(url).slice();
  const { response } = await hass.callWS({ type: "call_service", domain: "shell_command", service: SERVICE, service_data: { url }, return_response: true });
  if (response?.returncode !== 0 || !response.stdout) throw new Error(response?.stderr || "no pdf");
  const bytes = Uint8Array.from(atob(response.stdout), (c) => c.charCodeAt(0));
  files.set(url, bytes);
  if (files.size > KEEP) files.delete(files.keys().next().value);
  return bytes.slice(); // pdf.js takes the bytes for itself
}

export async function loadPdf(hass, url) {
  const [bytes, { openPdf }] = await Promise.all([fetchPdf(hass, url), library()]);
  return openPdf(bytes);
}
