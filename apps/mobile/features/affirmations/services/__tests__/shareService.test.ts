/* eslint-disable @typescript-eslint/no-var-requires */
import { Share } from "react-native";

// In Jest node env, dynamic import() throws (no --experimental-vm-modules).
// copyAffirmation catches that and falls back to require("react-native").Clipboard.
// We add a mock Clipboard to the react-native mock for testing.
const mockSetString = jest.fn();
const rnModule = require("react-native") as Record<string, unknown>;
rnModule.Clipboard = { setString: mockSetString };

import { shareAffirmation, copyAffirmation } from "../shareService";

beforeEach(() => {
  jest.clearAllMocks();
});

describe("shareService", () => {
  describe("shareAffirmation()", () => {
    it("formats message with text, category, and app name", async () => {
      (Share.share as jest.Mock).mockResolvedValue({
        action: "sharedAction",
      });

      await shareAffirmation("I am strong", "Confidence");

      expect(Share.share).toHaveBeenCalledWith({
        message: '"I am strong"\n\n— Confidence | Amanecer',
        title: "Afirmacion de Amanecer",
      });
    });

    it("does not throw when user cancels the share sheet", async () => {
      (Share.share as jest.Mock).mockRejectedValue(
        new Error("User did not share"),
      );

      await expect(
        shareAffirmation("Be kind", "Mindfulness"),
      ).resolves.toBeUndefined();
    });

    it("re-throws non-cancel errors", async () => {
      (Share.share as jest.Mock).mockRejectedValue(
        new Error("Network error"),
      );

      await expect(
        shareAffirmation("Be brave", "Courage"),
      ).rejects.toThrow("Network error");
    });

    it("handles share with special characters in text", async () => {
      (Share.share as jest.Mock).mockResolvedValue({
        action: "sharedAction",
      });

      await shareAffirmation('I am "great" & happy', "Joy & Peace");

      expect(Share.share).toHaveBeenCalledWith({
        message: '"I am "great" & happy"\n\n— Joy & Peace | Amanecer',
        title: "Afirmacion de Amanecer",
      });
    });
  });

  describe("copyAffirmation()", () => {
    // Note: In Jest node env, the dynamic import("expo-clipboard") always fails.
    // copyAffirmation falls back to require("react-native").Clipboard.setString().

    it("copies text via RN Clipboard fallback and returns true", async () => {
      const result = await copyAffirmation("I am resilient");

      expect(result).toBe(true);
      expect(mockSetString).toHaveBeenCalledWith("I am resilient");
    });

    it("returns false when all clipboard methods fail", async () => {
      mockSetString.mockImplementationOnce(() => {
        throw new Error("Clipboard write failed");
      });

      const result = await copyAffirmation("Some text");

      expect(result).toBe(false);
    });

    it("returns true even with empty string", async () => {
      const result = await copyAffirmation("");

      expect(result).toBe(true);
      expect(mockSetString).toHaveBeenCalledWith("");
    });

    it("handles multiple consecutive copies", async () => {
      await copyAffirmation("First");
      await copyAffirmation("Second");
      await copyAffirmation("Third");

      expect(mockSetString).toHaveBeenCalledTimes(3);
      expect(mockSetString).toHaveBeenNthCalledWith(1, "First");
      expect(mockSetString).toHaveBeenNthCalledWith(2, "Second");
      expect(mockSetString).toHaveBeenNthCalledWith(3, "Third");
    });
  });
});
