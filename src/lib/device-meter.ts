// STUB (Claude). Codex fills real values: model size from the files it downloaded, heap from
// performance.memory (Chrome) or null, timings recorded by engine and parser, offlineReady
// from the service worker. Never invent a number; unknown = null.
import type { DeviceStats } from "./types";

const timings: { transcribe: number | null; parse: number | null } = { transcribe: null, parse: null };

export function recordTiming(kind: "transcribe" | "parse", ms: number): void {
  timings[kind] = Math.round(ms);
}

export function getDeviceStats(): DeviceStats {
  return {
    modelName: null,
    modelMB: null,
    modelCached: false,
    heapMB: null,
    lastTranscribeMs: timings.transcribe,
    lastParseMs: timings.parse,
    online: typeof navigator === "undefined" ? true : navigator.onLine,
    offlineReady: false,
  };
}
