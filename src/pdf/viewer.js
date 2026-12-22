// The pdf library (pdf.js of Mozilla, Apache 2.0). It is large, so it is a file of its own (vite.pdf.config.js) that is only loaded when
// you open a pdf (load.js). "legacy": also for browsers that are a few years old, such as those on wall tablets.
import { getDocument, PDFWorker } from "pdfjs-dist/legacy/build/pdf.min.mjs";
import Worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker&inline";

// bytes: Uint8Array. Returns { document, close }.
export async function openPdf(bytes) {
  const port = new Worker();
  const worker = PDFWorker.create({ port });
  const task = getDocument({ data: bytes, worker });
  const close = () => {
    task.destroy().catch(() => {});
    worker.destroy();
    port.terminate();
  };
  try {
    return { document: await task.promise, close };
  } catch (error) {
    close();
    throw error;
  }
}
