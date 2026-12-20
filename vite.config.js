import { createHash } from "node:crypto";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Builds three files into dist/. Copy all three to /config/www/ in Home Assistant:
//   calm-dashboard.js                small loader (the file you name in configuration.yaml)
//   calm-dashboard-app-<version>.js  the dashboard itself
//   calm-dashboard-version.txt       version number of the dashboard
//
// Why a loader? Home Assistant lets browsers and the app keep files from /local for 31 days.
// The loader never changes; it requests the (tiny) version number every time and then loads the
// right version of the dashboard. Updating = replacing files, without restarting Home Assistant.
const LOADER = `// Loader for calm-dashboard: always loads the latest version (see vite.config.js).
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
`;

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

function loader() {
  return {
    name: "calm-dashboard-loader",
    apply: "build",
    writeBundle(options) {
      const folder = options.dir ?? "dist";
      const unversioned = join(folder, "calm-dashboard-app.js");
      const hash = createHash("sha256").update(readFileSync(unversioned)).digest("hex").slice(0, 8);
      const version = `${pkg.version}-${hash}`; // different content = always a different file name
      renameSync(unversioned, join(folder, `calm-dashboard-app-${version}.js`));
      writeFileSync(join(folder, "calm-dashboard-version.txt"), version + "\n");
      writeFileSync(join(folder, "calm-dashboard.js"), LOADER);
    },
  };
}

export default defineConfig({
  plugins: [react(), loader()],
  define: { __VERSION__: JSON.stringify(pkg.version), "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    lib: {
      entry: "src/panel.jsx",
      formats: ["es"],
      fileName: () => "calm-dashboard-app.js",
    },
  },
});
