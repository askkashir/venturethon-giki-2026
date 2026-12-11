import { recordModel, recordTiming } from "../device-meter";
import { registerServiceWorker } from "../offline";
import type { ModelLoadState, TranscribeResult } from "../types";
import type { SpeechRequest, SpeechResponse } from "./protocol";

type WorkerResult = Extract<SpeechResponse, { kind: "loaded" | "transcribed" }>;
type RequestHandler = { resolve: (result: WorkerResult) => void; reject: (error: Error) => void };

let state: ModelLoadState = { status: "idle" };
let loading: Promise<void> | null = null;
let worker: Worker | null = null;
let nextId = 0;
const listeners = new Set<(state: ModelLoadState) => void>();
const requests = new Map<number, RequestHandler>();

function setState(next: ModelLoadState): void {
  state = next;
  for (const listener of listeners) listener(next);
}

function resetWorker(error: Error): void {
  worker?.terminate();
  worker = null;
  loading = null;
  for (const handler of requests.values()) handler.reject(error);
  requests.clear();
  setState({ status: "error", message: error.message });
}

function getWorker(): Worker {
  if (worker) return worker;
  const instance = new Worker(new URL("./worker-entry.mjs", import.meta.url), { type: "module" });
  instance.addEventListener("message", ({ data }: MessageEvent<SpeechResponse>) => {
    if (worker !== instance) return;
    const handler = requests.get(data.id);
    if (!handler) return;
    if (data.kind === "state") {
      setState(data.state);
      return;
    }
    requests.delete(data.id);
    if (data.kind === "error") handler.reject(new Error(data.message));
    else handler.resolve(data);
  });
  instance.addEventListener("error", (event) => {
    if (worker === instance) resetWorker(new Error(event.message || "The speech worker stopped."));
  });
  instance.addEventListener("messageerror", () => {
    if (worker === instance) resetWorker(new Error("The speech worker returned an unreadable response."));
  });
  worker = instance;
  return instance;
}

async function request(message: SpeechRequest, transfer: Transferable[] = []): Promise<WorkerResult> {
  const instance = getWorker();
  return new Promise((resolve, reject) => {
    requests.set(message.id, { resolve, reject });
    try {
      instance.postMessage(message, transfer);
    } catch (error) {
      requests.delete(message.id);
      reject(error);
    }
  });
}

/** Starts loading once; later calls return the same promise. */
export function loadModel(): Promise<void> {
  loading ??= (async () => {
    setState({ status: "downloading", loadedMB: 0, totalMB: null });
    try {
      await registerServiceWorker();
      const result = await request({ id: ++nextId, kind: "load" });
      if (result.kind !== "loaded") throw new Error("The speech model did not load.");
      recordModel("Shruti Urdu", result.bytes);
      setState({ status: "ready" });
    } catch (error) {
      resetWorker(error instanceof Error ? error : new Error(String(error)));
      throw error;
    }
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
  if (!audio.length) throw new Error("No audio was recorded.");
  await loadModel();
  const samples = new Float32Array(audio);
  const response = await request({ id: ++nextId, kind: "transcribe", audio: samples }, [samples.buffer]);
  if (response.kind !== "transcribed") throw new Error("No transcription was returned.");
  recordTiming("transcribe", response.result.ms);
  return response.result;
}
