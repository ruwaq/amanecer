import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";

import { withOpacity } from "@amanecer/shared-utils";

import {
  getStats,
  type ProfileStats,
} from "../../features/profile/services/statsService";
import { SleepPatterns } from "../../features/sleep/components/SleepPatterns";
import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { useThemeStore } from "../../shared/stores/themeStore";
import { Preferences } from "../../shared/services/storage";
import { notificationService } from "../../shared/services/notificationService";

type SettingRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  isSwitch?: boolean;
  switchValue?: boolean;
  onSwitchChange?: (v: boolean) => void;
  onPress?: () => void;
};

function SettingRow({
  icon,
  label,
  value,
  isSwitch,
  switchValue,
  onSwitchChange,
  onPress,
}: SettingRowProps) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={styles.settingRow}
      accessibilityRole={isSwitch ? "none" : "button"}
      accessibilityLabel={isSwitch ? undefined : `${label}${value ? `, ${value}` : ""}`}
    >
      <View
        style={[styles.settingIcon, { backgroundColor: withOpacity(theme.primary, 0.08) }]}
        importantForAccessibility="no"
      >
        <Ionicons name={icon} size={20} color={theme.primary} />
      </View>
      <Text style={[styles.settingLabel, { color: theme.text }]}>{label}</Text>
      {isSwitch ? (
        <Switch
          value={switchValue}
          onValueChange={(v) => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onSwitchChange?.(v);
          }}
          trackColor={{ false: theme.surfaceVariant, true: withOpacity(theme.primary, 0.38) }}
          thumbColor={switchValue ? theme.primary : theme.textTertiary}
          accessibilityLabel={label}
        />
      ) : (
        <View style={styles.settingRight}>
          {value && (
            <Text style={[styles.settingValue, { color: theme.textSecondary }]}>
              {value}
            </Text>
          )}
          <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} />
        </View>
      )}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const theme = useTheme();
  const { t } = useTranslation("profile");
  const { i18n } = useTranslation();
  const themeMode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  const [notifications, setNotifications] = useState(() => Preferences.getNotificationsEnabled());
  const [aiCoach, setAiCoach] = useState(() => Preferences.getAiCoachEnabled());

  const handleNotificationsChange = useCallback((enabled: boolean) => {
    setNotifications(enabled);
    Preferences.setNotificationsEnabled(enabled);
    if (enabled) {
      void notificationService.rescheduleAll();
    } else {
      void notificationService.cancelAll();
    }
  }, []);

  const handleAiCoachChange = useCallback((enabled: boolean) => {
    setAiCoach(enabled);
    Preferences.setAiCoachEnabled(enabled);
  }, []);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const result = await getStats();
      setStats(result);
    } catch (err) {
      setStatsError(
        err instanceof Error ? err.message : t("statsError"),
      );
    } finally {
      setStatsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const formatStatValue = (value: number | undefined): string => {
    if (value === undefined) return "0";
    return String(value);
  };

  const currentLanguage = i18n.language === "en" ? t("languageEnglish") : t("languageSpanish");

  const handleLanguageToggle = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const nextLang = i18n.language === "es" ? "en" : "es";
    void i18n.changeLanguage(nextLang);
  };

  return (
    <ScreenContainer>
      <ScreenHeader title={t("title")} />

      {/* Stats Summary */}
      <View style={styles.statsRow}>
        {statsLoading ? (
          <View style={styles.statsLoadingContainer}>
            <ActivityIndicator size="small" color={theme.primary} />
          </View>
        ) : statsError ? (
          <View style={styles.statsLoadingContainer}>
            <Text style={[styles.statsErrorText, { color: theme.textTertiary }]}>
              {statsError}
            </Text>
          </View>
        ) : (
          [
            { value: formatStatValue(stats?.totalNights), label: t("statNights"), icon: "moon" as const },
            { value: formatStatValue(stats?.avgSleepScore), label: t("statAvgScore"), icon: "star" as const },
            { value: formatStatValue(stats?.totalAffirmationsViewed), label: t("statAffirmations"), icon: "sunny" as const },
            { value: formatStatValue(stats?.totalGratitudeEntries), label: t("statGratitudes"), icon: "heart" as const },
          ].map((stat) => (
            <Card key={stat.label} style={styles.statCard}>
              <Ionicons name={stat.icon} size={18} color={theme.primary} />
              <Text style={[styles.statValue, { color: theme.text }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{stat.label}</Text>
            </Card>
          ))
        )}
      </View>

      {/* Sleep Patterns */}
      <SleepPatterns />

      {/* General Settings */}
      <SectionTitle title={t("general")} />
      <Card style={styles.settingsCard}>
        <SettingRow
          icon="color-palette-outline"
          label={t("theme")}
          value={themeMode === "auto" ? t("themeAuto") : themeMode === "dark" ? t("themeDark") : t("themeLight")}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            const modes = ["auto", "light", "dark"] as const;
            const idx = modes.indexOf(themeMode);
            const next = modes[(idx + 1) % modes.length] ?? "auto";
            setThemeMode(next);
          }}
        />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="language-outline" label={t("language")} value={currentLanguage} onPress={handleLanguageToggle} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="time-outline" label={t("chronotype")} value={t("chronotypeIntermediate")} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="globe-outline" label={t("timezone")} value={t("timezoneAuto")} />
      </Card>

      {/* Notifications */}
      <SectionTitle title={t("notifications")} />
      <Card style={styles.settingsCard}>
        <SettingRow icon="notifications-outline" label={t("notifications")} isSwitch switchValue={notifications} onSwitchChange={handleNotificationsChange} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="bed-outline" label={t("sleepReminder")} value="22:30" />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="sunny-outline" label={t("morningAffirmation")} value={t("afterWake")} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="heart-outline" label={t("gratitudeReminder")} value={t("gratitudeDays")} />
      </Card>

      {/* AI & Privacy */}
      <SectionTitle title={t("aiAndPrivacy")} />
      <Card style={styles.settingsCard}>
        <SettingRow icon="sparkles-outline" label={t("aiCoach")} isSwitch switchValue={aiCoach} onSwitchChange={handleAiCoachChange} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="shield-checkmark-outline" label={t("privacy")} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="download-outline" label={t("exportData")} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="trash-outline" label={t("deleteAccount")} />
      </Card>

      {/* About */}
      <SectionTitle title={t("about")} />
      <Card style={styles.settingsCard}>
        <SettingRow icon="information-circle-outline" label={t("version")} value="0.1.0" />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="document-text-outline" label={t("licenses")} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="help-circle-outline" label={t("help")} />
      </Card>

      <Text style={[styles.footer, { color: theme.textTertiary }]}>{t("footer")}</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 24 },
  statsLoadingContainer: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 24 },
  statsErrorText: { fontSize: 12, textAlign: "center" },
  statCard: { flex: 1, alignItems: "center", paddingVertical: 14, paddingHorizontal: 4, gap: 4 },
  statValue: { fontSize: 22, fontWeight: "bold" },
  statLabel: { fontSize: 10, textAlign: "center" },
  settingsCard: { padding: 0, marginBottom: 24, overflow: "hidden" },
  settingRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, minHeight: 52 },
  settingIcon: { width: 34, height: 34, borderRadius: 8, alignItems: "center", justifyContent: "center", marginRight: 12 },
  settingLabel: { flex: 1, fontSize: 15 },
  settingRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  settingValue: { fontSize: 14 },
  divider: { height: 1, marginLeft: 62 },
  footer: { textAlign: "center", fontSize: 12, marginTop: 8, marginBottom: 20 },
});
