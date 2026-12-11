import { resampleMono } from "./audio";

/**
 * Longest recording kept, in seconds. A real shop sentence takes under 10 s. Security review SA-05 (Cloudflare
 * security-audit skill method, medium depth): without a cap, a forgotten mic button grows memory until the tab dies.
 * Audio past the cap is dropped; the first 30 s are still transcribed.
 */
const MAX_RECORDING_SECONDS = 30;

interface Recording {
  context: AudioContext;
  stream: MediaStream;
  node: AudioWorkletNode;
  chunks: Float32Array[];
  samples: number;
  stopped: Promise<void>;
  resolveStopped: () => void;
  lastLevel: number;
  failure: Error | null;
}

let recording: Recording | null = null;
let starting: Promise<void> | null = null;
let stopping: Promise<Float32Array> | null = null;
const levelListeners = new Set<(level: number) => void>();

function emitLevel(level: number): void {
  for (const listener of levelListeners) listener(level);
}

async function openRecording(): Promise<void> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone access is unavailable.");
  const context = new AudioContext();
  let stream: MediaStream | undefined;
  try {
    const ready = context.resume();
    // Handle a rejection while the microphone permission prompt is still open.
    void ready.catch(() => {});
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    });
    await ready;
    await context.audioWorklet.addModule(new URL("./capture.worklet.js", import.meta.url).href);
    const source = context.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(context, "ledger-capture", { channelCount: 1, channelCountMode: "explicit" });
    const muted = context.createGain();
    muted.gain.value = 0;

    let resolveStopped!: () => void;
    const stopped = new Promise<void>((resolve) => { resolveStopped = resolve; });
    const current: Recording = {
      context, stream, node, chunks: [], samples: 0, stopped, resolveStopped, lastLevel: 0, failure: null,
    };
    node.port.onmessage = ({ data }: MessageEvent<Float32Array | "stopped">) => {
      if (data === "stopped") {
        current.resolveStopped();
        return;
      }
      if (current.samples < MAX_RECORDING_SECONDS * context.sampleRate) {
        current.chunks.push(data);
        current.samples += data.length;
      }
      const now = performance.now();
      if (now - current.lastLevel < 80) return;
      let squares = 0;
      for (const value of data) squares += value * value;
      current.lastLevel = now;
      emitLevel(Math.min(1, Math.sqrt(squares / data.length) * 4));
    };
    node.onprocessorerror = () => {
      current.failure = new Error("The microphone recorder stopped unexpectedly.");
      current.resolveStopped();
    };
    for (const track of stream.getAudioTracks()) {
      track.addEventListener("ended", () => {
        current.failure = new Error("The microphone stopped before recording finished.");
        current.resolveStopped();
      }, { once: true });
    }
    source.connect(node).connect(muted).connect(context.destination);
    recording = current;
  } catch (error) {
    stream?.getTracks().forEach((track) => track.stop());
    await context.close().catch(() => {});
    if (error instanceof Error && (error.name === "NotAllowedError" || error.name === "PermissionDeniedError")) {
      const denied = new Error("Microphone permission was denied.");
      denied.name = "NotAllowedError";
      throw denied;
    }
    throw error;
  }
}

export async function startRecording(): Promise<void> {
  if (stopping) await stopping;
  if (recording) return;
  starting ??= openRecording().finally(() => { starting = null; });
  await starting;
}

async function finishRecording(): Promise<Float32Array> {
  if (starting) await starting;
  if (!recording) return new Float32Array(0);

  const current = recording;
  recording = null;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    if (current.context.state === "running") {
      current.node.port.postMessage("stop");
      await Promise.race([
        current.stopped,
        new Promise<never>((_resolve, reject) => {
          timeout = setTimeout(() => reject(new Error("The recording did not finish. Please try again.")), 500);
        }),
      ]);
    } else throw new Error("The microphone was interrupted before recording finished.");
    if (current.failure) throw current.failure;
  } finally {
    clearTimeout(timeout);
    current.stream.getTracks().forEach((track) => track.stop());
    current.node.disconnect();
    current.node.port.close();
    await current.context.close();
    emitLevel(0);
  }

  const size = current.chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const audio = new Float32Array(size);
  let offset = 0;
  for (const chunk of current.chunks) {
    audio.set(chunk, offset);
    offset += chunk.length;
  }
  return resampleMono(audio, current.context.sampleRate);
}

/** Stops and returns 16 kHz mono samples. */
export async function stopRecording(): Promise<Float32Array> {
  stopping ??= finishRecording().finally(() => { stopping = null; });
  return stopping;
}

export function isRecording(): boolean {
  return recording !== null;
}

/** Live input level 0..1 while recording, for the listening animation. Returns unsubscribe. */
export function subscribeLevel(cb: (level: number) => void): () => void {
  levelListeners.add(cb);
  return () => levelListeners.delete(cb);
}
