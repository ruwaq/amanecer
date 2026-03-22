import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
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
import { colors } from "@amanecer/ui";
import { getPromptCategory, withOpacity } from "@amanecer/shared-utils";

import { useGratitudeStore } from "../../features/gratitude/stores/gratitudeStore";
import { MoodSelector } from "../../shared/components/MoodSelector";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { useTheme } from "../../shared/theme/ThemeProvider";

const PREDEFINED_TAGS = [
  "Personas",
  "Naturaleza",
  "Logros",
  "Momentos",
  "Salud",
] as const;

const MAX_CONTENT_LENGTH = 2000;

export default function CreateGratitudeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const inputRef = useRef<TextInput>(null);

  const [content, setContent] = useState("");
  const [selectedMood, setSelectedMood] = useState<MoodLevel | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const todayPrompt = useGratitudeStore((s) => s.todayPrompt);
  const isLoading = useGratitudeStore((s) => s.isLoading);
  const isSaving = useGratitudeStore((s) => s.isSaving);
  const error = useGratitudeStore((s) => s.error);
  const init = useGratitudeStore((s) => s.init);
  const loadPrompt = useGratitudeStore((s) => s.loadPrompt);
  const saveEntry = useGratitudeStore((s) => s.saveEntry);

  useEffect(() => {
    if (!todayPrompt) {
      void init();
    }
  }, [todayPrompt, init]);

  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const handleChangePrompt = () => {
    const hour = new Date().getHours();
    const category = getPromptCategory(hour);
    void loadPrompt(category);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleToggleTag = (tag: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTags((prev) =>
      prev.includes(tag)
        ? prev.filter((t) => t !== tag)
        : [...prev, tag],
    );
  };

  const handleSave = async () => {
    if (!content.trim() || isSaving) return;
    try {
      await saveEntry(content.trim(), selectedMood, todayPrompt?.id ?? null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      // Error is handled by the store
    }
  };

  const getCategoryLabel = (
    category: string | undefined,
  ): string => {
    switch (category) {
      case "morning":
        return "Reflexión matutina";
      case "evening":
        return "Reflexión nocturna";
      default:
        return "Momento de gratitud";
    }
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <ScreenHeader
          title="Nueva entrada"
          action={
            <Pressable onPress={() => router.back()}>
              <Ionicons name="close" size={24} color={theme.text} />
            </Pressable>
          }
        />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Preparando...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scrollable={false}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <ScreenHeader
            title="Nueva entrada"
            action={
              <Pressable
                onPress={() => router.back()}
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={theme.text} />
              </Pressable>
            }
          />

          {/* Prompt section */}
          <View
            style={[
              styles.promptCard,
              {
                backgroundColor: withOpacity(theme.primary, 0.08),
                borderColor: withOpacity(theme.primary, 0.2),
              },
            ]}
          >
            <View style={styles.promptHeader}>
              <Ionicons name="sparkles" size={16} color={theme.primary} />
              <Text style={[styles.promptCategory, { color: theme.primary }]}>
                {getCategoryLabel(todayPrompt?.category)}
              </Text>
            </View>
            <Text style={[styles.promptText, { color: theme.text }]}>
              {todayPrompt?.text ?? "¿Qué te hace sentir agradecido/a hoy?"}
            </Text>
            <Pressable
              onPress={handleChangePrompt}
              style={styles.changePromptButton}
            >
              <Ionicons
                name="refresh-outline"
                size={14}
                color={theme.textSecondary}
              />
              <Text
                style={[
                  styles.changePromptText,
                  { color: theme.textSecondary },
                ]}
              >
                Cambiar prompt
              </Text>
            </Pressable>
          </View>

          {/* Mood section */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              ¿Cómo te sientes?
            </Text>
            <MoodSelector
              selected={selectedMood}
              onSelect={(level) => setSelectedMood(level as MoodLevel)}
            />
          </View>

          {/* Content section */}
          <View style={styles.section}>
            <TextInput
              ref={inputRef}
              style={[
                styles.textInput,
                {
                  color: theme.text,
                  backgroundColor: theme.surfaceVariant,
                  borderColor: theme.border,
                },
              ]}
              placeholder={
                todayPrompt?.text
                  ? "Escribe tu reflexión..."
                  : "¿Qué te hace sentir agradecido/a?"
              }
              placeholderTextColor={theme.textTertiary}
              multiline
              maxLength={MAX_CONTENT_LENGTH}
              value={content}
              onChangeText={setContent}
              textAlignVertical="top"
              accessibilityLabel="Escribe tu reflexión de gratitud"
            />
            <Text
              style={[styles.charCount, { color: theme.textTertiary }]}
            >
              {content.length}/{MAX_CONTENT_LENGTH}
            </Text>
          </View>

          {/* Voice note section (UI placeholder) */}
          <View style={styles.section}>
            <View
              style={[
                styles.placeholderRow,
                { backgroundColor: withOpacity(theme.surfaceVariant, 0.5) },
              ]}
            >
              <Ionicons
                name="mic-outline"
                size={22}
                color={theme.textTertiary}
              />
              <View style={styles.placeholderTextGroup}>
                <Text
                  style={[
                    styles.placeholderLabel,
                    { color: theme.textTertiary },
                  ]}
                >
                  O graba tu gratitud
                </Text>
                <Text
                  style={[
                    styles.comingSoonBadge,
                    {
                      color: theme.textTertiary,
                      backgroundColor: withOpacity(theme.textTertiary, 0.12),
                    },
                  ]}
                >
                  Próximamente
                </Text>
              </View>
            </View>
          </View>

          {/* Photo section (UI placeholder) */}
          <View style={styles.section}>
            <View
              style={[
                styles.placeholderRow,
                { backgroundColor: withOpacity(theme.surfaceVariant, 0.5) },
              ]}
            >
              <Ionicons
                name="camera-outline"
                size={22}
                color={theme.textTertiary}
              />
              <View style={styles.placeholderTextGroup}>
                <Text
                  style={[
                    styles.placeholderLabel,
                    { color: theme.textTertiary },
                  ]}
                >
                  Agrega una foto
                </Text>
                <Text
                  style={[
                    styles.comingSoonBadge,
                    {
                      color: theme.textTertiary,
                      backgroundColor: withOpacity(theme.textTertiary, 0.12),
                    },
                  ]}
                >
                  Próximamente
                </Text>
              </View>
            </View>
          </View>

          {/* Tags section */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
              Etiquetas
            </Text>
            <View style={styles.tagsRow}>
              {PREDEFINED_TAGS.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <Pressable
                    key={tag}
                    onPress={() => handleToggleTag(tag)}
                    style={[
                      styles.tagChip,
                      {
                        backgroundColor: isSelected
                          ? withOpacity(theme.accent, 0.15)
                          : theme.surfaceVariant,
                        borderColor: isSelected
                          ? theme.accent
                          : theme.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tagText,
                        {
                          color: isSelected
                            ? theme.accent
                            : theme.textSecondary,
                        },
                      ]}
                    >
                      {tag}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Error message */}
          {error ? (
            <View style={styles.errorContainer}>
              <Ionicons
                name="alert-circle-outline"
                size={16}
                color={colors.error}
              />
              <Text style={[styles.errorText, { color: colors.error }]}>
                {error}
              </Text>
            </View>
          ) : null}
        </ScrollView>

        {/* Action bar (fixed bottom) */}
        <View
          style={[
            styles.actionBar,
            {
              backgroundColor: theme.background,
              borderTopColor: theme.border,
            },
          ]}
        >
          <Pressable
            onPress={() => void handleSave()}
            disabled={!content.trim() || isSaving}
            accessibilityRole="button"
            accessibilityLabel="Guardar entrada de gratitud"
            accessibilityState={{ disabled: !content.trim() || isSaving }}
            style={[
              styles.saveButton,
              {
                backgroundColor: content.trim()
                  ? theme.primary
                  : theme.surfaceVariant,
                opacity: isSaving ? 0.7 : 1,
              },
            ]}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={theme.primaryText} />
            ) : (
              <Text
                style={[
                  styles.saveButtonText,
                  {
                    color: content.trim()
                      ? theme.primaryText
                      : theme.textTertiary,
                  },
                ]}
              >
                Guardar
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  closeButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    marginTop: 8,
  },
  promptCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  promptHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  promptCategory: {
    fontSize: 13,
    fontWeight: "600",
  },
  promptText: {
    fontSize: 17,
    fontWeight: "600",
    lineHeight: 24,
    marginBottom: 12,
  },
  changePromptButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
  },
  changePromptText: {
    fontSize: 13,
  },
  section: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 10,
  },
  textInput: {
    minHeight: 120,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    lineHeight: 22,
    borderWidth: 1,
  },
  charCount: {
    fontSize: 12,
    textAlign: "right",
    marginTop: 6,
  },
  placeholderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
  },
  placeholderTextGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  placeholderLabel: {
    fontSize: 14,
  },
  comingSoonBadge: {
    fontSize: 11,
    fontWeight: "600",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: "hidden",
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tagChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 13,
    fontWeight: "500",
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 13,
  },
  actionBar: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  saveButton: {
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
