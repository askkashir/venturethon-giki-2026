import type { ModelLoadState, TranscribeResult } from "../types";

export type SpeechRequest =
  | { id: number; kind: "load" }
  | { id: number; kind: "transcribe"; audio: Float32Array };

export type SpeechResponse =
  | { id: number; kind: "state"; state: ModelLoadState }
  | { id: number; kind: "loaded"; bytes: number }
  | { id: number; kind: "transcribed"; result: TranscribeResult }
  | { id: number; kind: "error"; message: string };
