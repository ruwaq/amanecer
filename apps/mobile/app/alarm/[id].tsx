import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";

import { colors } from "@amanecer/ui";
import { formatTime, withOpacity } from "@amanecer/shared-utils";
import type { CaptchaType } from "@amanecer/shared-types";

import { useSleepStore } from "../../features/sleep/stores/sleepStore";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";

const DAY_LABELS = ["D", "L", "M", "X", "J", "V", "S"];

const CAPTCHA_OPTIONS: {
  type: CaptchaType;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
}[] = [
  {
    type: "affirmation_write",
    label: "Escribir afirmacion",
    icon: "pencil-outline",
    description: "Escribe una afirmacion positiva",
  },
  {
    type: "affirmation_speak",
    label: "Decir afirmacion",
    icon: "mic-outline",
    description: "Di una afirmacion en voz alta",
  },
  {
    type: "math",
    label: "Matematicas",
    icon: "calculator-outline",
    description: "Resuelve operaciones simples",
  },
  {
    type: "shake",
    label: "Agitar",
    icon: "phone-portrait-outline",
    description: "Agita el telefono para despertar",
  },
];

const SMART_WAKE_OPTIONS = [0, 15, 20, 30, 45];
const VOLUME_RAMP_OPTIONS = [3, 5, 10];
const SNOOZE_DURATION_OPTIONS = [5, 9, 15];
const MAX_SNOOZE_OPTIONS = [1, 2, 3, 5];

