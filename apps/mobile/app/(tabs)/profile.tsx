import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";

import { withOpacity } from "@amanecer/shared-utils";

import {
  getStats,
  type ProfileStats,
} from "../../features/profile/services/statsService";
import { exportAllData } from "../../features/profile/services/exportService";
import { deleteAllData } from "../../features/profile/services/deleteService";
import { SleepPatterns } from "../../features/sleep/components/SleepPatterns";
import { Card } from "../../shared/components/Card";
import { FeatureErrorBoundary } from "../../shared/components/FeatureErrorBoundary";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { useThemeStore } from "../../shared/stores/themeStore";
import { Preferences } from "../../shared/services/storage";
import { notificationService } from "../../shared/services/notificationService";

// FIX 11: Add showChevron prop to SettingRow
type SettingRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  isSwitch?: boolean;
  switchValue?: boolean;
  onSwitchChange?: (v: boolean) => void;
  onPress?: () => void;
  showChevron?: boolean;
};

function SettingRow({
  icon,
  label,
  value,
  isSwitch,
  switchValue,
  onSwitchChange,
  onPress,
  showChevron = true,
}: SettingRowProps) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress && !isSwitch}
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
      <Text style={[styles.settingLabel, { color: theme.text }]} importantForAccessibility={isSwitch ? "no" : "auto"}>{label}</Text>
      {isSwitch ? (
        <Switch
          value={switchValue}
          onValueChange={(v) => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onSwitchChange?.(v);
          }}
          trackColor={{ false: theme.surfaceVariant, true: withOpacity(theme.primary, 0.38) }}
          thumbColor={switchValue ? theme.primary : theme.textTertiary}
          accessibilityRole="switch"
          accessibilityLabel={label}
          accessibilityState={{ checked: switchValue }}
        />
      ) : (
        <View style={styles.settingRight}>
          {value ? (
            <Text style={[styles.settingValue, { color: theme.textSecondary }]}>
              {value}
            </Text>
          ) : null}
          {showChevron && onPress ? (
            <Ionicons name="chevron-forward" size={18} color={theme.textTertiary} importantForAccessibility="no" />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

// Chronotype label map
const CHRONOTYPE_LABELS: Record<string, string> = {
  early_bird: "chronotypeEarlyBird",
  intermediate: "chronotypeIntermediate",
  night_owl: "chronotypeNightOwl",
};

// Morning delay label map
const DELAY_LABELS: Record<string, string> = {
  on_wake: "delayOnWake",
  "15min": "delay15min",
  "30min": "delay30min",
  "1h": "delay1h",
};

// Gratitude days label map
const GRATITUDE_LABELS: Record<string, string> = {
  mon_wed_fri: "gratitudeMonWedFri",
  tue_thu_sat: "gratitudeTueThuSat",
  every_day: "gratitudeEveryDay",
  twice_week: "gratitudeTwiceWeek",
};

const AFFIRM_FREQ_LABELS: Record<string, string> = {
  "1_per_day": "affirmFreq1",
  "2_per_day": "affirmFreq2",
  "3_per_day": "affirmFreq3",
  off: "affirmFreqOff",
};

export default function ProfileScreen() {
  const theme = useTheme();
  return (
    <FeatureErrorBoundary feature="profile" theme={theme}>
      <ProfileScreenContent />
    </FeatureErrorBoundary>
  );
}

function ProfileScreenContent() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("profile");
  const { i18n } = useTranslation();
  const themeMode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  const [notifications, setNotifications] = useState(() => Preferences.getNotificationsEnabled());
  const [aiCoach, setAiCoach] = useState(() => Preferences.getAiCoachEnabled());

  // FIX 1: Chronotype state
  const [chronotype, setChronotype] = useState(() => Preferences.getChronotype());

  // FIX 3: Bedtime reminder state
  const [bedtimeReminder, setBedtimeReminder] = useState(() => Preferences.getBedtimeReminder());

  // FIX 4: Morning affirmation delay state
  const [morningDelay, setMorningDelay] = useState(() => Preferences.getMorningAffirmationDelay());

  // FIX 5: Gratitude days state
  const [gratitudeDays, setGratitudeDays] = useState(() => Preferences.getGratitudeDays());

  // Affirmation notification frequency
  const [affirmFreq, setAffirmFreq] = useState(() => Preferences.getAffirmationFrequency());

  // App lock
  const [appLockEnabled, setAppLockEnabled] = useState(() => Preferences.getAppLockEnabled());

  // FIX 2: Detected timezone
  const detectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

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

  const handleAppLockChange = useCallback(async (enabled: boolean) => {
    if (enabled) {
      // Verify biometric is available before enabling
      const LocalAuth = await import("expo-local-authentication");
      const compatible = await LocalAuth.hasHardwareAsync();
      const enrolled = await LocalAuth.isEnrolledAsync();
      if (!compatible || !enrolled) {
        Alert.alert(t("appLock"), t("biometricNotAvailable"));
        return;
      }
      // Verify identity before enabling
      const result = await LocalAuth.authenticateAsync({
        promptMessage: t("appLockVerify"),
        fallbackLabel: "PIN",
      });
      if (!result.success) return;
    }
    setAppLockEnabled(enabled);
    Preferences.setAppLockEnabled(enabled);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [t]);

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
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const nextLang = i18n.language === "es" ? "en" : "es";
    void i18n.changeLanguage(nextLang);
  };

  // FIX 1: Chronotype selector
  const handleChronotypePress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(t("selectChronotype"), undefined, [
      {
        text: t("chronotypeEarlyBird"),
        onPress: () => {
          setChronotype("early_bird");
          Preferences.setChronotype("early_bird");
          void notificationService.rescheduleAll();
        },
      },
      {
        text: t("chronotypeIntermediate"),
        onPress: () => {
          setChronotype("intermediate");
          Preferences.setChronotype("intermediate");
          void notificationService.rescheduleAll();
        },
      },
      {
        text: t("chronotypeNightOwl"),
        onPress: () => {
          setChronotype("night_owl");
          Preferences.setChronotype("night_owl");
          void notificationService.rescheduleAll();
        },
      },
    ]);
  };

  // FIX 3: Bedtime reminder selector
  const handleBedtimeReminderPress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const options = ["21:00", "21:30", "22:00", "22:30", "23:00", "23:30"];
    Alert.alert(t("selectBedtimeReminder"), undefined, [
      ...options.map((time) => ({
        text: time,
        onPress: () => {
          setBedtimeReminder(time);
          Preferences.setBedtimeReminder(time);
          void notificationService.rescheduleAll();
        },
      })),
      { text: t("cancel"), style: "cancel" as const },
    ]);
  };

  // FIX 4: Morning affirmation delay selector
  const handleMorningDelayPress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const options: Array<{ key: string; label: string }> = [
      { key: "on_wake", label: t("delayOnWake") },
      { key: "15min", label: t("delay15min") },
      { key: "30min", label: t("delay30min") },
      { key: "1h", label: t("delay1h") },
    ];
    Alert.alert(t("selectMorningDelay"), undefined, [
      ...options.map((opt) => ({
        text: opt.label,
        onPress: () => {
          setMorningDelay(opt.key);
          Preferences.setMorningAffirmationDelay(opt.key);
          void notificationService.rescheduleAll();
        },
      })),
      { text: t("cancel"), style: "cancel" as const },
    ]);
  };

  // FIX 5: Gratitude days selector
  const handleGratitudeDaysPress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const options: Array<{ key: string; label: string }> = [
      { key: "mon_wed_fri", label: t("gratitudeMonWedFri") },
      { key: "tue_thu_sat", label: t("gratitudeTueThuSat") },
      { key: "every_day", label: t("gratitudeEveryDay") },
      { key: "twice_week", label: t("gratitudeTwiceWeek") },
    ];
    Alert.alert(t("selectGratitudeDays"), undefined, [
      ...options.map((opt) => ({
        text: opt.label,
        onPress: () => {
          setGratitudeDays(opt.key);
          Preferences.setGratitudeDays(opt.key);
          void notificationService.rescheduleAll();
        },
      })),
      { text: t("cancel"), style: "cancel" as const },
    ]);
  };

  const handleAffirmFreqPress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const options: Array<{ key: string; label: string }> = [
      { key: "1_per_day", label: t("affirmFreq1") },
      { key: "2_per_day", label: t("affirmFreq2") },
      { key: "3_per_day", label: t("affirmFreq3") },
      { key: "off", label: t("affirmFreqOff") },
    ];
    Alert.alert(t("selectAffirmFreq"), undefined, [
      ...options.map((opt) => ({
        text: opt.label,
        onPress: () => {
          setAffirmFreq(opt.key);
          Preferences.setAffirmationFrequency(opt.key);
          void notificationService.rescheduleAll();
        },
      })),
      { text: t("cancel"), style: "cancel" as const },
    ]);
  };

  // FIX 7: Export data handler
  const handleExportData = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await exportAllData();
    } catch {
      Alert.alert(t("exportError"));
    }
  };

  // FIX 8: Delete account handler
  const handleDeleteAccount = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Alert.alert(t("deleteAccountTitle"), t("deleteAccountMessage"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("deleteAccountConfirm"),
        style: "destructive",
        onPress: () => {
          // Second confirmation (required by Apple/Google guidelines)
          Alert.alert(t("deleteAccountFinalTitle"), t("deleteAccountFinalMessage"), [
            { text: t("cancel"), style: "cancel" },
            {
              text: t("deleteAccountConfirm"),
              style: "destructive",
              onPress: async () => {
                try {
                  await deleteAllData();
                  router.replace("/(onboarding)/welcome");
                } catch {
                  Alert.alert(t("error"), t("deleteAccountError"));
                }
              },
            },
          ]);
        },
      },
    ]);
  };

  // Display value helpers
  const chronotypeLabel = t(CHRONOTYPE_LABELS[chronotype] ?? "chronotypeIntermediate");
  const morningDelayLabel = t(DELAY_LABELS[morningDelay] ?? "delay15min");
  const gratitudeDaysLabel = t(GRATITUDE_LABELS[gratitudeDays] ?? "gratitudeTueThuSat");
  const affirmFreqLabel = t(AFFIRM_FREQ_LABELS[affirmFreq] ?? "affirmFreq2");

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
            { value: formatStatValue(stats?.totalHabitCompletions), label: t("statHabits"), icon: "checkmark-circle" as const },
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
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            const modes = ["auto", "light", "dark"] as const;
            const idx = modes.indexOf(themeMode);
            const next = modes[(idx + 1) % modes.length] ?? "auto";
            setThemeMode(next);
          }}
        />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="language-outline" label={t("language")} value={currentLanguage} onPress={handleLanguageToggle} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* FIX 1: Chronotype — opens Alert */}
        <SettingRow icon="time-outline" label={t("chronotype")} value={chronotypeLabel} onPress={handleChronotypePress} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* FIX 2: Timezone — informational, no chevron */}
        <SettingRow icon="globe-outline" label={t("timezone")} value={detectedTimezone} showChevron={false} />
      </Card>

      {/* Notifications */}
      <SectionTitle title={t("notifications")} />
      <Card style={styles.settingsCard}>
        <SettingRow icon="notifications-outline" label={t("notifications")} isSwitch switchValue={notifications} onSwitchChange={handleNotificationsChange} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* FIX 3: Bedtime reminder — opens Alert */}
        <SettingRow icon="bed-outline" label={t("sleepReminder")} value={bedtimeReminder} onPress={handleBedtimeReminderPress} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* FIX 4: Morning affirmation — opens Alert */}
        <SettingRow icon="sunny-outline" label={t("morningAffirmation")} value={morningDelayLabel} onPress={handleMorningDelayPress} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* FIX 5: Gratitude days — opens Alert */}
        <SettingRow icon="heart-outline" label={t("gratitudeReminder")} value={gratitudeDaysLabel} onPress={handleGratitudeDaysPress} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* Affirmation notification frequency */}
        <SettingRow icon="sparkles-outline" label={t("affirmNotifications")} value={affirmFreqLabel} onPress={handleAffirmFreqPress} />
      </Card>

      {/* AI & Privacy */}
      <SectionTitle title={t("aiAndPrivacy")} />
      <Card style={styles.settingsCard}>
        <SettingRow icon="sparkles-outline" label={t("aiCoach")} isSwitch switchValue={aiCoach} onSwitchChange={handleAiCoachChange} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="lock-closed-outline" label={t("appLock")} isSwitch switchValue={appLockEnabled} onSwitchChange={handleAppLockChange} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* FIX 6: Privacy — navigates to settings screen */}
        <SettingRow icon="shield-checkmark-outline" label={t("privacy")} onPress={() => router.push("/settings/privacy")} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* FIX 7: Export data — calls export service */}
        <SettingRow icon="download-outline" label={t("exportData")} onPress={() => void handleExportData()} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* FIX 8: Delete account — confirmation Alert */}
        <SettingRow icon="trash-outline" label={t("deleteAccount")} onPress={handleDeleteAccount} />
      </Card>

      {/* About */}
      <SectionTitle title={t("about")} />
      <Card style={styles.settingsCard}>
        {/* FIX 11: Version row — no chevron, informational */}
        <SettingRow icon="information-circle-outline" label={t("version")} value="1.0.0" showChevron={false} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* FIX 9: Licenses — navigates to settings screen */}
        <SettingRow icon="document-text-outline" label={t("licenses")} onPress={() => router.push("/settings/licenses")} />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        {/* FIX 10: Help — navigates to settings screen */}
        <SettingRow icon="help-circle-outline" label={t("help")} onPress={() => router.push("/settings/help")} />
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
