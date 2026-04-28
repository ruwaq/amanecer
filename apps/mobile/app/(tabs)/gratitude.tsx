import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo } from "react";
import { AccessibilityInfo, ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";

import { colors } from "@amanecer/ui";
import { getTimeOfDay, withOpacity } from "@amanecer/shared-utils";

import { useGratitudeStore } from "../../features/gratitude/stores/gratitudeStore";
import { Card } from "../../shared/components/Card";
import { Celebration } from "../../shared/components/Celebration";
import { FeatureErrorBoundary } from "../../shared/components/FeatureErrorBoundary";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";

const GARDEN_EMOJIS = ["🌱", "🌿", "🌻", "🌳", "🌺"];

export default function GratitudeScreen() {
  const theme = useTheme();
  return (
    <FeatureErrorBoundary feature="gratitude" theme={theme}>
      <GratitudeScreenContent />
    </FeatureErrorBoundary>
  );
}

function GratitudeScreenContent() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("gratitude");
  const { t: tc } = useTranslation("common");

  const todayPrompt = useGratitudeStore((s) => s.todayPrompt);
  const recentEntries = useGratitudeStore((s) => s.recentEntries);
  const currentStreak = useGratitudeStore((s) => s.currentStreak);
  const gardenLevel = useGratitudeStore((s) => s.gardenLevel);
  const isLoading = useGratitudeStore((s) => s.isLoading);
  const error = useGratitudeStore((s) => s.error);
  const init = useGratitudeStore((s) => s.init);
  const lastMilestone = useGratitudeStore((s) => s.lastMilestone);
  const clearMilestone = useGratitudeStore((s) => s.clearMilestone);

  useEffect(() => {
    void init();
  }, [init]);

  useFocusEffect(
    useCallback(() => {
      void init();
    }, [init]),
  );

  // Trigger haptic feedback and announce when a milestone is reached
  useEffect(() => {
    if (lastMilestone) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      AccessibilityInfo.announceForAccessibility(String(lastMilestone));
    }
  }, [lastMilestone]);

  const handleCelebrationComplete = useCallback(() => {
    clearMilestone();
  }, [clearMilestone]);

  const timeOfDay = getTimeOfDay(new Date().getHours());

  const displayEntries = useMemo(
    () => recentEntries.slice(0, 10),
    [recentEntries],
  );

  const formatEntryDate = (date: Date): string => {
    const now = new Date();
    const entryDate = new Date(date);
    const diffMs = now.getTime() - entryDate.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return tc("today");
    if (diffDays === 1) return tc("yesterday");
    return tc("daysAgo", { count: diffDays });
  };

  if (isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader title={t("title")} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            {t("loadingGratitude")}
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error && recentEntries.length === 0) {
    return (
      <ScreenContainer>
        <ScreenHeader title={t("title")} />
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer onRefresh={init}>
      <Celebration
        visible={lastMilestone !== null}
        milestone={lastMilestone ?? undefined}
        milestoneLabel={
          lastMilestone
            ? t("milestone", { count: lastMilestone })
            : undefined
        }
        milestoneMessage={
          lastMilestone ? t("milestoneMessage") : undefined
        }
        onComplete={handleCelebrationComplete}
      />
      <ScreenHeader title={t("title")} />

      {/* Garden / Streak Card */}
      <Card variant="elevated" style={styles.gardenCard}>
        <View style={styles.gardenRow}>
          <View style={styles.gardenVisual}>
            <Text style={styles.gardenEmoji}>
              {GARDEN_EMOJIS[Math.min(gardenLevel, GARDEN_EMOJIS.length - 1)]}
            </Text>
            <Text style={[styles.gardenLevel, { color: theme.accent }]}>
              {t("level", { level: gardenLevel })}
            </Text>
          </View>
          <View style={styles.gardenStats}>
            <Text style={[styles.streakNumber, { color: theme.text }]}>{currentStreak}</Text>
            <Text style={[styles.streakLabel, { color: theme.textSecondary }]}>
              {t("daysCultivating")}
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
            {timeOfDay === "morning" ? t("morningReflection") : timeOfDay === "night" ? t("nightReflection") : t("gratitudeMoment")}
          </Text>
        </View>
        <Text style={[styles.promptText, { color: theme.text }]}>
          {todayPrompt?.text ?? t("defaultPrompt")}
        </Text>

        <Pressable
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push("/gratitude/create");
          }}
          accessibilityRole="button"
          accessibilityLabel={t("respondAccessibility")}
          style={[styles.respondButton, { backgroundColor: theme.primary }]}
        >
          <Ionicons name="create-outline" size={18} color={theme.primaryText} />
          <Text style={[styles.respondText, { color: theme.primaryText }]}>
            {t("respond")}
          </Text>
        </Pressable>
      </Card>

      {/* Recent entries */}
      <SectionTitle title={t("recentEntries")} />
      {recentEntries.length === 0 ? (
        <Card variant="outlined" style={styles.emptyCard}>
          <Ionicons name="leaf-outline" size={40} color={theme.textTertiary} />
          <Text style={[styles.emptyText, { color: theme.textTertiary }]}>
            {t("noEntries")}
          </Text>
        </Card>
      ) : (
        displayEntries.map((e) => (
          <Pressable
            key={e.id}
            onPress={() => router.push(`/gratitude/${e.id}`)}
            accessibilityRole="button"
            accessibilityLabel={t("entryAccessibility", { date: formatEntryDate(e.createdAt) })}
          >
            <Card style={styles.entryCard}>
              <View style={styles.entryHeader}>
                <Text style={styles.entryMood} importantForAccessibility="no">
                  {e.mood === 5 ? "😊" : e.mood === 4 ? "🙂" : e.mood === 3 ? "😐" : e.mood === 2 ? "😔" : e.mood === 1 ? "😢" : "📝"}
                </Text>
                <Text style={[styles.entryDate, { color: theme.textTertiary }]}>
                  {formatEntryDate(e.createdAt)}
                </Text>
              </View>
              <Text
                style={[styles.entryContent, { color: theme.text }]}
                numberOfLines={3}
              >
                {e.content}
              </Text>
            </Card>
          </Pressable>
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
