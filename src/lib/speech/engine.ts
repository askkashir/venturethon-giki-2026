// STUB (Claude): pretends to load a model and returns a fixed transcript.
// Codex replaces with the on-device model (see docs/spike-offline-speech.md) running in a
// Web Worker (src/lib/speech/speech.worker.ts), files served from our own origin so it works
// offline. Keep signatures. transcribe must also call recordTiming("transcribe", ms).
import type { ModelLoadState, TranscribeResult } from "../types";

let state: ModelLoadState = { status: "idle" };
const listeners = new Set<(s: ModelLoadState) => void>();
const set = (s: ModelLoadState) => {
  state = s;
  listeners.forEach((cb) => cb(s));
};

/** Starts loading once; later calls return the same promise. */
let loading: Promise<void> | null = null;
export function loadModel(): Promise<void> {
  loading ??= (async () => {
    set({ status: "downloading", loadedMB: 0, totalMB: 32 });
    await new Promise((r) => setTimeout(r, 400));
    set({ status: "ready" });
  })();
  return loading;
}

export function getModelState(): ModelLoadState {
  return state;
}

export function subscribeModelState(cb: (s: ModelLoadState) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function isModelReady(): boolean {
  return state.status === "ready";
}

export async function transcribe(audio: Float32Array): Promise<TranscribeResult> {
  void audio;
  return { text: "تین سوٹ بیچے، پینتالیس سو کے", ms: 0 };
}
