/** Requires an offline Urdu voice. Returns true when the browser queues the response. */
export function speakPosResponse(text: string, lang: "ur" | "en"): boolean {
  const response = text.trim();
  if (!response || typeof window === "undefined" || typeof window.SpeechSynthesisUtterance !== "function") {
    return false;
  }

  try {
    const synthesis = window.speechSynthesis;
    const localVoices = synthesis.getVoices().filter((voice) => voice.localService);
    const urduVoices = localVoices.filter((voice) => voice.lang.toLowerCase().split("-")[0] === "ur");
    if (!urduVoices.length) return false;

    const voices = lang === "ur" ? urduVoices : localVoices.filter((voice) =>
      voice.lang.toLowerCase().split("-")[0] === "en",
    );
    const preferredLocale = lang === "ur" ? "ur-pk" : window.navigator.language.toLowerCase();
    const voice = voices.find((candidate) => candidate.lang.toLowerCase() === preferredLocale)
      ?? voices.find((candidate) => candidate.default)
      ?? voices[0];
    if (!voice) return false;

    const utterance = new window.SpeechSynthesisUtterance(response);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    synthesis.cancel();
    synthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopPosSpeech(): void {
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}
