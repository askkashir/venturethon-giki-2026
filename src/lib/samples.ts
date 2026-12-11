// STUB (Claude). Codex adds real clips in public/samples/ (short WAV, 16 kHz mono) and fills
// expectedText with what the model really outputs for each clip. The UI labels them as demo.
import type { Sample } from "./types";

export const SAMPLES: Sample[] = [
  { id: "01", label: "Sold 3 suits for 4,500", audioUrl: "/samples/01.wav", expectedText: "تین سوٹ بیچے، پینتالیس سو کے" },
  { id: "05", label: "Gave Ahmed 2,500 on credit", audioUrl: "/samples/05.wav", expectedText: "احمد کو ڈھائی ہزار ادھار دیے" },
  { id: "04", label: "Paid rent 15,000", audioUrl: "/samples/04.wav", expectedText: "دکان کا کرایہ پندرہ ہزار دیا" },
];

/** Decodes a sample clip to 16 kHz mono samples for transcribe(). */
export async function loadSampleAudio(sample: Sample): Promise<Float32Array> {
  void sample;
  return new Float32Array(16000);
}
