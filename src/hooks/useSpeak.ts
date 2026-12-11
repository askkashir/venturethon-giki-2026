"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { StringKey } from "@/content/strings";
import { getModelState, isModelReady, loadModel, subscribeModelState, transcribe } from "@/lib/speech/engine";
import { startRecording, stopRecording, subscribeLevel } from "@/lib/speech/recorder";
import type { ModelLoadState } from "@/lib/types";

export type SpeakPhase =
  | { phase: "idle" }
  | { phase: "preparing" } // model downloading or warming up
  | { phase: "listening" }
  | { phase: "thinking" }
  | { phase: "notice"; key: StringKey }; // short hint or friendly error

/** Holds shorter than this are treated as a tap, not speech. */
const MIN_HOLD_MS = 450;

/**
 * Hold-to-speak state machine. Press starts the mic (loading the model on first use),
 * release stops it, transcribes on the device and hands the text to onText.
 * onMicDenied fires when the browser refuses the microphone, so the UI can offer typing.
 */
export function useSpeak(onText: (text: string) => void, onMicDenied: () => void) {
  const [state, setState] = useState<SpeakPhase>({ phase: "idle" });
  const [model, setModel] = useState<ModelLoadState>(() => getModelState());
  const [level, setLevel] = useState(0);
  const holding = useRef(false);
  const startedAt = useRef(0);
  const phaseRef = useRef<SpeakPhase["phase"]>("idle");
  const set = (s: SpeakPhase) => {
    phaseRef.current = s.phase;
    setState(s);
  };

  useEffect(() => subscribeModelState(setModel), []);
  useEffect(() => subscribeLevel(setLevel), []);

  const begin = useCallback(async () => {
    try {
      await startRecording();
      // Released while the mic permission prompt was open: drop this capture.
      if (!holding.current) {
        await stopRecording().catch(() => undefined);
        set({ phase: "notice", key: "holdHint" });
        return;
      }
      startedAt.current = performance.now();
      set({ phase: "listening" });
    } catch (err) {
      set({ phase: "idle" });
      if (err instanceof Error && err.name === "NotAllowedError") onMicDenied();
      else set({ phase: "notice", key: "somethingWrong" });
    }
  }, [onMicDenied]);

  const press = useCallback(() => {
    if (phaseRef.current === "thinking" || phaseRef.current === "listening") return;
    holding.current = true;
    if (isModelReady()) {
      void begin();
      return;
    }
    set({ phase: "preparing" });
    loadModel()
      .then(() => {
        if (holding.current) void begin();
        else set({ phase: "notice", key: "voiceReadySoon" });
      })
      .catch(() => set({ phase: "notice", key: "somethingWrong" }));
  }, [begin]);

  const release = useCallback(async () => {
    holding.current = false;
    if (phaseRef.current !== "listening") return;
    const held = performance.now() - startedAt.current;
    set({ phase: "thinking" });
    try {
      const audio = await stopRecording();
      if (held < MIN_HOLD_MS) {
        set({ phase: "notice", key: "holdHint" });
        return;
      }
      const { text } = await transcribe(audio);
      if (!text.trim()) {
        set({ phase: "notice", key: "didNotCatch" });
        return;
      }
      set({ phase: "idle" });
      onText(text.trim());
    } catch {
      set({ phase: "notice", key: "somethingWrong" });
    }
  }, [onText]);

  // Notices fade back to idle on their own.
  useEffect(() => {
    if (state.phase !== "notice") return;
    const id = setTimeout(() => set({ phase: "idle" }), 3500);
    return () => clearTimeout(id);
  }, [state]);

  return { state, model, level, press, release };
}
