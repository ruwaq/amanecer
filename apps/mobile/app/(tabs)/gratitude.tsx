import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as Haptics from "expo-haptics";

import type { MoodLevel } from "@amanecer/shared-types";
import { colors } from "@amanecer/ui";
import { getTimeOfDay, withOpacity } from "@amanecer/shared-utils";

import { useGratitudeStore } from "../../features/gratitude/stores/gratitudeStore";
import { Card } from "../../shared/components/Card";
import { MoodSelector } from "../../shared/components/MoodSelector";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";

const GARDEN_EMOJIS = ["🌱", "🌿", "🌻", "🌳", "🌺"];

export default function GratitudeScreen() {
  const theme = useTheme();
  const [selectedMood, setSelectedMood] = useState<MoodLevel | null>(null);
  const [entry, setEntry] = useState("");
  const [showInput, setShowInput] = useState(false);

  const todayPrompt = useGratitudeStore((s) => s.todayPrompt);
  const recentEntries = useGratitudeStore((s) => s.recentEntries);
  const currentStreak = useGratitudeStore((s) => s.currentStreak);
  const gardenLevel = useGratitudeStore((s) => s.gardenLevel);
  const isLoading = useGratitudeStore((s) => s.isLoading);
  const isSaving = useGratitudeStore((s) => s.isSaving);
  const error = useGratitudeStore((s) => s.error);
  const init = useGratitudeStore((s) => s.init);
  const saveEntry = useGratitudeStore((s) => s.saveEntry);

  useEffect(() => {
    void init();
  }, [init]);

  const timeOfDay = getTimeOfDay(new Date().getHours());

  const handleSave = async () => {
    if (!entry.trim()) return;
    try {
      await saveEntry(entry.trim(), selectedMood, todayPrompt?.id ?? null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setEntry("");
      setSelectedMood(null);
      setShowInput(false);
    } catch {
      // Error is handled by the store
    }
  };

  const formatEntryDate = (date: Date): string => {
    const now = new Date();
    const entryDate = new Date(date);
    const diffMs = now.getTime() - entryDate.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Hoy";
    if (diffDays === 1) return "Ayer";
    return `Hace ${diffDays} días`;
  };

  if (isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader title="Gratitud" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Cargando gratitud...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error && recentEntries.length === 0) {
    return (
      <ScreenContainer>
        <ScreenHeader title="Gratitud" />
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <ScreenHeader title="Gratitud" />

      {/* Garden / Streak Card */}
      <Card variant="elevated" style={styles.gardenCard}>
        <View style={styles.gardenRow}>
          <View style={styles.gardenVisual}>
            <Text style={styles.gardenEmoji}>
              {GARDEN_EMOJIS[Math.min(gardenLevel, GARDEN_EMOJIS.length - 1)]}
            </Text>
            <Text style={[styles.gardenLevel, { color: theme.accent }]}>
              Nivel {gardenLevel}
            </Text>
          </View>
          <View style={styles.gardenStats}>
            <Text style={[styles.streakNumber, { color: theme.text }]}>{currentStreak}</Text>
            <Text style={[styles.streakLabel, { color: theme.textSecondary }]}>
              días cultivando
            </Text>
          </View>
        </View>
        <View style={[styles.gardenProgress, { backgroundColor: theme.surfaceVariant }]}>
          <View
            style={[
              styles.gardenProgressFill,
              {
                backgroundColor: theme.accent,
                width: `${Math.min((gardenLevel / 5) * 100, 100)}%`,
              },
            ]}
          />
        </View>
      </Card>

      {/* Prompt of the day */}
      <Card
        variant="outlined"
        style={[styles.promptCard, { borderColor: withOpacity(theme.primary, 0.25) }]}
      >
        <View style={styles.promptHeader}>
          <Ionicons name="sparkles" size={18} color={theme.primary} />
          <Text style={[styles.promptLabel, { color: theme.primary }]}>
            {timeOfDay === "morning" ? "Reflexión matutina" : timeOfDay === "night" ? "Reflexión nocturna" : "Momento de gratitud"}
          </Text>
        </View>
        <Text style={[styles.promptText, { color: theme.text }]}>
          {todayPrompt?.text ?? "¿Qué te hace sentir agradecido/a hoy?"}
        </Text>

        {!showInput ? (
          <Pressable
            onPress={() => setShowInput(true)}
            style={[styles.respondButton, { backgroundColor: theme.primary }]}
          >
            <Ionicons name="create-outline" size={18} color={theme.primaryText} />
            <Text style={[styles.respondText, { color: theme.primaryText }]}>
              Responder
            </Text>
          </Pressable>
        ) : (
          <View style={styles.inputArea}>
            {/* Mood selector */}
            <Text style={[styles.moodLabel, { color: theme.textSecondary }]}>
              ¿Cómo te sientes?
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
              placeholder="Escribe tu gratitud..."
              placeholderTextColor={theme.textTertiary}
              multiline
              value={entry}
              onChangeText={setEntry}
              autoFocus
            />

            {/* Voice option + Save */}
            <View style={styles.inputActions}>
              <Pressable style={styles.voiceButton}>
                <Ionicons name="mic-outline" size={22} color={theme.textSecondary} />
                <Text style={[styles.voiceText, { color: theme.textSecondary }]}>
                  Voz
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void handleSave()}
                disabled={isSaving}
                style={[
                  styles.saveButton,
                  {
                    backgroundColor: entry.trim() ? theme.primary : theme.surfaceVariant,
                  },
                ]}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color={theme.primaryText} />
                ) : (
                  <Text
                    style={[
                      styles.saveText,
                      {
                        color: entry.trim() ? theme.primaryText : theme.textTertiary,
                      },
                    ]}
                  >
                    Guardar
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        )}
      </Card>

      {/* Recent entries */}
      <SectionTitle title="Entradas recientes" />
      {recentEntries.length === 0 ? (
        <Card variant="outlined" style={styles.emptyCard}>
          <Ionicons name="leaf-outline" size={40} color={theme.textTertiary} />
          <Text style={[styles.emptyText, { color: theme.textTertiary }]}>
            Aún no tienes entradas. Escribe tu primera gratitud para empezar a cultivar.
          </Text>
        </Card>
      ) : (
        recentEntries.slice(0, 10).map((e) => (
          <Card key={e.id} style={styles.entryCard}>
            <View style={styles.entryHeader}>
              <Text style={styles.entryMood}>
                {e.mood === 5 ? "😊" : e.mood === 4 ? "🙂" : e.mood === 3 ? "😐" : e.mood === 2 ? "😔" : e.mood === 1 ? "😢" : "📝"}
              </Text>
              <Text style={[styles.entryDate, { color: theme.textTertiary }]}>
                {formatEntryDate(e.createdAt)}
              </Text>
            </View>
            <Text style={[styles.entryContent, { color: theme.text }]}>
              {e.content}
            </Text>
          </Card>
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 80,
  },
  loadingText: {
    fontSize: 14,
    marginTop: 8,
  },
  errorText: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  gardenCard: {
    marginBottom: 16,
  },
  gardenRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  gardenVisual: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  gardenEmoji: {
    fontSize: 32,
  },
  gardenLevel: {
    fontSize: 14,
    fontWeight: "600",
  },
  gardenStats: {
    alignItems: "flex-end",
  },
  streakNumber: {
    fontSize: 28,
    fontWeight: "bold",
  },
  streakLabel: {
    fontSize: 12,
  },
  gardenProgress: {
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  gardenProgressFill: {
    height: "100%",
    borderRadius: 3,
  },
  promptCard: {
    marginBottom: 24,
    borderWidth: 1,
  },
  promptHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  promptLabel: {
    fontSize: 13,
    fontWeight: "600",
  },
  promptText: {
    fontSize: 18,
    fontWeight: "600",
    lineHeight: 26,
    marginBottom: 16,
  },
  respondButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  respondText: {
    fontSize: 15,
    fontWeight: "600",
  },
  inputArea: {
    gap: 16,
  },
  moodLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  textInput: {
    minHeight: 100,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: "top",
    borderWidth: 1,
  },
  inputActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  voiceButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
  },
  voiceText: {
    fontSize: 14,
  },
  saveButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  saveText: {
    fontSize: 15,
    fontWeight: "600",
  },
  emptyCard: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  entryCard: {
    marginBottom: 10,
  },
  entryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  entryMood: {
    fontSize: 20,
  },
  entryDate: {
    fontSize: 12,
  },
  entryContent: {
    fontSize: 15,
    lineHeight: 22,
  },
});
