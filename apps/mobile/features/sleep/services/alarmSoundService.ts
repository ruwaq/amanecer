import { Audio, type AVPlaybackSource } from "expo-av";
import type { Sound } from "expo-av/build/Audio";

import type { Ionicons } from "@expo/vector-icons";

// ── Built-in alarm sounds ────────────────────────────
// Placeholder require paths — actual .wav files will be added to assets/sounds/
/* eslint-disable @typescript-eslint/no-require-imports */
export const BUILT_IN_SOUNDS = {
  gentle_morning: require("../../../../assets/sounds/gentle_morning.wav") as AVPlaybackSource,
  sunrise_chime: require("../../../../assets/sounds/sunrise_chime.wav") as AVPlaybackSource,
  soft_bells: require("../../../../assets/sounds/soft_bells.wav") as AVPlaybackSource,
  zen_bell: require("../../../../assets/sounds/zen_bell.wav") as AVPlaybackSource,
  morning_birds: require("../../../../assets/sounds/morning_birds.wav") as AVPlaybackSource,
  soft_piano: require("../../../../assets/sounds/soft_piano.wav") as AVPlaybackSource,
  marimba: require("../../../../assets/sounds/marimba.wav") as AVPlaybackSource,
  ocean_waves: require("../../../../assets/sounds/ocean_waves.wav") as AVPlaybackSource,
  singing_bowl: require("../../../../assets/sounds/singing_bowl.wav") as AVPlaybackSource,
  forest_morning: require("../../../../assets/sounds/forest_morning.wav") as AVPlaybackSource,
  warm_guitar: require("../../../../assets/sounds/warm_guitar.wav") as AVPlaybackSource,
  sunrise_melody: require("../../../../assets/sounds/sunrise_melody.wav") as AVPlaybackSource,
};

export type AlarmSoundId = keyof typeof BUILT_IN_SOUNDS;

// ── All sound options (built-in + special) ───────────

export type AlarmSoundOption = {
  id: string;
  nameKey: string;
  icon: keyof typeof Ionicons.glyphMap;
  category: "builtin" | "custom" | "tts";
};

export const ALARM_SOUND_OPTIONS: AlarmSoundOption[] = [
  // Built-in sounds
  { id: "gentle_morning", nameKey: "soundGentleMorning", icon: "sunny-outline", category: "builtin" },
  { id: "sunrise_chime", nameKey: "soundSunriseChime", icon: "notifications-outline", category: "builtin" },
  { id: "soft_bells", nameKey: "soundSoftBells", icon: "musical-notes-outline", category: "builtin" },
  { id: "zen_bell", nameKey: "soundZenBell", icon: "radio-outline", category: "builtin" },
  { id: "morning_birds", nameKey: "soundMorningBirds", icon: "leaf-outline", category: "builtin" },
  { id: "soft_piano", nameKey: "soundSoftPiano", icon: "musical-note-outline", category: "builtin" },
  { id: "marimba", nameKey: "soundMarimba", icon: "apps-outline", category: "builtin" },
  { id: "ocean_waves", nameKey: "soundOceanWaves", icon: "water-outline", category: "builtin" },
  { id: "singing_bowl", nameKey: "soundSingingBowl", icon: "ellipse-outline", category: "builtin" },
  { id: "forest_morning", nameKey: "soundForestMorning", icon: "flower-outline", category: "builtin" },
  { id: "warm_guitar", nameKey: "soundWarmGuitar", icon: "disc-outline", category: "builtin" },
  { id: "sunrise_melody", nameKey: "soundSunriseMelody", icon: "color-wand-outline", category: "builtin" },
  // Custom sound from user's device
  { id: "custom", nameKey: "soundCustom", icon: "folder-open-outline", category: "custom" },
  // Text-to-speech affirmation
  { id: "affirmation_tts", nameKey: "soundAffirmationTts", icon: "chatbubble-outline", category: "tts" },
];

// ── Internal state ───────────────────────────────────
let currentSound: Sound | null = null;
let volumeInterval: ReturnType<typeof setInterval> | null = null;

// ── Configuration ────────────────────────────────────
type AlarmSoundConfig = {
  soundId?: string;
  soundUri?: string | null;
  loop?: boolean;
  gradualVolume?: boolean;
  gradualVolumeMinutes?: number;
  maxVolume?: number; // 0.0-1.0, default 1.0. User can cap at 0.5 or 0.7
};

// ── Public API ───────────────────────────────────────

/**
 * Start playing alarm sound in loop with optional gradual volume ramp.
 */
