export const SPEECH_SAMPLE_RATE = 16_000;

export async function resampleMono(audio: Float32Array, sampleRate: number): Promise<Float32Array> {
  if (audio.length === 0 || sampleRate === SPEECH_SAMPLE_RATE) return audio;
  const size = Math.max(1, Math.round(audio.length * SPEECH_SAMPLE_RATE / sampleRate));
  const context = new OfflineAudioContext(1, size, SPEECH_SAMPLE_RATE);
  const source = context.createBufferSource();
  source.buffer = context.createBuffer(1, audio.length, sampleRate);
  source.buffer.copyToChannel(new Float32Array(audio), 0);
  source.connect(context.destination);
  source.start();
  return (await context.startRendering()).getChannelData(0);
}
