import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { colors } from "@amanecer/ui";
import { formatDuration, withOpacity } from "@amanecer/shared-utils";
import type { SleepPhaseType } from "@amanecer/shared-types";
import { useTranslation } from "react-i18next";

import { useTheme } from "../../../shared/theme/ThemeProvider";
import { Card } from "../../../shared/components/Card";
import * as sleepTrackingService from "../../../features/sleep/services/sleepTrackingService";
import type { SessionReport } from "../../../features/sleep/services/sleepTrackingService";

// ── Phase colors ──────────────────────────────────
const PHASE_COLORS: Record<SleepPhaseType, string> = {
  deep: colors.lavender[800],
  light: colors.lavender[700],
  rem: colors.lavender[500],
  wake: colors.neutral[500],
};
// Phase labels and tags are resolved via t() inside the component

const TAG_KEYS: { id: string; labelKey: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: "caffeine", labelKey: "tagCaffeine", icon: "cafe-outline" },
  { id: "exercise", labelKey: "tagExercise", icon: "fitness-outline" },
  { id: "stress", labelKey: "tagStress", icon: "flash-outline" },
  { id: "alcohol", labelKey: "tagAlcohol", icon: "wine-outline" },
  { id: "late_meal", labelKey: "tagLateMeal", icon: "restaurant-outline" },
  { id: "screen", labelKey: "tagScreen", icon: "phone-portrait-outline" },
];

