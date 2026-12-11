// STUB (Claude): fakes a recording so the UI flow works without a mic.
// Codex replaces with getUserMedia + AudioContext, resampled to 16 kHz mono Float32Array.
// Keep signatures. startRecording must throw an Error with name "NotAllowedError" when the
// mic is refused, so the UI can show "Type instead".

let recording = false;
const levelListeners = new Set<(level: number) => void>();
let timer: ReturnType<typeof setInterval> | null = null;

export async function startRecording(): Promise<void> {
  recording = true;
  timer = setInterval(() => levelListeners.forEach((cb) => cb(Math.random())), 80);
}

/** Stops and returns 16 kHz mono samples. */
export async function stopRecording(): Promise<Float32Array> {
  recording = false;
  if (timer) clearInterval(timer);
  timer = null;
  levelListeners.forEach((cb) => cb(0));
  return new Float32Array(16000);
}

export function isRecording(): boolean {
  return recording;
}

/** Live input level 0..1 while recording, for the listening animation. Returns unsubscribe. */
export function subscribeLevel(cb: (level: number) => void): () => void {
  levelListeners.add(cb);
  return () => levelListeners.delete(cb);
}
