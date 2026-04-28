import { Share } from "react-native";

/**
 * Share an affirmation via the system share sheet.
 * Uses React Native's built-in Share API (no extra deps needed).
 */
export async function shareAffirmation(
  text: string,
  category: string,
): Promise<void> {
  const message = `"${text}"\n\n— ${category} | Amanecer`;

  try {
    await Share.share({
      message,
      title: "Afirmacion de Amanecer",
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message !== "User did not share") {
      throw error;
    }
    // User cancelled — not an error
  }
}

/**
 * Copy affirmation text to clipboard.
 * Uses the Clipboard module from react-native.
 */
const CLIPBOARD_CLEAR_MS = 2 * 60 * 1000; // 2 minutes
let clipboardTimer: ReturnType<typeof setTimeout> | null = null;

export async function copyAffirmation(text: string): Promise<boolean> {
  try {
    // Dynamic import to avoid bundling issues on platforms without Clipboard
    const Clip = await import("expo-clipboard");
    await Clip.setStringAsync(text);

    // Auto-clear clipboard after 2 minutes for privacy
    if (clipboardTimer) clearTimeout(clipboardTimer);
    clipboardTimer = setTimeout(() => {
      void Clip.setStringAsync("");
      clipboardTimer = null;
    }, CLIPBOARD_CLEAR_MS);

    return true;
  } catch {
    // Fallback: use the older RN Clipboard if expo-clipboard not available
    try {
      const { Clipboard } = require("react-native") as {
        Clipboard: { setString: (s: string) => void };
      };
      Clipboard.setString(text);
      return true;
    } catch {
      return false;
    }
  }
}