async function startAlarmSound(config: AlarmSoundConfig = {}): Promise<void> {
  try {
    // Enable background audio mode
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: false,
      playThroughEarpieceAndroid: false,
    });

    // Stop any existing sound first
    await stopAlarmSound();

    const soundId = config.soundId ?? "gentle_morning";

    // affirmation_tts is handled by ttsService, not here
    if (soundId === "affirmation_tts") {
      return;
    }

    // Determine the sound source
    let source: AVPlaybackSource;
    if (soundId === "custom" && config.soundUri) {
      source = { uri: config.soundUri };
    } else if (soundId in BUILT_IN_SOUNDS) {
      source = BUILT_IN_SOUNDS[soundId as AlarmSoundId];
    } else {
      source = BUILT_IN_SOUNDS.gentle_morning;
    }

    const initialVolume =
      config.gradualVolume ? 0.05 : (config.maxVolume ?? 1.0);

    const { sound } = await Audio.Sound.createAsync(source, {
      isLooping: config.loop !== false,
      volume: initialVolume,
      shouldPlay: true,
    });

    currentSound = sound;

    // Start gradual volume ramp if enabled
    if (config.gradualVolume) {
      startGradualVolume(config.gradualVolumeMinutes ?? 5, config.maxVolume ?? 1.0);
    }
  } catch {
    // Silent failure — alarm vibration is the fallback
  }
}

/**
 * Play a sound preview (non-looping, full volume).
 * Returns a stop function.
 */
async function playPreview(
  soundId: string,
  customUri?: string | null,
): Promise<() => Promise<void>> {
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: false,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
    });

    let source: AVPlaybackSource;
    if (soundId === "custom" && customUri) {
      source = { uri: customUri };
    } else if (soundId in BUILT_IN_SOUNDS) {
      source = BUILT_IN_SOUNDS[soundId as AlarmSoundId];
    } else {
      source = BUILT_IN_SOUNDS.gentle_morning;
    }

    const { sound } = await Audio.Sound.createAsync(source, {
      volume: 1.0,
      shouldPlay: true,
      isLooping: false,
    });

    return async () => {
      try {
        await sound.stopAsync();
        await sound.unloadAsync();
      } catch {
        // Best-effort cleanup
      }
    };
  } catch {
    // Return no-op stop function
    return async () => {};
  }
}

/**
 * Stop alarm sound and release resources.
 */
async function stopAlarmSound(): Promise<void> {
  try {
    if (volumeInterval) {
      clearInterval(volumeInterval);
      volumeInterval = null;
    }

    if (currentSound) {
      await currentSound.stopAsync();
      await currentSound.unloadAsync();
      currentSound = null;
    }
  } catch {
    // Best-effort cleanup
    currentSound = null;
    volumeInterval = null;
  }
}

/**
 * Gradually ramp volume from 5% to maxVolume over the given duration.
 * maxVolume is configurable (e.g., 0.5 for 50%, 0.7 for 70%, 1.0 for 100%).
 */
function startGradualVolume(durationMinutes: number, maxVolume = 1.0): void {
  if (volumeInterval) {
    clearInterval(volumeInterval);
    volumeInterval = null;
  }

  const totalMs = durationMinutes * 60 * 1000;
  const stepMs = 2000; // Update every 2 seconds
  const totalSteps = totalMs / stepMs;
  const startVolume = 0.05;
  const endVolume = Math.max(0.05, Math.min(maxVolume, 1.0));
  const volumeStep = (endVolume - startVolume) / totalSteps;
  let currentVolume = startVolume;

  volumeInterval = setInterval(async () => {
    currentVolume = Math.min(currentVolume + volumeStep, endVolume);

    try {
      if (currentSound) {
        await currentSound.setVolumeAsync(currentVolume);
      }
    } catch {
      // Sound may have been unloaded
    }

    if (currentVolume >= endVolume) {
      if (volumeInterval) {
        clearInterval(volumeInterval);
        volumeInterval = null;
      }
    }
  }, stepMs);
}

/**
 * Get the display name key for a given sound ID.
 */
function getSoundNameKey(soundId: string | null): string {
  if (!soundId) return "soundGentleMorning";
  const option = ALARM_SOUND_OPTIONS.find((o) => o.id === soundId);
  return option?.nameKey ?? "soundGentleMorning";
}

/**
 * Get the icon name for a given sound ID.
 */
function getSoundIcon(soundId: string | null): keyof typeof Ionicons.glyphMap {
  if (!soundId) return "sunny-outline";
  const option = ALARM_SOUND_OPTIONS.find((o) => o.id === soundId);
  return option?.icon ?? "sunny-outline";
}

export const alarmSoundService = {
  startAlarmSound,
  stopAlarmSound,
  startGradualVolume,
  playPreview,
  getSoundNameKey,
  getSoundIcon,
};