export default function EditAlarmScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const alarms = useSleepStore((s) => s.alarms);
  const updateAlarm = useSleepStore((s) => s.updateAlarm);
  const removeAlarm = useSleepStore((s) => s.removeAlarm);

  const alarm = alarms.find((a) => a.id === id);

  // Form state initialized from existing alarm
  const [hour, setHour] = useState(alarm?.hour ?? 7);
  const [minute, setMinute] = useState(alarm?.minute ?? 0);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(alarm?.daysOfWeek ?? []);
  const [captchaType, setCaptchaType] = useState<CaptchaType>(
    alarm?.captchaType ?? "affirmation_write",
  );
  const [smartWakeWindow, setSmartWakeWindow] = useState(alarm?.smartWakeWindow ?? 20);
  const [vibrate, setVibrate] = useState(alarm?.vibrate ?? true);
  const [gradualVolume, setGradualVolume] = useState(alarm?.gradualVolume ?? true);
  const [gradualVolumeMinutes, setGradualVolumeMinutes] = useState(
    alarm?.gradualVolumeMinutes ?? 5,
  );
  const [snoozeDuration, setSnoozeDuration] = useState(alarm?.snoozeDuration ?? 9);
  const [maxSnoozes, setMaxSnoozes] = useState(alarm?.maxSnoozes ?? 3);
  const [label, setLabel] = useState(alarm?.label ?? "");
  const [isSaving, setIsSaving] = useState(false);

  if (!alarm || !id) {
    return (
      <ScreenContainer>
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>
            Alarma no encontrada
          </Text>
          <Button
            title="Volver"
            variant="ghost"
            onPress={() => router.back()}
          />
        </View>
      </ScreenContainer>
    );
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateAlarm(id, {
        hour,
        minute,
        label: label.trim() || "Alarma",
        daysOfWeek,
        vibrate,
        captchaType,
        smartWakeWindow,
        gradualVolume,
        gradualVolumeMinutes,
        snoozeDuration,
        maxSnoozes,
      });
      router.back();
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error ? err.message : "No se pudo actualizar la alarma",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Eliminar alarma",
      "Esta accion no se puede deshacer. Quieres eliminar esta alarma?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            setIsSaving(true);
            try {
              await removeAlarm(id);
              router.back();
            } catch (err) {
              Alert.alert(
                "Error",
                err instanceof Error
                  ? err.message
                  : "No se pudo eliminar la alarma",
              );
            } finally {
              setIsSaving(false);
            }
          },
        },
      ],
    );
  };

  const toggleDay = (dayIndex: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(dayIndex)
        ? prev.filter((d) => d !== dayIndex)
        : [...prev, dayIndex].sort(),
    );
  };

  const selectAllDays = () => {
    setDaysOfWeek([0, 1, 2, 3, 4, 5, 6]);
  };

  const adjustHour = (delta: number) => {
    setHour((prev) => {
      const next = prev + delta;
      if (next < 0) return 23;
      if (next > 23) return 0;
      return next;
    });
  };

  const adjustMinute = (delta: number) => {
    setMinute((prev) => {
      const next = prev + delta;
      if (next < 0) return 59;
      if (next > 59) return 0;
      return next;
    });
  };

  const getDaysLabel = () => {
    if (daysOfWeek.length === 0) return "Una vez";
    if (daysOfWeek.length === 7) return "Todos los dias";
    if (
      daysOfWeek.length === 5 &&
      [1, 2, 3, 4, 5].every((d) => daysOfWeek.includes(d))
    ) {
      return "Dias de semana";
    }
    return daysOfWeek.map((d) => DAY_LABELS[d]).join(", ");
  };

  const handleToggleDay = (dayIndex: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleDay(dayIndex);
  };

  return (
    <ScreenContainer scrollable={false}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Cerrar"
        >
          <Ionicons name="close" size={28} color={theme.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: theme.text }]}>
          Editar alarma
        </Text>
        <Pressable
          onPress={handleDelete}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Eliminar alarma"
        >
          <Ionicons name="trash-outline" size={24} color={colors.error} />
        </Pressable>
      </View>

      {/* Time Picker */}
      <Card variant="elevated" style={styles.timeCard}>
        <Text style={[styles.timeDisplay, { color: theme.primary }]}>
          {formatTime(hour, minute)}
        </Text>
        <View style={styles.timeControls}>
          {/* Hour controls */}
          <View style={styles.timeColumn}>
            <Pressable
              onPress={() => adjustHour(1)}
              style={[
                styles.timeButton,
                { backgroundColor: withOpacity(theme.primary, 0.1) },
              ]}
            >
              <Ionicons name="chevron-up" size={24} color={theme.primary} />
            </Pressable>
            <Text style={[styles.timeUnit, { color: theme.textSecondary }]}>
              Hora
            </Text>
            <Pressable
              onPress={() => adjustHour(-1)}
              style={[
                styles.timeButton,
                { backgroundColor: withOpacity(theme.primary, 0.1) },
              ]}
            >
              <Ionicons name="chevron-down" size={24} color={theme.primary} />
            </Pressable>
          </View>

          <Text style={[styles.timeSeparator, { color: theme.textTertiary }]}>:</Text>

          {/* Minute controls */}
          <View style={styles.timeColumn}>
            <Pressable
              onPress={() => adjustMinute(5)}
              style={[
                styles.timeButton,
                { backgroundColor: withOpacity(theme.primary, 0.1) },
              ]}
            >
              <Ionicons name="chevron-up" size={24} color={theme.primary} />
            </Pressable>
            <Text style={[styles.timeUnit, { color: theme.textSecondary }]}>
              Min
            </Text>
            <Pressable
              onPress={() => adjustMinute(-5)}
              style={[
                styles.timeButton,
                { backgroundColor: withOpacity(theme.primary, 0.1) },
              ]}
            >
              <Ionicons name="chevron-down" size={24} color={theme.primary} />
            </Pressable>
          </View>
        </View>
      </Card>

      {/* Days of Week */}
      <SectionTitle
        title="Repetir"
        action={
          <Pressable
            onPress={selectAllDays}
            accessibilityRole="button"
            accessibilityLabel="Seleccionar todos los días"
          >
            <Text style={[styles.linkText, { color: theme.primary }]}>
              Todos
            </Text>
          </Pressable>
        }
      />
      <View style={styles.daysRow}>
        {DAY_LABELS.map((dayLabel, index) => {
          const isActive = daysOfWeek.includes(index);
          return (
            <Pressable
              key={dayLabel}
              onPress={() => handleToggleDay(index)}
              accessibilityRole="button"
              accessibilityLabel={`${dayLabel}, ${isActive ? "seleccionado" : "no seleccionado"}`}
              accessibilityState={{ selected: isActive }}
              style={[
                styles.dayButton,
                {
                  backgroundColor: isActive
                    ? theme.primary
                    : withOpacity(theme.primary, 0.08),
                  borderWidth: isActive ? 0 : 1,
                  borderColor: isActive ? "transparent" : withOpacity(theme.primary, 0.2),
                },
              ]}
            >
              <Text
                style={[
                  styles.dayButtonText,
                  {
                    color: isActive ? theme.primaryText : theme.textSecondary,
                    fontWeight: isActive ? "700" : "400",
                  },
                ]}
              >
                {dayLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.daysLabel, { color: theme.textTertiary }]}>
        {getDaysLabel()}
      </Text>

      {/* CAPTCHA Type */}
      <SectionTitle title="Desafio para despertar" />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.captchaScroll}
      >
        {CAPTCHA_OPTIONS.map((option) => {
          const isSelected = captchaType === option.type;
          return (
            <Pressable
              key={option.type}
              onPress={() => setCaptchaType(option.type)}
              style={[
                styles.captchaCard,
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
              <Ionicons
                name={option.icon}
                size={28}
                color={isSelected ? theme.primary : theme.textSecondary}
              />
              <Text
                style={[
                  styles.captchaLabel,
                  {
                    color: isSelected ? theme.primary : theme.text,
                    fontWeight: isSelected ? "600" : "400",
                  },
                ]}
              >
                {option.label}
              </Text>
              <Text
                style={[
                  styles.captchaDescription,
                  { color: theme.textTertiary },
                ]}
                numberOfLines={2}
              >
                {option.description}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Smart Wake */}
      <SectionTitle title="Smart Wake" />
      <Card style={styles.settingCard}>
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Ionicons name="sunny-outline" size={20} color={theme.textSecondary} />
            <Text style={[styles.settingLabel, { color: theme.text }]}>
              Despertar inteligente
            </Text>
          </View>
          <Switch
            value={smartWakeWindow > 0}
            onValueChange={(enabled) => setSmartWakeWindow(enabled ? 20 : 0)}
            trackColor={{
              false: theme.surfaceVariant,
              true: withOpacity(theme.primary, 0.38),
            }}
            thumbColor={smartWakeWindow > 0 ? theme.primary : theme.textTertiary}
          />
        </View>
        {smartWakeWindow > 0 && (
          <>
            <Text style={[styles.settingHint, { color: theme.textTertiary }]}>
              Detecta sueno ligero y te despierta en el mejor momento
            </Text>
            <View style={styles.optionsRow}>
              {SMART_WAKE_OPTIONS.filter((v) => v > 0).map((windowMin) => (
                <Pressable
                  key={windowMin}
                  onPress={() => setSmartWakeWindow(windowMin)}
                  style={[
                    styles.optionChip,
                    {
                      backgroundColor:
                        smartWakeWindow === windowMin
                          ? theme.primary
                          : withOpacity(theme.primary, 0.08),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      {
                        color:
                          smartWakeWindow === windowMin
                            ? theme.primaryText
                            : theme.textSecondary,
                      },
                    ]}
                  >
                    {windowMin} min
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </Card>

      {/* Sound & Vibration */}
      <SectionTitle title="Sonido y vibracion" />
      <Card style={styles.settingCard}>
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Ionicons
              name="phone-portrait-outline"
              size={20}
              color={theme.textSecondary}
            />
            <Text style={[styles.settingLabel, { color: theme.text }]}>
              Vibracion
            </Text>
          </View>
          <Switch
            value={vibrate}
            onValueChange={setVibrate}
            trackColor={{
              false: theme.surfaceVariant,
              true: withOpacity(theme.primary, 0.38),
            }}
            thumbColor={vibrate ? theme.primary : theme.textTertiary}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />

        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Ionicons
              name="volume-high-outline"
              size={20}
              color={theme.textSecondary}
            />
            <Text style={[styles.settingLabel, { color: theme.text }]}>
              Volumen gradual
            </Text>
          </View>
          <Switch
            value={gradualVolume}
            onValueChange={setGradualVolume}
            trackColor={{
              false: theme.surfaceVariant,
              true: withOpacity(theme.primary, 0.38),
            }}
            thumbColor={gradualVolume ? theme.primary : theme.textTertiary}
          />
        </View>
        {gradualVolume && (
          <View style={styles.optionsRow}>
            {VOLUME_RAMP_OPTIONS.map((rampMin) => (
              <Pressable
                key={rampMin}
                onPress={() => setGradualVolumeMinutes(rampMin)}
                style={[
                  styles.optionChip,
                  {
                    backgroundColor:
                      gradualVolumeMinutes === rampMin
                        ? theme.primary
                        : withOpacity(theme.primary, 0.08),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.optionChipText,
                    {
                      color:
                        gradualVolumeMinutes === rampMin
                          ? theme.primaryText
                          : theme.textSecondary,
                    },
                  ]}
                >
                  {rampMin} min
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </Card>

      {/* Snooze */}
      <SectionTitle title="Repetir (Snooze)" />
      <Card style={styles.settingCard}>
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Ionicons name="time-outline" size={20} color={theme.textSecondary} />
            <Text style={[styles.settingLabel, { color: theme.text }]}>
              Permitir snooze
            </Text>
          </View>
          <Switch
            value={maxSnoozes > 0}
            onValueChange={(enabled) => setMaxSnoozes(enabled ? 3 : 0)}
            trackColor={{
              false: theme.surfaceVariant,
              true: withOpacity(theme.primary, 0.38),
            }}
            thumbColor={maxSnoozes > 0 ? theme.primary : theme.textTertiary}
          />
        </View>
        {maxSnoozes > 0 && (
          <>
            <Text style={[styles.optionGroupLabel, { color: theme.textSecondary }]}>
              Duracion
            </Text>
            <View style={styles.optionsRow}>
              {SNOOZE_DURATION_OPTIONS.map((dur) => (
                <Pressable
                  key={dur}
                  onPress={() => setSnoozeDuration(dur)}
                  style={[
                    styles.optionChip,
                    {
                      backgroundColor:
                        snoozeDuration === dur
                          ? theme.primary
                          : withOpacity(theme.primary, 0.08),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      {
                        color:
                          snoozeDuration === dur
                            ? theme.primaryText
                            : theme.textSecondary,
                      },
                    ]}
                  >
                    {dur} min
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.optionGroupLabel, { color: theme.textSecondary }]}>
              Maximo de repeticiones
            </Text>
            <View style={styles.optionsRow}>
              {MAX_SNOOZE_OPTIONS.map((max) => (
                <Pressable
                  key={max}
                  onPress={() => setMaxSnoozes(max)}
                  style={[
                    styles.optionChip,
                    {
                      backgroundColor:
                        maxSnoozes === max
                          ? theme.primary
                          : withOpacity(theme.primary, 0.08),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionChipText,
                      {
                        color:
                          maxSnoozes === max
                            ? theme.primaryText
                            : theme.textSecondary,
                      },
                    ]}
                  >
                    {max}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </Card>

      {/* Label */}
      <SectionTitle title="Etiqueta" />
      <Card style={styles.settingCard}>
        <TextInput
          value={label}
          onChangeText={setLabel}
          placeholder="Nombre de la alarma"
          placeholderTextColor={theme.textTertiary}
          style={[styles.textInput, { color: theme.text }]}
          maxLength={50}
          accessibilityLabel="Nombre de la alarma"
        />
      </Card>

      {/* Save & Delete Buttons */}
      <View style={styles.footer}>
        <Button
          title={isSaving ? "Guardando..." : "Guardar cambios"}
          onPress={handleSave}
          variant="primary"
          size="lg"
          disabled={isSaving}
        />
        <Button
          title="Eliminar alarma"
          onPress={handleDelete}
          variant="ghost"
          size="md"
          disabled={isSaving}
          style={styles.deleteButton}
        />
      </View>
      </ScrollView>
      </KeyboardAvoidingView>

      {isSaving && (
        <View style={[styles.loadingOverlay, { backgroundColor: theme.overlay }]}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 80,
  },
  errorText: {
    fontSize: 16,
    textAlign: "center",
  },
  timeCard: {
    alignItems: "center",
    marginBottom: 24,
    paddingVertical: 24,
  },
  timeDisplay: {
    fontSize: 64,
    fontWeight: "bold",
    letterSpacing: -2,
    marginBottom: 16,
  },
  timeControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  timeColumn: {
    alignItems: "center",
    gap: 8,
  },
  timeButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  timeUnit: {
    fontSize: 12,
    fontWeight: "500",
  },
  timeSeparator: {
    fontSize: 32,
    fontWeight: "bold",
  },
  daysRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  dayButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  dayButtonText: {
    fontSize: 14,
  },
  daysLabel: {
    fontSize: 13,
    marginBottom: 20,
  },
  captchaScroll: {
    gap: 12,
    paddingBottom: 4,
    marginBottom: 20,
  },
  captchaCard: {
    width: 140,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  captchaLabel: {
    fontSize: 14,
  },
  captchaDescription: {
    fontSize: 12,
  },
  settingCard: {
    marginBottom: 20,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  settingInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: "500",
  },
  settingHint: {
    fontSize: 12,
    marginTop: 8,
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  optionGroupLabel: {
    fontSize: 13,
    marginTop: 14,
    marginBottom: 8,
  },
  optionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    flexWrap: "wrap",
  },
  optionChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  optionChipText: {
    fontSize: 14,
    fontWeight: "500",
  },
  textInput: {
    fontSize: 16,
    padding: 0,
  },
  linkText: {
    fontSize: 14,
    fontWeight: "600",
  },
  footer: {
    marginTop: 8,
    marginBottom: 20,
    gap: 12,
  },
  deleteButton: {
    alignSelf: "center",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
});
