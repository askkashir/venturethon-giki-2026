import { getOfflineState } from "./offline";
import type { DeviceStats } from "./types";

const timings: { transcribe: number | null; parse: number | null } = { transcribe: null, parse: null };
let model: { name: string; bytes: number } | null = null;

export function recordTiming(kind: "transcribe" | "parse", ms: number): void {
  timings[kind] = Math.round(ms);
}

export function recordModel(name: string, bytes: number): void {
  model = { name, bytes };
}

export function getDeviceStats(): DeviceStats {
  const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
  const { modelCached, offlineReady } = getOfflineState();
  return {
    modelName: model?.name ?? (modelCached ? "Shruti Urdu" : null),
    modelMB: model ? model.bytes / 1_000_000 : null,
    modelCached,
    heapMB: typeof heap === "number" ? heap / 1_000_000 : null,
    lastTranscribeMs: timings.transcribe,
    lastParseMs: timings.parse,
    online: typeof navigator === "undefined" ? true : navigator.onLine,
    offlineReady,
  };
}
