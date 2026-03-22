import { Audio, type AVPlaybackSource } from "expo-av";
import type { Sound } from "expo-av/build/Audio";

// ── Built-in alarm sounds ────────────────────────────
// Placeholder require paths — actual .wav files will be added to assets/sounds/
/* eslint-disable @typescript-eslint/no-require-imports */
const BUILT_IN_SOUNDS = {
  gentle_morning: require("../../../../assets/sounds/gentle_morning.wav") as AVPlaybackSource,
  sunrise_chime: require("../../../../assets/sounds/sunrise_chime.wav") as AVPlaybackSource,
  soft_bells: require("../../../../assets/sounds/soft_bells.wav") as AVPlaybackSource,
};

export type AlarmSoundId = keyof typeof BUILT_IN_SOUNDS;

export const ALARM_SOUND_OPTIONS: Array<{
  id: AlarmSoundId;
  labelKey: string;
}> = [
  { id: "gentle_morning", labelKey: "soundGentleMorning" },
  { id: "sunrise_chime", labelKey: "soundSunriseChime" },
  { id: "soft_bells", labelKey: "soundSoftBells" },
];

// ── Internal state ───────────────────────────────────
let currentSound: Sound | null = null;
let volumeInterval: ReturnType<typeof setInterval> | null = null;

// ── Configuration ────────────────────────────────────
type AlarmSoundConfig = {
  soundId?: AlarmSoundId;
  soundUri?: string | null;
  loop?: boolean;
  gradualVolume?: boolean;
  gradualVolumeMinutes?: number;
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

    // Determine the sound source
    let source: AVPlaybackSource;
    if (config.soundUri) {
      source = { uri: config.soundUri };
    } else {
      const soundId = config.soundId ?? "gentle_morning";
      source = soundId in BUILT_IN_SOUNDS
        ? BUILT_IN_SOUNDS[soundId as AlarmSoundId]
        : BUILT_IN_SOUNDS.gentle_morning;
    }

    const initialVolume =
      config.gradualVolume ? 0.05 : 1.0;

    const { sound } = await Audio.Sound.createAsync(source, {
      isLooping: config.loop !== false,
      volume: initialVolume,
      shouldPlay: true,
    });

    currentSound = sound;

    // Start gradual volume ramp if enabled
    if (config.gradualVolume) {
      startGradualVolume(config.gradualVolumeMinutes ?? 5);
    }
  } catch {
    // Silent failure — alarm vibration is the fallback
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
 * Gradually ramp volume from 5% to 100% over the given duration.
 */
function startGradualVolume(durationMinutes: number): void {
  if (volumeInterval) {
    clearInterval(volumeInterval);
    volumeInterval = null;
  }

  const totalMs = durationMinutes * 60 * 1000;
  const stepMs = 2000; // Update every 2 seconds
  const totalSteps = totalMs / stepMs;
  const startVolume = 0.05;
  const endVolume = 1.0;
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

export const alarmSoundService = {
  startAlarmSound,
  stopAlarmSound,
  startGradualVolume,
};
