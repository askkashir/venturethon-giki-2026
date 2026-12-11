import type * as Ort from "onnxruntime-web";

interface Options {
  ort: typeof Ort;
  language: string;
  baseUrl: string;
  fetchFn: (path: string) => Promise<Response>;
}

export function createShruti(options: Options): Promise<{
  transcribe(audio: Float32Array, options?: { language: string }): Promise<{ text: string }>;
}>;
