// Bundles the speech worker into one plain file in public/workers/.
// Turbopack's own worker chunks fail to load on the static export (their
// chunk paths miss the /_next/ prefix), so the worker is built here instead.
// onnxruntime-web is not bundled: it is loaded from public/models/ort/, where the
// bundler would otherwise inline the 20 MB WebAssembly binary as base64.
import { build } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const ORT_URL = "/models/ort/ort.wasm.bundle.min.mjs";

await build({
  root,
  logLevel: "warn",
  configFile: false,
  publicDir: false,
  resolve: { alias: { "onnxruntime-web/wasm": ORT_URL } },
  build: {
    outDir: "public/workers",
    emptyOutDir: false,
    minify: true,
    lib: {
      entry: "src/lib/speech/speech.worker.ts",
      formats: ["es"],
      fileName: () => "speech.worker.js",
    },
    rolldownOptions: { external: [ORT_URL] },
  },
});
