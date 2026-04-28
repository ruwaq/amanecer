import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useScreenProtection } from "../../shared/hooks/useScreenProtection";
import { Alert, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";

import type { MoodLevel } from "@amanecer/shared-types";
import { withOpacity } from "@amanecer/shared-utils";
import { colors } from "@amanecer/ui";
import { useTranslation } from "react-i18next";

import { VoicePlayer } from "../../features/gratitude/components/VoicePlayer";
import { useGratitudeStore } from "../../features/gratitude/stores/gratitudeStore";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { Card } from "../../shared/components/Card";
import { useTheme } from "../../shared/theme/ThemeProvider";

export default function ViewGratitudeEntryScreen() {
  useScreenProtection();
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("gratitude");
  const { t: tc } = useTranslation("common");

  const MOOD_DISPLAY: Record<number, { emoji: string; label: string }> = {
    1: { emoji: "😔", label: tc("moods.bad") },
    2: { emoji: "😕", label: tc("moods.low") },
    3: { emoji: "😐", label: tc("moods.normal") },
    4: { emoji: "🙂", label: tc("moods.good") },
    5: { emoji: "😊", label: tc("moods.great") },
  };

  const months = t("months", { returnObjects: true }) as string[];

  const formatFullDate = (date: Date): string => {
    const d = new Date(date);
    const day = d.getDate();
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    const hours = d.getHours().toString().padStart(2, "0");
    const minutes = d.getMinutes().toString().padStart(2, "0");
    return `${day} de ${month} ${year}, ${hours}:${minutes}`;
  };
  const { id } = useLocalSearchParams<{ id: string }>();
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const recentEntries = useGratitudeStore((s) => s.recentEntries);
  const todayPrompt = useGratitudeStore((s) => s.todayPrompt);
  const deleteEntry = useGratitudeStore((s) => s.deleteEntry);

  const handleDelete = () => {
    Alert.alert(
      t("deleteEntryTitle"),
      t("deleteEntryMessage"),
      [
        { text: tc("cancel"), style: "cancel" },
        {
          text: t("deleteEntryConfirm"),
          style: "destructive",
          onPress: async () => {
            try {
              await deleteEntry(id);
              router.back();
            } catch {
              // Error is set in store
            }
          },
        },
      ],
    );
  };

  const entry = recentEntries.find((e) => e.id === id);

  if (!entry) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title={t("entry")}
          action={
            <Pressable onPress={() => router.back()}>
              <Ionicons name="close" size={24} color={theme.text} />
            </Pressable>
          }
        />
        <View style={styles.centered}>
          <Ionicons
            name="document-text-outline"
            size={48}
            color={theme.textTertiary}
          />
          <Text style={[styles.notFoundText, { color: theme.textTertiary }]}>
            {t("entryNotFound")}
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={[styles.backButton, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.backButtonText, { color: theme.primaryText }]}>
              {tc("back")}
            </Text>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  const moodInfo = entry.mood
    ? MOOD_DISPLAY[entry.mood as MoodLevel]
    : null;

  const promptText =
    entry.promptId === todayPrompt?.id
      ? todayPrompt.text
      : null;

  const tags: string[] = Array.isArray(entry.tags) ? entry.tags : [];

  return (
    <ScreenContainer>
      <ScreenHeader
        title={t("entry")}
        action={
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel={tc("close")}
            style={styles.closeButton}
          >
            <Ionicons name="close" size={24} color={theme.text} />
          </Pressable>
        }
      />

      {/* Date */}
      <Text style={[styles.dateText, { color: theme.textSecondary }]}>
        {formatFullDate(entry.createdAt)}
      </Text>

      {/* Mood */}
      {moodInfo ? (
        <View
          style={[
            styles.moodBadge,
            { backgroundColor: withOpacity(theme.primary, 0.1) },
          ]}
        >
          <Text style={styles.moodEmoji}>{moodInfo.emoji}</Text>
          <Text style={[styles.moodLabel, { color: theme.primary }]}>
            {moodInfo.label}
          </Text>
        </View>
      ) : null}

      {/* Prompt that inspired the entry */}
      {promptText ? (
        <View
          style={[
            styles.promptCard,
            {
              backgroundColor: withOpacity(theme.primary, 0.06),
              borderColor: withOpacity(theme.primary, 0.15),
            },
          ]}
        >
          <Ionicons name="sparkles" size={14} color={theme.primary} />
          <Text
            style={[styles.promptText, { color: theme.textSecondary }]}
          >
            {promptText}
          </Text>
        </View>
      ) : null}

      {/* Content */}
      <Card style={styles.contentCard}>
        <Text style={[styles.contentText, { color: theme.text }]}>
          {entry.content}
        </Text>
      </Card>

      {/* Photos */}
      {entry.photoUris.length > 0 ? (
        <View style={styles.photosSection}>
          <View style={styles.photosGrid}>
            {entry.photoUris.map((uri, index) => (
              <Pressable
                key={uri}
                onPress={() => setPreviewUri(uri)}
                accessibilityRole="button"
                accessibilityLabel={t("viewPhoto", { index: index + 1 })}
              >
                <Image
                  source={{ uri }}
                  style={[styles.photoThumbnail, { borderColor: theme.border }]}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  recyclingKey={uri}
                />
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {/* Voice note */}
      {entry.voiceNoteUri ? (
        <VoicePlayer uri={entry.voiceNoteUri} />
      ) : null}

      {/* Tags */}
      {tags.length > 0 ? (
        <View style={styles.tagsRow}>
          {tags.map((tag) => (
            <View
              key={tag}
              style={[
                styles.tagChip,
                {
                  backgroundColor: withOpacity(theme.accent, 0.12),
                  borderColor: withOpacity(theme.accent, 0.25),
                },
              ]}
            >
              <Text style={[styles.tagText, { color: theme.accent }]}>
                {tag}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Delete button */}
      <Pressable
        onPress={handleDelete}
        accessibilityRole="button"
        accessibilityLabel={t("deleteEntryConfirm")}
        style={[styles.footerButton, { backgroundColor: withOpacity(colors.error, 0.1) }]}
      >
        <Ionicons name="trash-outline" size={18} color={colors.error} />
        <Text style={[styles.footerButtonText, { color: colors.error }]}>
          {t("deleteEntryConfirm")}
        </Text>
      </Pressable>

      {/* Back button */}
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel={tc("back")}
        style={[styles.footerButton, { backgroundColor: theme.surfaceVariant }]}
      >
        <Ionicons name="arrow-back" size={18} color={theme.text} />
        <Text style={[styles.footerButtonText, { color: theme.text }]}>
          {tc("back")}
        </Text>
      </Pressable>

      {/* Full screen photo preview */}
      <Modal
        visible={previewUri !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewUri(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: theme.overlay }]}>
          <Pressable
            onPress={() => setPreviewUri(null)}
            style={styles.modalCloseArea}
            accessibilityRole="button"
            accessibilityLabel={t("closePreview")}
          >
            <View style={styles.modalCloseButton}>
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </View>
          </Pressable>
          {previewUri && (
            <Image
              source={{ uri: previewUri }}
              style={styles.fullImage}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          )}
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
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
    paddingVertical: 80,
  },
  notFoundText: {
    fontSize: 15,
    marginTop: 8,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 12,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
  dateText: {
    fontSize: 14,
    marginBottom: 16,
  },
  moodBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  moodEmoji: {
    fontSize: 18,
  },
  moodLabel: {
    fontSize: 14,
    fontWeight: "600",
  },
  promptCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  promptText: {
    fontSize: 14,
    lineHeight: 20,
    flex: 1,
    fontStyle: "italic",
  },
  contentCard: {
    marginBottom: 16,
  },
  contentText: {
    fontSize: 16,
    lineHeight: 24,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 24,
  },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 13,
    fontWeight: "500",
  },
  photosSection: {
    marginBottom: 16,
  },
  photosGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  photoThumbnail: {
    width: 90,
    height: 90,
    borderRadius: 12,
    borderWidth: 1,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalCloseArea: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
  },
  modalCloseButton: {
    padding: 8,
  },
  fullImage: {
    width: "90%",
    height: "80%",
  },
  footerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  footerButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
