import * as ort from "onnxruntime-web/wasm";
import type { ModelLoadState } from "../types";
import type { SpeechRequest, SpeechResponse } from "./protocol";
import { createShruti } from "./vendor/shruti.mjs";

const modelBase = "/models/shruti-ur/";
const wasmBase = "/models/ort/ort-wasm-simd-threaded";
const modelBytes = 32_289_205;
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(navigator.hardwareConcurrency || 1, 4) : 1;
ort.env.wasm.wasmPaths = { mjs: `${wasmBase}.mjs`, wasm: `${wasmBase}.wasm` };
ort.env.wasm.proxy = false;

let downloadedBytes = 0;
let model: Awaited<ReturnType<typeof createShruti>> | undefined;

async function download(url: string, onBytes: (bytes: number) => void): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error(`Could not download ${url} (HTTP ${response.status})`);
  const stream = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      onBytes(chunk.byteLength);
      controller.enqueue(chunk);
    },
  }));
  return new Response(stream, { headers: response.headers });
}

function send(message: SpeechResponse): void {
  self.postMessage(message);
}

async function load(report: (state: ModelLoadState) => void): Promise<void> {
  if (model) return;
  let loaded = 0;
  const onBytes = (bytes: number) => {
    loaded += bytes;
    downloadedBytes = loaded;
    if (loaded >= modelBytes) report({ status: "loading" });
    else report({ status: "downloading", loadedMB: loaded / 1_000_000, totalMB: modelBytes / 1_000_000 });
  };
  model = await createShruti({
    ort,
    language: "urdu",
    baseUrl: modelBase,
    fetchFn: (path) => download(path, onBytes),
  });
}

let pending = Promise.resolve();

self.addEventListener("message", ({ data }: MessageEvent<SpeechRequest>) => {
  pending = pending.then(async () => {
    const { id } = data;
    try {
      if (data.kind === "load") {
        await load((state) => send({ id, kind: "state", state }));
        send({ id, kind: "loaded", bytes: downloadedBytes });
        return;
      }

      if (!model) throw new Error("The speech model is still loading.");
      const started = performance.now();
      const { text } = await model.transcribe(data.audio, { language: "urdu" });
      send({ id, kind: "transcribed", result: { text, ms: performance.now() - started } });
    } catch (error) {
      send({ id, kind: "error", message: error instanceof Error ? error.message : String(error) });
    }
  });
});