export default function ReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("sleep");
  const { t: tc } = useTranslation("common");
  const insets = useSafeAreaInsets();

  const PHASE_LABELS: Record<SleepPhaseType, string> = {
    deep: t("phaseDeepShort"),
    light: t("phaseLightShort"),
    rem: t("phaseRemShort"),
    wake: t("phaseWakeShort"),
  };

  const AVAILABLE_TAGS = TAG_KEYS.map((tag) => ({
    id: tag.id,
    label: t(tag.labelKey),
    icon: tag.icon,
  }));

  const [report, setReport] = useState<SessionReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      try {
        const data = await sleepTrackingService.getSessionReport(id);
        if (data) {
          setReport(data);
        } else {
          setError(t("sessionNotFound"));
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : t("reportLoadError"),
        );
      } finally {
        setIsLoading(false);
      }
    };

    void load();
  }, [id]);

  const toggleTag = useCallback((tagId: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTags((prev) =>
      prev.includes(tagId)
        ? prev.filter((t) => t !== tagId)
        : [...prev, tagId],
    );
  }, []);

  const handleSave = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (id) {
      await sleepTrackingService.updateSessionTags(id, selectedTags);
    }
    router.back();
  }, [id, selectedTags, router]);

  // Score color
  const getScoreColor = (score: number): string => {
    if (score < 50) return colors.error;
    if (score < 75) return colors.warning;
    return colors.success;
  };

  if (isLoading) {
    return (
      <View
        style={[
          styles.centered,
          { backgroundColor: theme.background, paddingTop: insets.top },
        ]}
      >
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
          {t("generatingReport")}
        </Text>
      </View>
    );
  }

  if (error || !report) {
    return (
      <View
        style={[
          styles.centered,
          { backgroundColor: theme.background, paddingTop: insets.top },
        ]}
      >
        <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
        <Text style={[styles.errorText, { color: colors.error }]}>
          {error ?? t("unknownError")}
        </Text>
        <Pressable onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: theme.primary }]}>
            {tc("back")}
          </Text>
        </Pressable>
      </View>
    );
  }

  const { session, phases, phaseBreakdown } = report;
  const score = session.sleepScore ?? 0;
  const duration = session.duration ?? 0;

  // Format start/end times
  const formatHourMinute = (date: Date): string => {
    const h = date.getHours().toString().padStart(2, "0");
    const m = date.getMinutes().toString().padStart(2, "0");
    return `${h}:${m}`;
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={tc("back")}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          {t("sleepReport")}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Score */}
      <Card variant="elevated" style={styles.scoreCard}>
        <Text style={[styles.scoreLabel, { color: theme.textSecondary }]}>
          {t("sleepScore")}
        </Text>
        <Text
          style={[styles.scoreValue, { color: getScoreColor(score) }]}
        >
          {score}
        </Text>
        <Text style={[styles.scoreMax, { color: theme.textTertiary }]}>
          {t("scoreMax")}
        </Text>
      </Card>

      {/* Duration bar */}
      <Card style={styles.sectionCard}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {t("duration")}
        </Text>
        <Text style={[styles.durationValue, { color: theme.primary }]}>
          {formatDuration(duration)}
        </Text>
        <View style={styles.timeRow}>
          <Text style={[styles.timeText, { color: theme.textSecondary }]}>
            {formatHourMinute(session.startedAt)} - {t("startLabel")}
          </Text>
          {session.endedAt && (
            <Text style={[styles.timeText, { color: theme.textSecondary }]}>
              {formatHourMinute(session.endedAt)} - {t("endLabel")}
            </Text>
          )}
        </View>

        {/* Duration bar */}
        <View
          style={[
            styles.durationBar,
            { backgroundColor: withOpacity(theme.primary, 0.15) },
          ]}
        >
          <View
            style={[
              styles.durationFill,
              {
                backgroundColor: theme.primary,
                width: `${Math.min(100, (duration / 480) * 100)}%`,
              },
            ]}
          />
        </View>
        <Text style={[styles.durationGoal, { color: theme.textTertiary }]}>
          {t("durationGoal")}
        </Text>
      </Card>

      {/* Phase breakdown - stacked horizontal bar */}
      <Card style={styles.sectionCard}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {t("sleepPhases")}
        </Text>
        <View style={styles.stackedBar}>
          {phaseBreakdown.deep > 0 && (
            <View
              style={[
                styles.stackedSegment,
                {
                  backgroundColor: PHASE_COLORS.deep,
                  flex: phaseBreakdown.deep,
                },
              ]}
            />
          )}
          {phaseBreakdown.light > 0 && (
            <View
              style={[
                styles.stackedSegment,
                {
                  backgroundColor: PHASE_COLORS.light,
                  flex: phaseBreakdown.light,
                },
              ]}
            />
          )}
          {phaseBreakdown.rem > 0 && (
            <View
              style={[
                styles.stackedSegment,
                {
                  backgroundColor: PHASE_COLORS.rem,
                  flex: phaseBreakdown.rem,
                },
              ]}
            />
          )}
          {phaseBreakdown.wake > 0 && (
            <View
              style={[
                styles.stackedSegment,
                {
                  backgroundColor: PHASE_COLORS.wake,
                  flex: phaseBreakdown.wake,
                },
              ]}
            />
          )}
        </View>

        {/* Legend */}
        <View style={styles.legendRow}>
          {(
            Object.entries(phaseBreakdown) as [SleepPhaseType, number][]
          ).map(([phase, percent]) => (
            <View key={phase} style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: PHASE_COLORS[phase] },
                ]}
              />
              <Text
                style={[
                  styles.legendLabel,
                  { color: theme.textSecondary },
                ]}
              >
                {PHASE_LABELS[phase]}
              </Text>
              <Text
                style={[
                  styles.legendPercent,
                  { color: theme.textTertiary },
                ]}
              >
                {Math.round(percent)}%
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Phase timeline */}
      {phases.length > 0 && (
        <Card style={styles.sectionCard}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {t("timeline")}
          </Text>
          {phases.map((phase) => (
            <View key={phase.id} style={styles.timelineRow}>
              <View
                style={[
                  styles.timelineDot,
                  { backgroundColor: PHASE_COLORS[phase.type] },
                ]}
              />
              <View style={styles.timelineInfo}>
                <Text
                  style={[
                    styles.timelinePhase,
                    { color: theme.text },
                  ]}
                >
                  {PHASE_LABELS[phase.type]}
                </Text>
                <Text
                  style={[
                    styles.timelineDuration,
                    { color: theme.textTertiary },
                  ]}
                >
                  {formatDuration(phase.duration)}
                </Text>
              </View>
              <Text
                style={[
                  styles.timelineTime,
                  { color: theme.textSecondary },
                ]}
              >
                {formatHourMinute(phase.startedAt)} -{" "}
                {formatHourMinute(phase.endedAt)}
              </Text>
            </View>
          ))}
        </Card>
      )}

      {/* Tags */}
      <Card style={styles.sectionCard}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {t("tags")}
        </Text>
        <Text
          style={[styles.tagSubtitle, { color: theme.textSecondary }]}
        >
          {t("tagsQuestion")}
        </Text>
        <View style={styles.tagsGrid}>
          {AVAILABLE_TAGS.map((tag) => {
            const isSelected = selectedTags.includes(tag.id);
            return (
              <Pressable
                key={tag.id}
                onPress={() => toggleTag(tag.id)}
                accessibilityRole="button"
                accessibilityLabel={`${tag.label} ${isSelected ? tc("selected") : tc("notSelected")}`}
                accessibilityState={{ selected: isSelected }}
                style={[
                  styles.tagChip,
                  {
                    backgroundColor: isSelected
                      ? withOpacity(theme.primary, 0.15)
                      : withOpacity(theme.surfaceVariant, 0.5),
                    borderColor: isSelected
                      ? withOpacity(theme.primary, 0.4)
                      : "transparent",
                  },
                ]}
              >
                <Ionicons
                  name={tag.icon}
                  size={16}
                  color={
                    isSelected ? theme.primary : theme.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.tagLabel,
                    {
                      color: isSelected
                        ? theme.primary
                        : theme.textSecondary,
                    },
                  ]}
                >
                  {tag.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Save button */}
      <Pressable
        onPress={handleSave}
        accessibilityRole="button"
        accessibilityLabel={t("saveReport")}
        style={({ pressed }) => [
          styles.saveButton,
          {
            backgroundColor: theme.primary,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Text style={[styles.saveText, { color: theme.primaryText }]}>
          {tc("save")}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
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
  errorText: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 20,
  },
  backLink: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  backButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
  headerSpacer: {
    width: 44,
  },
  // Score
  scoreCard: {
    alignItems: "center",
    marginBottom: 16,
    paddingVertical: 28,
  },
  scoreLabel: {
    fontSize: 14,
    marginBottom: 4,
  },
  scoreValue: {
    fontSize: 72,
    fontWeight: "bold",
    letterSpacing: -2,
  },
  scoreMax: {
    fontSize: 16,
    marginTop: -4,
  },
  // Section
  sectionCard: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  // Duration
  durationValue: {
    fontSize: 32,
    fontWeight: "bold",
    letterSpacing: -1,
    marginBottom: 8,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  timeText: {
    fontSize: 13,
  },
  durationBar: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  durationFill: {
    height: "100%",
    borderRadius: 4,
  },
  durationGoal: {
    fontSize: 12,
    marginTop: 4,
    textAlign: "right",
  },
  // Phase breakdown
  stackedBar: {
    flexDirection: "row",
    height: 16,
    borderRadius: 8,
    overflow: "hidden",
    gap: 2,
    marginBottom: 16,
  },
  stackedSegment: {
    height: "100%",
  },
  legendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendLabel: {
    fontSize: 12,
  },
  legendPercent: {
    fontSize: 12,
    fontWeight: "600",
  },
  // Timeline
  timelineRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(128,128,128,0.2)",
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 12,
  },
  timelineInfo: {
    flex: 1,
  },
  timelinePhase: {
    fontSize: 14,
    fontWeight: "600",
  },
  timelineDuration: {
    fontSize: 12,
    marginTop: 2,
  },
  timelineTime: {
    fontSize: 12,
  },
  // Tags
  tagSubtitle: {
    fontSize: 13,
    marginBottom: 12,
  },
  tagsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  tagLabel: {
    fontSize: 13,
    fontWeight: "500",
  },
  // Save
  saveButton: {
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  saveText: {
    fontSize: 17,
    fontWeight: "600",
  },
});
