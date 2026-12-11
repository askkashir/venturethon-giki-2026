import { SPEECH_SAMPLE_RATE } from "./speech/audio";
import type { Sample } from "./types";

export const SAMPLES: Sample[] = [
  { id: "01", label: "Sold 3 suits for 4,500", audioUrl: "/samples/01.wav", expectedText: "تین سود بیچے پینتالیس سو کے" },
  { id: "04", label: "Paid rent 15,000", audioUrl: "/samples/04.wav", expectedText: "دکان کا کرایہ دیا پندرہ ہزار" },
  { id: "08", label: "Paid electricity bill 2,300", audioUrl: "/samples/08.wav", expectedText: "بجلی کا bill دیا دو ہزار تین سو" },
];

/** Decodes a sample clip to 16 kHz mono samples for transcribe(). */
export async function loadSampleAudio(sample: Sample): Promise<Float32Array> {
  const response = await fetch(sample.audioUrl);
  if (!response.ok) throw new Error(`Could not load demo audio (HTTP ${response.status}).`);
  const decoder = new OfflineAudioContext(1, 1, SPEECH_SAMPLE_RATE);
  const decoded = await decoder.decodeAudioData(await response.arrayBuffer());
  const mono = decoded.getChannelData(0).slice();
  for (let channel = 1; channel < decoded.numberOfChannels; channel++) {
    const data = decoded.getChannelData(channel);
    for (let i = 0; i < mono.length; i++) mono[i] += data[i];
  }
  if (decoded.numberOfChannels > 1) {
    for (let i = 0; i < mono.length; i++) mono[i] /= decoded.numberOfChannels;
  }
  return mono;
}
