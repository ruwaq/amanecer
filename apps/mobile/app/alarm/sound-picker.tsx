import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";

import { withOpacity } from "@amanecer/shared-utils";
import { colors } from "@amanecer/ui";

import {
  ALARM_SOUND_OPTIONS,
  alarmSoundService,
  type AlarmSoundOption,
} from "../../features/sleep/services/alarmSoundService";
import { soundPickerService } from "../../features/sleep/services/soundPickerService";
import { ttsService } from "../../features/sleep/services/ttsService";
import { useAffirmationStore } from "../../features/affirmations/stores/affirmationStore";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { mmkv } from "../../shared/services/storage";

export default function SoundPickerScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("sleep");
  const { t: tc } = useTranslation("common");
  const params = useLocalSearchParams<{ currentSoundId?: string }>();

  const [selectedId, setSelectedId] = useState(
    params.currentSoundId ?? "gentle_morning",
  );
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [customSoundName, setCustomSoundName] = useState<string | null>(
    soundPickerService.getCustomSoundName(),
  );

  const stopFnRef = useRef<(() => Promise<void>) | null>(null);
  const todayAffirmation = useAffirmationStore((s) => s.todayAffirmation);

  // ── Preview controls ──────────────────────────────

  // Stop preview audio on unmount
  useEffect(() => {
    return () => {
      if (stopFnRef.current) {
        void stopFnRef.current();
        stopFnRef.current = null;
      }
      void ttsService.stopSpeaking();
    };
  }, []);

  const stopPreview = useCallback(async () => {
    if (stopFnRef.current) {
      await stopFnRef.current();
      stopFnRef.current = null;
    }
    await ttsService.stopSpeaking();
    setPlayingId(null);
  }, []);

  const togglePreview = useCallback(
    async (soundId: string) => {
      // Stop any current preview
      await stopPreview();

      // If we were playing this sound, just stop
      if (playingId === soundId) {
        return;
      }

      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPlayingId(soundId);

      if (soundId === "affirmation_tts") {
        // Preview with TTS
        const text =
          todayAffirmation?.text ?? t("ttsPreviewFallback");
        await ttsService.speakAffirmation(text);
        // TTS finishes on its own; poll to clear playing state
        const checkInterval = setInterval(async () => {
          const speaking = await ttsService.isSpeaking();
          if (!speaking) {
            clearInterval(checkInterval);
            setPlayingId((prev) =>
              prev === "affirmation_tts" ? null : prev,
            );
          }
        }, 500);
        return;
      }

      if (soundId === "custom") {
        const customUri = soundPickerService.getCustomSoundUri();
        if (!customUri) {
          setPlayingId(null);
          return;
        }
        stopFnRef.current = await alarmSoundService.playPreview(
          soundId,
          customUri,
        );
      } else {
        stopFnRef.current = await alarmSoundService.playPreview(soundId);
      }

      // Auto-stop after 5 seconds
      setTimeout(() => {
        void stopPreview();
      }, 5000);
    },
    [playingId, stopPreview, todayAffirmation, t],
  );

  // ── Custom sound picker ───────────────────────────

  const handlePickCustom = useCallback(async () => {
    await stopPreview();
    const result = await soundPickerService.pickCustomSound();
    if (result) {
      setCustomSoundName(result.name);
      setSelectedId("custom");
    }
  }, [stopPreview]);

  const handleDeleteCustom = useCallback(() => {
    soundPickerService.deleteCustomSound();
    setCustomSoundName(null);
    if (selectedId === "custom") {
      setSelectedId("gentle_morning");
    }
  }, [selectedId]);

  // ── Save ──────────────────────────────────────────

  const handleSave = useCallback(async () => {
    await stopPreview();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Store selected sound in MMKV so parent screen can read it
    mmkv.set("temp-selected-sound-id", selectedId);
    router.back();
  }, [stopPreview, selectedId, router]);

  // ── Render items ──────────────────────────────────

  const builtinSounds = ALARM_SOUND_OPTIONS.filter(
    (o) => o.category === "builtin",
  );

  const renderSoundItem = useCallback(
    ({ item }: { item: AlarmSoundOption }) => {
      const isSelected = selectedId === item.id;
      const isPlaying = playingId === item.id;

      return (
        <Pressable
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setSelectedId(item.id);
          }}
          accessibilityRole="button"
          accessibilityState={{ selected: isSelected }}
          accessibilityLabel={`${t(item.nameKey)}, ${isSelected ? tc("selected") : tc("notSelected")}`}
          style={[
            styles.soundItem,
            {
              backgroundColor: isSelected
                ? withOpacity(theme.primary, 0.12)
                : theme.card,
              borderWidth: 1,
              borderColor: isSelected
                ? theme.primary
                : theme.border,
            },
          ]}
        >
          <View style={styles.soundItemLeft}>
            <Ionicons
              name={item.icon}
              size={22}
              color={
                isSelected ? theme.primary : theme.textSecondary
              }
            />
            <Text
              style={[
                styles.soundItemName,
                {
                  color: isSelected ? theme.primary : theme.text,
                  fontWeight: isSelected ? "600" : "400",
                },
              ]}
              numberOfLines={1}
            >
              {t(item.nameKey)}
            </Text>
          </View>
          <Pressable
            onPress={() => void togglePreview(item.id)}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={
              isPlaying ? t("stopPreview") : t("playPreview")
            }
            style={[
              styles.playButton,
              {
                backgroundColor: isPlaying
                  ? withOpacity(theme.primary, 0.2)
                  : withOpacity(theme.primary, 0.08),
              },
            ]}
          >
            <Ionicons
              name={isPlaying ? "stop" : "play"}
              size={16}
              color={theme.primary}
            />
          </Pressable>
        </Pressable>
      );
    },
    [selectedId, playingId, theme, t, tc, togglePreview],
  );

  // ── Main render ───────────────────────────────────

  return (
    <ScreenContainer scrollable={false}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            void stopPreview();
            router.back();
          }}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={tc("close")}
        >
          <Ionicons name="close" size={28} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {t("selectSound")}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Built-in sounds */}
      <SectionTitle title={t("builtInSounds")} />
      <FlatList
        data={builtinSounds}
        renderItem={renderSoundItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={
          <View style={styles.footerSections}>
            {/* Custom sound section */}
            <SectionTitle title={t("mySound")} />
            <Card style={styles.specialCard}>
              <Pressable
                onPress={() => {
                  void Haptics.impactAsync(
                    Haptics.ImpactFeedbackStyle.Light,
                  );
                  setSelectedId("custom");
                }}
                style={[
                  styles.specialRow,
                  {
                    backgroundColor:
                      selectedId === "custom"
                        ? withOpacity(theme.primary, 0.12)
                        : "transparent",
                    borderRadius: 12,
                  },
                ]}
              >
                <View style={styles.soundItemLeft}>
                  <Ionicons
                    name="folder-open-outline"
                    size={22}
                    color={
                      selectedId === "custom"
                        ? theme.primary
                        : theme.textSecondary
                    }
                  />
                  <View style={styles.customInfo}>
                    <Text
                      style={[
                        styles.soundItemName,
                        {
                          color:
                            selectedId === "custom"
                              ? theme.primary
                              : theme.text,
                          fontWeight:
                            selectedId === "custom" ? "600" : "400",
                        },
                      ]}
                    >
                      {t("soundCustom")}
                    </Text>
                    {customSoundName ? (
                      <Text
                        style={[
                          styles.customFileName,
                          { color: theme.textTertiary },
                        ]}
                        numberOfLines={1}
                      >
                        {customSoundName}
                      </Text>
                    ) : null}
                  </View>
                </View>
                {selectedId === "custom" && playingId !== "custom" && customSoundName ? (
                  <Pressable
                    onPress={() => void togglePreview("custom")}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={t("playPreview")}
                    style={[
                      styles.playButton,
                      {
                        backgroundColor: withOpacity(
                          theme.primary,
                          0.08,
                        ),
                      },
                    ]}
                  >
                    <Ionicons
                      name="play"
                      size={16}
                      color={theme.primary}
                    />
                  </Pressable>
                ) : null}
                {playingId === "custom" ? (
                  <Pressable
                    onPress={() => void togglePreview("custom")}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={t("stopPreview")}
                    style={[
                      styles.playButton,
                      {
                        backgroundColor: withOpacity(
                          theme.primary,
                          0.2,
                        ),
                      },
                    ]}
                  >
                    <Ionicons
                      name="stop"
                      size={16}
                      color={theme.primary}
                    />
                  </Pressable>
                ) : null}
              </Pressable>
              <View style={styles.customActions}>
                <Pressable
                  onPress={handlePickCustom}
                  style={[
                    styles.customActionButton,
                    {
                      backgroundColor: withOpacity(
                        theme.primary,
                        0.08,
                      ),
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={t("pickFromPhone")}
                >
                  <Ionicons
                    name="document-outline"
                    size={16}
                    color={theme.primary}
                  />
                  <Text
                    style={[
                      styles.customActionText,
                      { color: theme.primary },
                    ]}
                  >
                    {t("pickFromPhone")}
                  </Text>
                </Pressable>
                {customSoundName ? (
                  <Pressable
                    onPress={handleDeleteCustom}
                    style={[
                      styles.customActionButton,
                      {
                        backgroundColor: withOpacity(
                          colors.error,
                          0.08,
                        ),
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={tc("delete")}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color={colors.error}
                    />
                  </Pressable>
                ) : null}
              </View>
            </Card>

            {/* Affirmation TTS section */}
            <SectionTitle title={t("spokenAffirmation")} />
            <Card style={styles.specialCard}>
              <Pressable
                onPress={() => {
                  void Haptics.impactAsync(
                    Haptics.ImpactFeedbackStyle.Light,
                  );
                  setSelectedId("affirmation_tts");
                }}
                style={[
                  styles.specialRow,
                  {
                    backgroundColor:
                      selectedId === "affirmation_tts"
                        ? withOpacity(theme.primary, 0.12)
                        : "transparent",
                    borderRadius: 12,
                  },
                ]}
              >
                <View style={styles.soundItemLeft}>
                  <Ionicons
                    name="chatbubble-outline"
                    size={22}
                    color={
                      selectedId === "affirmation_tts"
                        ? theme.primary
                        : theme.textSecondary
                    }
                  />
                  <View style={styles.customInfo}>
                    <Text
                      style={[
                        styles.soundItemName,
                        {
                          color:
                            selectedId === "affirmation_tts"
                              ? theme.primary
                              : theme.text,
                          fontWeight:
                            selectedId === "affirmation_tts"
                              ? "600"
                              : "400",
                        },
                      ]}
                    >
                      {t("soundAffirmationTts")}
                    </Text>
                    <Text
                      style={[
                        styles.customFileName,
                        { color: theme.textTertiary },
                      ]}
                      numberOfLines={2}
                    >
                      {t("affirmationTtsDesc")}
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => void togglePreview("affirmation_tts")}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    playingId === "affirmation_tts"
                      ? t("stopPreview")
                      : t("playPreview")
                  }
                  style={[
                    styles.playButton,
                    {
                      backgroundColor:
                        playingId === "affirmation_tts"
                          ? withOpacity(theme.primary, 0.2)
                          : withOpacity(theme.primary, 0.08),
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      playingId === "affirmation_tts" ? "stop" : "play"
                    }
                    size={16}
                    color={theme.primary}
                  />
                </Pressable>
              </Pressable>
            </Card>

            {/* Save button */}
            <View style={styles.saveFooter}>
              <Button
                title={t("saveSound")}
                onPress={handleSave}
                variant="primary"
                size="lg"
              />
            </View>
          </View>
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  headerSpacer: {
    width: 28,
  },
  listContent: {
    paddingHorizontal: 20,
    gap: 8,
    paddingBottom: 32,
  },
  soundItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  soundItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  soundItemName: {
    fontSize: 15,
  },
  playButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  footerSections: {
    marginTop: 16,
    gap: 4,
  },
  specialCard: {
    marginBottom: 16,
    gap: 12,
  },
  specialRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 8,
  },
  customInfo: {
    flex: 1,
    gap: 2,
  },
  customFileName: {
    fontSize: 12,
  },
  customActions: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 8,
  },
  customActionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  customActionText: {
    fontSize: 13,
    fontWeight: "500",
  },
  saveFooter: {
    marginTop: 8,
    marginBottom: 20,
  },
});
