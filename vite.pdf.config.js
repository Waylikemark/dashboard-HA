import { createHash } from "node:crypto";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { defineConfig } from "vite";

// Builds the pdf library into a file of its own, before the dashboard (npm run build). Its name contains a code of its content, so it only
// changes when the library does. calm-dashboard-files.txt tells the dashboard its name.
const NAME = "calm-dashboard-pdf.js";
export default defineConfig({
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    lib: { entry: "src/pdf/viewer.js", formats: ["es"], fileName: () => NAME },
    chunkSizeWarningLimit: 4000,
  },
  worker: { format: "es" },
  plugins: [{
    name: "calm-dashboard-pdf",
    writeBundle() {
      const hash = createHash("sha256").update(readFileSync(`dist/${NAME}`)).digest("hex").slice(0, 8);
      const versioned = NAME.replace(".js", `-${hash}.js`);
      renameSync(`dist/${NAME}`, `dist/${versioned}`);
      writeFileSync("dist/calm-dashboard-files.txt", `${versioned}\n`);
    },
  }],
});
