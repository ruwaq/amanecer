import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useScreenProtection } from "../../shared/hooks/useScreenProtection";
import {
  AccessibilityInfo,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";

import type { MoodLevel } from "@amanecer/shared-types";
import { withOpacity } from "@amanecer/shared-utils";
import { useTranslation } from "react-i18next";

import { useGratitudeStore } from "../../features/gratitude/stores/gratitudeStore";
import { MoodSelector } from "../../shared/components/MoodSelector";
import { useTheme } from "../../shared/theme/ThemeProvider";

export default function QuickGratitudeScreen() {
  useScreenProtection();
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("gratitude");
  const { t: tc } = useTranslation("common");
  const [selectedMood, setSelectedMood] = useState<MoodLevel | null>(null);
  const [entry, setEntry] = useState("");
  const [saved, setSaved] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    return () => { mountedRef.current = false; };
  }, []);

  const todayPrompt = useGratitudeStore((s) => s.todayPrompt);
  const isSaving = useGratitudeStore((s) => s.isSaving);
  const init = useGratitudeStore((s) => s.init);
  const saveEntry = useGratitudeStore((s) => s.saveEntry);

  useEffect(() => {
    void init();
  }, [init]);

  const handleSave = async () => {
    if (!entry.trim()) return;
    try {
      await saveEntry(entry.trim(), selectedMood, todayPrompt?.id ?? null, null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      AccessibilityInfo.announceForAccessibility(t("saved"));
      setSaved(true);
      setTimeout(() => {
        if (mountedRef.current) router.back();
      }, 1200);
    } catch {
      // Error is handled by the store
    }
  };

  if (saved) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <Ionicons name="checkmark-circle" size={64} color={theme.accent} />
        <Text style={[styles.savedText, { color: theme.text }]}>{t("saved")}</Text>
        <Text style={[styles.savedSub, { color: theme.textSecondary }]}>
          {t("thanksCultivating")}
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
      {/* Handle bar */}
      <View style={[styles.handle, { backgroundColor: theme.border }]} />

      <Text style={[styles.title, { color: theme.text }]}>{t("quickTitle")}</Text>

      {/* Prompt */}
      <View
        style={[
          styles.promptCard,
          {
            backgroundColor: withOpacity(theme.primary, 0.1),
            borderColor: withOpacity(theme.primary, 0.25),
          },
        ]}
      >
        <Ionicons name="sparkles" size={16} color={theme.primary} importantForAccessibility="no" />
        <Text style={[styles.prompt, { color: theme.text }]}>
          {todayPrompt?.text ?? t("defaultPrompt")}
        </Text>
      </View>

      {/* Mood selector */}
      <Text style={[styles.moodLabel, { color: theme.textSecondary }]}>
        {t("howDoYouFeel")}
      </Text>
      <MoodSelector selected={selectedMood} onSelect={(level) => setSelectedMood(level as MoodLevel)} />

      {/* Text input */}
      <TextInput
        style={[
          styles.textInput,
          {
            color: theme.text,
            backgroundColor: theme.surfaceVariant,
            borderColor: theme.border,
          },
        ]}
        placeholder={t("writeGratitudePlaceholder")}
        placeholderTextColor={theme.textTertiary}
        multiline
        value={entry}
        onChangeText={setEntry}
        autoFocus
        accessibilityLabel={t("writeGratitudeAccessibility")}
      />

      {/* Save button */}
      <Pressable
        onPress={() => void handleSave()}
        disabled={!entry.trim() || isSaving}
        accessibilityRole="button"
        accessibilityLabel={tc("save")}
        accessibilityState={{ disabled: !entry.trim() || isSaving }}
        style={[
          styles.saveButton,
          {
            backgroundColor: entry.trim() ? theme.primary : theme.surfaceVariant,
            opacity: entry.trim() ? 1 : 0.5,
          },
        ]}
      >
        {isSaving ? (
          <ActivityIndicator size="small" color={theme.primaryText} />
        ) : (
          <>
            <Ionicons
              name="checkmark"
              size={20}
              color={entry.trim() ? theme.primaryText : theme.textTertiary}
            />
            <Text
              style={[
                styles.saveText,
                {
                  color: entry.trim() ? theme.primaryText : theme.textTertiary,
                },
              ]}
            >
              {tc("save")}
            </Text>
          </>
        )}
      </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    alignItems: "center",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: 20,
    marginTop: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
  },
  promptCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 24,
    width: "100%",
  },
  prompt: {
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 22,
    flex: 1,
  },
  moodLabel: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 10,
    alignSelf: "flex-start",
  },
  textInput: {
    width: "100%",
    minHeight: 120,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: "top",
    borderWidth: 1,
    marginTop: 20,
  },
  saveButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 16,
  },
  saveText: {
    fontSize: 16,
    fontWeight: "600",
  },
  savedText: {
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 16,
  },
  savedSub: {
    fontSize: 15,
    marginTop: 8,
  },
});
