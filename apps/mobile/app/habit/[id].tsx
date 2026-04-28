import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";

import { withOpacity } from "@amanecer/shared-utils";
import { colors } from "@amanecer/ui";
import type { Habit } from "@amanecer/shared-types";

import * as habitService from "../../features/habits/services/habitService";
import type { WeeklyStats } from "../../features/habits/services/habitService";
import { useHabitStore } from "../../features/habits/stores/habitStore";
import { Card } from "../../shared/components/Card";
import { FeatureErrorBoundary } from "../../shared/components/FeatureErrorBoundary";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { useTheme } from "../../shared/theme/ThemeProvider";

export default function HabitDetailScreen() {
  const theme = useTheme();
  return (
    <FeatureErrorBoundary feature="habits" theme={theme}>
      <HabitDetailContent />
    </FeatureErrorBoundary>
  );
}

function HabitDetailContent() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation("habits");
  const { t: tc } = useTranslation("common");

  const archiveHabit = useHabitStore((s) => s.archiveHabit);
  const deleteHabitAction = useHabitStore((s) => s.deleteHabit);
  const habits = useHabitStore((s) => s.habits);

  const [habit, setHabit] = useState<Habit | null>(null);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const habitFromStore = habits.find((h) => h.id === id);

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        const [h, stats] = await Promise.all([
          habitService.getHabitById(id),
          habitService.getWeeklyStats(id),
        ]);
        if (h) {
          setHabit({
            ...h,
            customDays: JSON.parse(h.customDays) as number[],
            frequency: h.frequency as Habit["frequency"],
          } as Habit);
        }
        setWeeklyStats(stats);
      } catch {
        // Error loading
      } finally {
        setIsLoading(false);
      }
    }
    void load();
  }, [id]);

  const handleArchive = () => {
    Alert.alert(t("archive"), t("archiveConfirm"), [
      { text: tc("cancel"), style: "cancel" },
      {
        text: t("archive"),
        style: "destructive",
        onPress: async () => {
          if (!id) return;
          await archiveHabit(id);
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.back();
        },
      },
    ]);
  };

  const handleDelete = () => {
    Alert.alert(tc("delete"), t("deleteConfirm"), [
      { text: tc("cancel"), style: "cancel" },
      {
        text: tc("delete"),
        style: "destructive",
        onPress: async () => {
          if (!id) return;
          await deleteHabitAction(id);
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.back();
        },
      },
    ]);
  };

  if (isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title=""
          left={
            <Pressable onPress={() => router.back()} hitSlop={12}>
              <Ionicons name="arrow-back" size={24} color={theme.text} />
            </Pressable>
          }
        />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </ScreenContainer>
    );
  }

  if (!habit) {
    return (
      <ScreenContainer>
        <ScreenHeader
          title=""
          left={
            <Pressable onPress={() => router.back()} hitSlop={12}>
              <Ionicons name="arrow-back" size={24} color={theme.text} />
            </Pressable>
          }
        />
        <View style={styles.centered}>
          <Text style={{ color: theme.textSecondary }}>{t("noHabits")}</Text>
        </View>
      </ScreenContainer>
    );
  }

  const maxCount = Math.max(...weeklyStats.map((s) => s.count), 1);
  const dayLabels = tc("dayLabels", { returnObjects: true }) as string[];

  return (
    <ScreenContainer>
      <ScreenHeader
        title={habit.name}
        left={
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </Pressable>
        }
      />

      {/* Habit info */}
      <Card variant="elevated" style={styles.infoCard}>
        <View style={styles.infoRow}>
          <View
            style={[styles.bigIcon, { backgroundColor: withOpacity(habit.color, 0.15) }]}
          >
            <Ionicons
              name={(habit.icon as keyof typeof Ionicons.glyphMap) ?? "checkmark-circle"}
              size={32}
              color={habit.color}
            />
          </View>
          <View style={styles.infoText}>
            <Text style={[styles.habitTitle, { color: theme.text }]}>
              {habit.name}
            </Text>
            {habit.description ? (
              <Text style={[styles.habitDesc, { color: theme.textSecondary }]}>
                {habit.description}
              </Text>
            ) : null}
          </View>
        </View>
      </Card>

      {/* Stats grid */}
      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <Text style={[styles.statValue, { color: theme.primary }]}>
            {habitFromStore?.streakDays ?? habit.streakDays}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            {t("currentStreak")}
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={[styles.statValue, { color: theme.text }]}>
            {habitFromStore?.longestStreak ?? habit.longestStreak}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            {t("longestStreak")}
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={[styles.statValue, { color: theme.text }]}>
            {habitFromStore?.totalCompletions ?? habit.totalCompletions}
          </Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
            {t("totalCompletions")}
          </Text>
        </Card>
      </View>

      {/* Weekly chart */}
      <Text style={[styles.sectionTitle, { color: theme.text }]}>
        {t("weeklyStats")}
      </Text>
      <Card variant="elevated" style={styles.chartCard}>
        <View style={styles.chartRow}>
          {weeklyStats.map((stat) => {
            const height = maxCount > 0 ? (stat.count / maxCount) * 80 : 0;
            const dayIdx = new Date(stat.day).getDay();
            return (
              <View key={stat.day} style={styles.chartBar}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: Math.max(height, 4),
                      backgroundColor:
                        stat.count > 0 ? habit.color : withOpacity(theme.textTertiary, 0.15),
                    },
                  ]}
                />
                <Text style={[styles.chartLabel, { color: theme.textTertiary }]}>
                  {dayLabels[dayIdx]}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable
          style={[styles.actionBtn, { backgroundColor: withOpacity(theme.textTertiary, 0.08) }]}
          onPress={handleArchive}
          accessibilityRole="button"
        >
          <Ionicons name="archive-outline" size={18} color={theme.textSecondary} />
          <Text style={[styles.actionBtnText, { color: theme.textSecondary }]}>
            {t("archive")}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.actionBtn, { backgroundColor: withOpacity(colors.error, 0.08) }]}
          onPress={handleDelete}
          accessibilityRole="button"
        >
          <Ionicons name="trash-outline" size={18} color={colors.error} />
          <Text style={[styles.actionBtnText, { color: colors.error }]}>
            {tc("delete")}
          </Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  infoCard: {
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  bigIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  infoText: {
    flex: 1,
  },
  habitTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  habitDesc: {
    fontSize: 14,
    marginTop: 4,
    lineHeight: 20,
  },
  statsGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 16,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
  },
  statLabel: {
    fontSize: 11,
    marginTop: 4,
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 12,
  },
  chartCard: {
    marginBottom: 24,
    paddingVertical: 16,
  },
  chartRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "flex-end",
    height: 100,
  },
  chartBar: {
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  bar: {
    width: 20,
    borderRadius: 4,
  },
  chartLabel: {
    fontSize: 11,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: "500",
  },
});
