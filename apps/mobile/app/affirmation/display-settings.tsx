import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import * as Haptics from "expo-haptics";

import { withOpacity } from "@amanecer/shared-utils";

import {
  getSurfaceSettings,
  updateSurfaceSettings,
  type SurfaceSettings,
} from "../../features/affirmations/services/displayService";
import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { useTheme } from "../../shared/theme/ThemeProvider";

type SurfaceKey = keyof SurfaceSettings;

type SurfaceInfo = {
  key: SurfaceKey;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
  instructions: string | null;
};

const SURFACES: SurfaceInfo[] = [
  {
    key: "wallpaper",
    icon: "phone-portrait-outline",
    label: "Wallpaper",
    description: "Cambia tu fondo de pantalla con la afirmacion del dia",
    instructions: null,
  },
  {
    key: "notification",
    icon: "notifications-outline",
    label: "Notificacion",
    description: "Recibe tu afirmacion como notificacion",
    instructions: null,
  },
  {
    key: "alarm",
    icon: "alarm-outline",
    label: "Alarma",
    description: "Escribe la afirmacion para apagar la alarma",
    instructions: null,
  },
  {
    key: "widget",
    icon: "grid-outline",
    label: "Widget",
    description: "Muestra la afirmacion en tu pantalla de inicio",
    instructions:
      "Para agregar el widget: manten presionada la pantalla de inicio > Widgets > Amanecer",
  },
  {
    key: "aod",
    icon: "eye-outline",
    label: "Always-on Display",
    description: "Muestra la afirmacion en tu pantalla siempre encendida",
    instructions:
      "Requiere que AOD este habilitado en Ajustes del sistema. Puede consumir bateria adicional.",
  },
  {
    key: "lockScreen",
    icon: "lock-closed-outline",
    label: "Pantalla de bloqueo",
    description: "Muestra la afirmacion en tu pantalla de bloqueo",
    instructions:
      "Se mostrara como notificacion fija en la pantalla de bloqueo.",
  },
];

export default function DisplaySettingsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [settings, setSettings] = useState<SurfaceSettings>(
    getSurfaceSettings,
  );

  const handleToggle = useCallback(
    (key: SurfaceKey) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const newValue = !settings[key];
      const updated = { ...settings, [key]: newValue };
      setSettings(updated);
      updateSurfaceSettings({ [key]: newValue });
    },
    [settings],
  );

  return (
    <ScreenContainer>
      <ScreenHeader
        title="Superficies"
        action={
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Cerrar"
            style={styles.closeButton}
          >
            <Ionicons name="close" size={24} color={theme.text} />
          </Pressable>
        }
      />

      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        Elige donde ver tu afirmacion del dia
      </Text>

      {SURFACES.map((surface) => {
        const isEnabled = settings[surface.key];
        return (
          <Card
            key={surface.key}
            style={[
              styles.surfaceCard,
              isEnabled && {
                backgroundColor: withOpacity(theme.primary, 0.04),
              },
            ]}
          >
            <View style={styles.surfaceRow}>
              <View
                style={[
                  styles.iconContainer,
                  {
                    backgroundColor: isEnabled
                      ? withOpacity(theme.primary, 0.12)
                      : withOpacity(theme.textTertiary, 0.08),
                  },
                ]}
              >
                <Ionicons
                  name={surface.icon}
                  size={22}
                  color={isEnabled ? theme.primary : theme.textTertiary}
                />
              </View>

              <View style={styles.surfaceContent}>
                <Text
                  style={[
                    styles.surfaceLabel,
                    {
                      color: isEnabled ? theme.text : theme.textSecondary,
                    },
                  ]}
                >
                  {surface.label}
                </Text>
                <Text
                  style={[
                    styles.surfaceDescription,
                    { color: theme.textSecondary },
                  ]}
                >
                  {surface.description}
                </Text>
              </View>

              <Switch
                value={isEnabled}
                onValueChange={() => handleToggle(surface.key)}
                trackColor={{
                  false: withOpacity(theme.textTertiary, 0.2),
                  true: withOpacity(theme.primary, 0.4),
                }}
                thumbColor={isEnabled ? theme.primary : theme.textTertiary}
                accessibilityLabel={`${isEnabled ? "Desactivar" : "Activar"} ${surface.label}`}
              />
            </View>

            {isEnabled && surface.instructions ? (
              <View
                style={[
                  styles.instructionsBox,
                  {
                    backgroundColor: withOpacity(theme.primary, 0.06),
                    borderColor: withOpacity(theme.primary, 0.15),
                  },
                ]}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={theme.primary}
                />
                <Text
                  style={[
                    styles.instructionsText,
                    { color: theme.textSecondary },
                  ]}
                >
                  {surface.instructions}
                </Text>
              </View>
            ) : null}
          </Card>
        );
      })}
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
  subtitle: {
    fontSize: 14,
    marginBottom: 20,
  },
  surfaceCard: {
    marginBottom: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  surfaceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  surfaceContent: {
    flex: 1,
    gap: 2,
  },
  surfaceLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
  surfaceDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  instructionsBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  instructionsText: {
    fontSize: 12,
    lineHeight: 17,
    flex: 1,
  },
});
