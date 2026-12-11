import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class MicrophoneTrack extends EventTarget {
  stop = vi.fn();
}

let track: MicrophoneTrack;
let node: CaptureNode;
let flush = true;
let tail = new Float32Array(0);
const closeContext = vi.fn(async () => {});

class CaptureNode {
  onprocessorerror: (() => void) | null = null;
  port = {
    onmessage: null as ((event: { data: Float32Array | "stopped" }) => void) | null,
    postMessage: vi.fn(() => {
      if (!flush) return;
      queueMicrotask(() => {
        if (tail.length) this.receive(tail);
        this.port.onmessage?.({ data: "stopped" });
      });
    }),
    close: vi.fn(),
  };
  disconnect = vi.fn();
  constructor() { node = this; }
  connect(target: unknown) { return target; }
  receive(data: Float32Array) { this.port.onmessage?.({ data }); }
}

beforeEach(() => {
  vi.resetModules();
  track = new MicrophoneTrack();
  flush = true;
  tail = new Float32Array(0);
  closeContext.mockClear();
  vi.stubGlobal("navigator", {
    mediaDevices: { getUserMedia: vi.fn(async () => ({ getTracks: () => [track], getAudioTracks: () => [track] })) },
  });
  vi.stubGlobal("AudioContext", class {
    state = "running";
    sampleRate = 16_000;
    destination = {};
    audioWorklet = { addModule: vi.fn(async () => {}) };
    resume = vi.fn(async () => {});
    close = closeContext;
    createMediaStreamSource() { return { connect: (target: unknown) => target }; }
    createGain() { return { gain: { value: 1 }, connect: vi.fn() }; }
  });
  vi.stubGlobal("AudioWorkletNode", CaptureNode);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("microphone capture integrity", () => {
  it("keeps the final partial chunk before acknowledging stop", async () => {
    const recorder = await import("../src/lib/speech/recorder");
    await recorder.startRecording();
    node.receive(Float32Array.of(0.1, 0.2));
    tail = Float32Array.of(0.3);
    const audio = await recorder.stopRecording();
    expect(audio).toEqual(Float32Array.of(0.1, 0.2, 0.3));
    expect(track.stop).toHaveBeenCalledOnce();
    expect(closeContext).toHaveBeenCalledOnce();
    expect(recorder.isRecording()).toBe(false);
  });

  it("rejects incomplete audio if the worklet never flushes", async () => {
    vi.useFakeTimers();
    const recorder = await import("../src/lib/speech/recorder");
    await recorder.startRecording();
    node.receive(Float32Array.of(0.1, 0.2));
    flush = false;
    const result = expect(recorder.stopRecording()).rejects.toThrow(/incomplete|finish/i);
    await vi.advanceTimersByTimeAsync(500);
    await result;
    expect(track.stop).toHaveBeenCalledOnce();
    expect(closeContext).toHaveBeenCalledOnce();
    expect(recorder.isRecording()).toBe(false);
  });

  it("rejects a capture interrupted by loss of the microphone", async () => {
    const recorder = await import("../src/lib/speech/recorder");
    await recorder.startRecording();
    node.receive(Float32Array.of(0.1, 0.2));
    track.dispatchEvent(new Event("ended"));
    await expect(recorder.stopRecording()).rejects.toThrow(/microphone.*(ended|stopped|interrupted)/i);
    expect(track.stop).toHaveBeenCalledOnce();
    expect(closeContext).toHaveBeenCalledOnce();
  });

  it("releases the microphone when the audio processor fails", async () => {
    const recorder = await import("../src/lib/speech/recorder");
    await recorder.startRecording();
    node.onprocessorerror?.();
    await expect(recorder.stopRecording()).rejects.toThrow(/unexpectedly/);
    expect(track.stop).toHaveBeenCalledOnce();
    expect(closeContext).toHaveBeenCalledOnce();
  });
});
