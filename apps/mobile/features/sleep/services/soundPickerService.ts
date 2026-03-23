import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";

import { mmkv } from "../../../shared/services/storage";
import type { AlarmSoundId } from "./alarmSoundService";
import { BUILT_IN_SOUNDS } from "./alarmSoundService";

// ── MMKV keys ──────────────────────────────────────────
const CUSTOM_SOUND_URI_KEY = "custom-alarm-sound-uri";
const CUSTOM_SOUND_NAME_KEY = "custom-alarm-sound-name";

// ── Types ──────────────────────────────────────────────
type CustomSoundResult = {
  uri: string;
  name: string;
};

// ── Public API ─────────────────────────────────────────

/**
 * Open document picker for audio files, copy to app storage,
 * and save URI to MMKV.
 * Returns the local URI and file name, or null if cancelled.
 */
async function pickCustomSound(): Promise<CustomSoundResult | null> {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: "audio/*",
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.[0]) {
      return null;
    }

    const asset = result.assets[0];
    const fileName = asset.name ?? "custom_alarm_sound";
    const sourceUri = asset.uri;

    // Copy to persistent app storage
    const destDir = Paths.document;
    const destPath = `${destDir}/custom_sounds`;

    // Ensure directory exists
    const dir = new File(destPath);
    if (!dir.exists) {
      dir.create({ intermediates: true });
    }

    const destFile = new File(`${destPath}/${fileName}`);
    const sourceFile = new File(sourceUri);

    // Remove old file if exists
    if (destFile.exists) {
      destFile.delete();
    }

    // Copy file
    sourceFile.copy(destFile);

    const finalUri = destFile.uri;

    // Save to MMKV
    mmkv.set(CUSTOM_SOUND_URI_KEY, finalUri);
    mmkv.set(CUSTOM_SOUND_NAME_KEY, fileName);

    return { uri: finalUri, name: fileName };
  } catch {
    return null;
  }
}

/**
 * Get the saved custom sound URI from MMKV.
 */
function getCustomSoundUri(): string | null {
  return mmkv.getString(CUSTOM_SOUND_URI_KEY) ?? null;
}

/**
 * Get the saved custom sound display name.
 */
function getCustomSoundName(): string | null {
  return mmkv.getString(CUSTOM_SOUND_NAME_KEY) ?? null;
}

/**
 * Remove custom sound file and MMKV entries.
 */
function deleteCustomSound(): void {
  try {
    const uri = getCustomSoundUri();
    if (uri) {
      const file = new File(uri);
      if (file.exists) {
        file.delete();
      }
    }
  } catch {
    // Best-effort cleanup
  }

  mmkv.remove(CUSTOM_SOUND_URI_KEY);
  mmkv.remove(CUSTOM_SOUND_NAME_KEY);
}

/**
 * Get the correct sound source for playback.
 * For built-in sounds, returns the require()'d asset.
 * For custom sounds, returns a URI source.
 * For affirmation_tts, returns null (handled by TTS service).
 */
function getSoundSource(
  soundId: string | null,
): { uri: string } | ReturnType<typeof require> | null {
  if (!soundId || soundId === "affirmation_tts") {
    return null;
  }

  if (soundId === "custom") {
    const uri = getCustomSoundUri();
    if (uri) {
      return { uri };
    }
    // Fallback to default if custom file is missing
    return BUILT_IN_SOUNDS.gentle_morning;
  }

  // Built-in sound
  if (soundId in BUILT_IN_SOUNDS) {
    return BUILT_IN_SOUNDS[soundId as AlarmSoundId];
  }

  // Unknown sound ID — fallback
  return BUILT_IN_SOUNDS.gentle_morning;
}

export const soundPickerService = {
  pickCustomSound,
  getCustomSoundUri,
  getCustomSoundName,
  deleteCustomSound,
  getSoundSource,
};
