import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useState } from "react";

import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { useTheme, useThemeStore } from "../../shared/theme/ThemeProvider";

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
    <Pressable onPress={onPress} style={styles.settingRow}>
      <View style={[styles.settingIcon, { backgroundColor: theme.primary + "15" }]}>
        <Ionicons name={icon} size={20} color={theme.primary} />
      </View>
      <Text style={[styles.settingLabel, { color: theme.text }]}>{label}</Text>
      {isSwitch ? (
        <Switch
          value={switchValue}
          onValueChange={onSwitchChange}
          trackColor={{ false: theme.surfaceVariant, true: theme.primary + "60" }}
          thumbColor={switchValue ? theme.primary : theme.textTertiary}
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

  return (
    <ScreenContainer>
      <Text style={[styles.header, { color: theme.text }]}>Perfil</Text>

      {/* Stats Summary */}
      <View style={styles.statsRow}>
        {[
          { value: "12", label: "Noches", icon: "moon" as const },
          { value: "85", label: "Score prom.", icon: "star" as const },
          { value: "47", label: "Afirmaciones", icon: "sunny" as const },
          { value: "18", label: "Gratitudes", icon: "heart" as const },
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
      <Text style={[styles.sectionTitle, { color: theme.text }]}>General</Text>
      <Card style={styles.settingsCard}>
        <SettingRow
          icon="color-palette-outline"
          label="Tema"
          value={themeMode === "auto" ? "Auto" : themeMode === "dark" ? "Oscuro" : "Claro"}
          onPress={() => {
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
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Notificaciones</Text>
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
      <Text style={[styles.sectionTitle, { color: theme.text }]}>IA y Privacidad</Text>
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
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Acerca de</Text>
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
  header: {
    fontSize: 30,
    fontWeight: "bold",
    marginTop: 16,
    marginBottom: 20,
  },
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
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
