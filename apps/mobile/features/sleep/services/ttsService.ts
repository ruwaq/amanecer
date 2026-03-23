import * as Speech from "expo-speech";

// ── Types ──────────────────────────────────────────────
type Voice = {
  identifier: string;
  name: string;
  language: string;
};

// ── Public API ─────────────────────────────────────────

/**
 * Speak an affirmation text using device TTS in Spanish.
 */
async function speakAffirmation(text: string): Promise<void> {
  try {
    // Stop any ongoing speech first
    await stopSpeaking();

    const voices = await getSpanishVoices();
    const voiceId = voices[0]?.identifier;

    Speech.speak(text, {
      language: "es",
      voice: voiceId,
      rate: 0.85,
      pitch: 1.0,
      volume: 1.0,
    });
  } catch {
    // TTS may not be available on all devices — silent failure
  }
}

/**
 * Stop any ongoing TTS speech.
 */
async function stopSpeaking(): Promise<void> {
  try {
    Speech.stop();
  } catch {
    // Best-effort cleanup
  }
}

/**
 * Get available Spanish voices on the device.
 */
async function getSpanishVoices(): Promise<Voice[]> {
  try {
    const allVoices = await Speech.getAvailableVoicesAsync();
    return allVoices
      .filter(
        (v) =>
          v.language.startsWith("es") ||
          v.language.startsWith("spa"),
      )
      .map((v) => ({
        identifier: v.identifier,
        name: v.name,
        language: v.language,
      }));
  } catch {
    return [];
  }
}

/**
 * Check if TTS is currently speaking.
 */
async function isSpeaking(): Promise<boolean> {
  try {
    return await Speech.isSpeakingAsync();
  } catch {
    return false;
  }
}

export const ttsService = {
  speakAffirmation,
  stopSpeaking,
  getSpanishVoices,
  isSpeaking,
};
