import { Audio, type AVPlaybackSource } from "expo-av";
import type { Sound } from "expo-av/build/Audio";

import type { Ionicons } from "@expo/vector-icons";

// ── Ambient sound catalog ──────────────────────────
export type AmbientSoundId =
  | "rain"
  | "ocean"
  | "forest"
  | "fire"
  | "wind"
  | "whitenoise";

export type AmbientSound = {
  id: AmbientSoundId;
  nameKey: string; // i18n key in sleep namespace
  icon: keyof typeof Ionicons.glyphMap;
};

const AMBIENT_SOUNDS: AmbientSound[] = [
  { id: "rain", nameKey: "rain", icon: "rainy-outline" },
  { id: "ocean", nameKey: "ocean", icon: "water-outline" },
  { id: "forest", nameKey: "forest", icon: "leaf-outline" },
  { id: "fire", nameKey: "fire", icon: "flame-outline" },
  { id: "wind", nameKey: "wind", icon: "cloudy-outline" },
  { id: "whitenoise", nameKey: "whiteNoise", icon: "radio-outline" },
];

// ── Future: map sound IDs to real audio URIs ───────
// When real audio assets are bundled, populate this map.
// e.g. { rain: require("../../../../assets/sounds/rain_loop.wav") }
const AMBIENT_SOUND_SOURCES: Partial<
  Record<AmbientSoundId, AVPlaybackSource>
> = {};

// ── Internal state ─────────────────────────────────
let currentSound: Sound | null = null;
let activeSoundId: AmbientSoundId | null = null;
let currentVolume = 0.5;

// ── Public API ─────────────────────────────────────

/**
 * Returns the full catalog of available ambient sounds.
 */
function getAvailableSounds(): AmbientSound[] {
  return AMBIENT_SOUNDS;
}

/**
 * Play an ambient sound in a loop at the given volume.
 * If a sound is already playing, it is stopped first.
 *
 * NOTE: Until real audio assets are bundled, this will
 * silently no-op for sounds without a source. The UI
 * still reflects the active state so the UX is ready.
 */
async function play(
  soundId: AmbientSoundId,
  volume = 0.5,
): Promise<void> {
  try {
    // Stop any currently playing sound
    await stop();

    const source = AMBIENT_SOUND_SOURCES[soundId];
    if (!source) {
      // No audio asset yet — record the intent so UI can reflect it
      activeSoundId = soundId;
      currentVolume = volume;
      return;
    }

    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });

    const { sound } = await Audio.Sound.createAsync(source, {
      isLooping: true,
      volume,
      shouldPlay: true,
    });

    currentSound = sound;
    activeSoundId = soundId;
    currentVolume = volume;
  } catch {
    // Silent failure — ambient sounds are non-critical
    activeSoundId = soundId;
    currentVolume = volume;
  }
}

/**
 * Stop the currently playing ambient sound and release resources.
 */
async function stop(): Promise<void> {
  try {
    if (currentSound) {
      await currentSound.stopAsync();
      await currentSound.unloadAsync();
    }
  } catch {
    // Best-effort cleanup
  } finally {
    currentSound = null;
    activeSoundId = null;
  }
}

/**
 * Adjust the volume of the currently playing sound.
 * @param volume - 0.0 to 1.0
 */
async function setVolume(volume: number): Promise<void> {
  const clamped = Math.max(0, Math.min(1, volume));
  currentVolume = clamped;

  try {
    if (currentSound) {
      await currentSound.setVolumeAsync(clamped);
    }
  } catch {
    // Sound may not be loaded
  }
}

/**
 * Returns whether an ambient sound is currently active
 * and which sound ID is playing.
 */
function isPlaying(): { playing: boolean; soundId: AmbientSoundId | null } {
  return { playing: activeSoundId !== null, soundId: activeSoundId };
}

/**
 * Returns the current volume level (0-1).
 */
function getVolume(): number {
  return currentVolume;
}

export const ambientSoundService = {
  getAvailableSounds,
  play,
  stop,
  setVolume,
  isPlaying,
  getVolume,
};
