import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useState } from "react";
import * as Haptics from "expo-haptics";

import { withOpacity } from "@amanecer/shared-utils";

import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { useThemeStore } from "../../shared/stores/themeStore";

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
  const themeMode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  const [notifications, setNotifications] = useState(true);
  const [aiCoach, setAiCoach] = useState(true);

  // Placeholder for real stats — will be replaced with aggregate queries
  const PENDING_STAT = "\u2014";

  return (
    <ScreenContainer>
      <ScreenHeader title="Perfil" />

      {/* Stats Summary */}
      <View style={styles.statsRow}>
        {[
          { value: PENDING_STAT, label: "Noches", icon: "moon" as const },
          { value: PENDING_STAT, label: "Score prom.", icon: "star" as const },
          { value: PENDING_STAT, label: "Afirmaciones", icon: "sunny" as const },
          { value: PENDING_STAT, label: "Gratitudes", icon: "heart" as const },
        ].map((stat) => (
          <Card key={stat.label} style={styles.statCard}>
            <Ionicons name={stat.icon} size={18} color={theme.primary} />
            <Text style={[styles.statValue, { color: theme.text }]}>
              {stat.value}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
              {stat.label}
            </Text>
          </Card>
        ))}
      </View>

      {/* General Settings */}
      <SectionTitle title="General" />
      <Card style={styles.settingsCard}>
        <SettingRow
          icon="color-palette-outline"
          label="Tema"
          value={themeMode === "auto" ? "Auto" : themeMode === "dark" ? "Oscuro" : "Claro"}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            const modes = ["auto", "light", "dark"] as const;
            const idx = modes.indexOf(themeMode);
            const next = modes[(idx + 1) % modes.length] ?? "auto";
            setThemeMode(next);
          }}
        />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="language-outline" label="Idioma" value="Español" />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="time-outline" label="Cronotipo" value="Intermedio" />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="globe-outline" label="Zona horaria" value="Auto" />
      </Card>

      {/* Notifications */}
      <SectionTitle title="Notificaciones" />
      <Card style={styles.settingsCard}>
        <SettingRow
          icon="notifications-outline"
          label="Notificaciones"
          isSwitch
          switchValue={notifications}
          onSwitchChange={setNotifications}
        />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow
          icon="bed-outline"
          label="Recordatorio de dormir"
          value="22:30"
        />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow
          icon="sunny-outline"
          label="Afirmación matutina"
          value="15min después"
        />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow
          icon="heart-outline"
          label="Gratitud"
          value="Mar, Jue, Sáb"
        />
      </Card>

      {/* AI & Privacy */}
      <SectionTitle title="IA y Privacidad" />
      <Card style={styles.settingsCard}>
        <SettingRow
          icon="sparkles-outline"
          label="Coach IA"
          isSwitch
          switchValue={aiCoach}
          onSwitchChange={setAiCoach}
        />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="shield-checkmark-outline" label="Privacidad" />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="download-outline" label="Exportar mis datos" />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="trash-outline" label="Eliminar cuenta" />
      </Card>

      {/* About */}
      <SectionTitle title="Acerca de" />
      <Card style={styles.settingsCard}>
        <SettingRow icon="information-circle-outline" label="Versión" value="0.1.0" />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="document-text-outline" label="Licencias" />
        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
        <SettingRow icon="help-circle-outline" label="Ayuda" />
      </Card>

      <Text style={[styles.footer, { color: theme.textTertiary }]}>
        Amanecer v0.1.0 — Hecho con cariño
      </Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 4,
    gap: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "bold",
  },
  statLabel: {
    fontSize: 10,
    textAlign: "center",
  },
  settingsCard: {
    padding: 0,
    marginBottom: 24,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 52,
  },
  settingIcon: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  settingLabel: {
    flex: 1,
    fontSize: 15,
  },
  settingRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  settingValue: {
    fontSize: 14,
  },
  divider: {
    height: 1,
    marginLeft: 62,
  },
  footer: {
    textAlign: "center",
    fontSize: 12,
    marginTop: 8,
    marginBottom: 20,
  },
});
