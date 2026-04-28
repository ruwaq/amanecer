import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";

import { withOpacity } from "@amanecer/shared-utils";
import type { HabitFrequency } from "@amanecer/shared-types";

import { useHabitStore } from "../../features/habits/stores/habitStore";
import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { useTheme } from "../../shared/theme/ThemeProvider";

const HABIT_ICONS: { id: string; icon: string }[] = [
  { id: "meditation", icon: "flower-outline" },
  { id: "exercise", icon: "fitness-outline" },
  { id: "reading", icon: "book-outline" },
  { id: "water", icon: "water-outline" },
  { id: "journaling", icon: "create-outline" },
  { id: "sleep", icon: "moon-outline" },
  { id: "nutrition", icon: "nutrition-outline" },
  { id: "stretching", icon: "body-outline" },
  { id: "walking", icon: "walk-outline" },
  { id: "breathing", icon: "leaf-outline" },
  { id: "study", icon: "school-outline" },
  { id: "creative", icon: "color-palette-outline" },
];

const HABIT_COLORS = [
  "#F59E0B", // amber
  "#EF4444", // red
  "#10B981", // emerald
  "#8B5CF6", // violet
  "#EC4899", // pink
  "#F97316", // orange
  "#14B8A6", // teal
  "#84CC16", // lime
  "#D97706", // amber dark
  "#A78BFA", // lavender
];

const FREQUENCIES: { value: HabitFrequency; labelKey: string }[] = [
  { value: "daily", labelKey: "frequencyDaily" },
  { value: "weekdays", labelKey: "frequencyWeekdays" },
  { value: "weekends", labelKey: "frequencyWeekends" },
  { value: "custom", labelKey: "frequencyCustom" },
];

export default function CreateHabitScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("habits");
  const { t: tc } = useTranslation("common");
  const addHabit = useHabitStore((s) => s.addHabit);
  const isSaving = useHabitStore((s) => s.isSaving);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("checkmark-circle-outline");
  const [selectedColor, setSelectedColor] = useState(HABIT_COLORS[0]!);
  const [frequency, setFrequency] = useState<HabitFrequency>("daily");
  const [customDays, setCustomDays] = useState<number[]>([]);
  const [targetPerDay, setTargetPerDay] = useState(1);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(8);
  const [reminderMinute, setReminderMinute] = useState(0);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert(tc("error"), t("nameRequired"));
      return;
    }

    if (frequency === "custom" && customDays.length === 0) {
      Alert.alert(tc("error"), t("selectDaysRequired"));
      return;
    }

    try {
      await addHabit({
        name: name.trim(),
        description: description.trim() || null,
        icon: selectedIcon,
        color: selectedColor,
        frequency,
        customDays,
        targetPerDay,
        reminderEnabled,
        reminderHour,
        reminderMinute,
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch {
      Alert.alert(tc("error"), t("nameRequired"));
    }
  };

  const toggleDay = (day: number) => {
    setCustomDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const dayLabels = tc("dayLabels", { returnObjects: true }) as string[];

  return (
    <ScreenContainer scrollable={false}>
      <ScreenHeader
        title={t("newHabit")}
        left={
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </Pressable>
        }
      />

      <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
        {/* Name */}
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t("habitName")}
        </Text>
        <TextInput
          style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.card }]}
          value={name}
          onChangeText={setName}
          placeholder={t("habitNamePlaceholder")}
          placeholderTextColor={theme.textTertiary}
          maxLength={50}
          autoFocus
        />

        {/* Description */}
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t("description")}
        </Text>
        <TextInput
          style={[styles.input, styles.multiline, { color: theme.text, borderColor: theme.border, backgroundColor: theme.card }]}
          value={description}
          onChangeText={setDescription}
          placeholder={t("descriptionPlaceholder")}
          placeholderTextColor={theme.textTertiary}
          multiline
          numberOfLines={3}
          maxLength={200}
        />

        {/* Icon picker */}
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t("icon")}
        </Text>
        <View style={styles.iconGrid}>
          {HABIT_ICONS.map((item) => (
            <Pressable
              key={item.id}
              style={[
                styles.iconOption,
                {
                  backgroundColor:
                    selectedIcon === item.icon
                      ? withOpacity(selectedColor, 0.2)
                      : withOpacity(theme.textTertiary, 0.08),
                  borderColor:
                    selectedIcon === item.icon ? selectedColor : "transparent",
                  borderWidth: selectedIcon === item.icon ? 2 : 0,
                },
              ]}
              onPress={() => setSelectedIcon(item.icon)}
              accessibilityRole="button"
            >
              <Ionicons
                name={item.icon as keyof typeof Ionicons.glyphMap}
                size={22}
                color={selectedIcon === item.icon ? selectedColor : theme.textSecondary}
              />
            </Pressable>
          ))}
        </View>

        {/* Color picker */}
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t("color")}
        </Text>
        <View style={styles.colorGrid}>
          {HABIT_COLORS.map((color) => (
            <Pressable
              key={color}
              style={[
                styles.colorOption,
                { backgroundColor: color },
                selectedColor === color && styles.colorSelected,
              ]}
              onPress={() => setSelectedColor(color)}
              accessibilityRole="button"
            >
              {selectedColor === color && (
                <Ionicons name="checkmark" size={16} color="#000" />
              )}
            </Pressable>
          ))}
        </View>

        {/* Frequency */}
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t("frequency")}
        </Text>
        <View style={styles.frequencyRow}>
          {FREQUENCIES.map((f) => (
            <Pressable
              key={f.value}
              style={[
                styles.frequencyChip,
                {
                  backgroundColor:
                    frequency === f.value ? theme.primary : withOpacity(theme.textTertiary, 0.08),
                },
              ]}
              onPress={() => setFrequency(f.value)}
              accessibilityRole="button"
            >
              <Text
                style={[
                  styles.frequencyText,
                  { color: frequency === f.value ? "#000" : theme.textSecondary },
                ]}
              >
                {t(f.labelKey)}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Custom days */}
        {frequency === "custom" && (
          <>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {t("selectDays")}
            </Text>
            <View style={styles.daysRow}>
              {dayLabels.map((label, idx) => (
                <Pressable
                  key={idx}
                  style={[
                    styles.dayChip,
                    {
                      backgroundColor: customDays.includes(idx)
                        ? theme.primary
                        : withOpacity(theme.textTertiary, 0.08),
                    },
                  ]}
                  onPress={() => toggleDay(idx)}
                  accessibilityRole="button"
                  accessibilityLabel={`${label}, ${customDays.includes(idx) ? tc("selected") : tc("notSelected")}`}
                >
                  <Text
                    style={[
                      styles.dayText,
                      { color: customDays.includes(idx) ? "#000" : theme.textSecondary },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        {/* Target per day */}
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          {t("targetPerDay")}
        </Text>
        <View style={styles.counterRow}>
          <Pressable
            style={[styles.counterBtn, { backgroundColor: withOpacity(theme.textTertiary, 0.08) }]}
            onPress={() => setTargetPerDay(Math.max(1, targetPerDay - 1))}
            accessibilityRole="button"
          >
            <Ionicons name="remove" size={20} color={theme.text} />
          </Pressable>
          <Text style={[styles.counterValue, { color: theme.text }]}>
            {targetPerDay}
          </Text>
          <Pressable
            style={[styles.counterBtn, { backgroundColor: withOpacity(theme.textTertiary, 0.08) }]}
            onPress={() => setTargetPerDay(Math.min(20, targetPerDay + 1))}
            accessibilityRole="button"
          >
            <Ionicons name="add" size={20} color={theme.text} />
          </Pressable>
        </View>

        {/* Reminder */}
        <Card style={styles.reminderCard}>
          <View style={styles.reminderRow}>
            <View>
              <Text style={[styles.reminderLabel, { color: theme.text }]}>
                {t("reminder")}
              </Text>
            </View>
            <Switch
              value={reminderEnabled}
              onValueChange={setReminderEnabled}
              trackColor={{ true: theme.primary, false: withOpacity(theme.textTertiary, 0.2) }}
              thumbColor="#FFF"
            />
          </View>

          {/* Time picker — visible when reminder is enabled */}
          {reminderEnabled && (
            <View style={styles.timePickerRow}>
              <Text style={[styles.reminderTime, { color: theme.textSecondary }]}>
                {t("reminderTime")}
              </Text>
              <View style={styles.timePickerControls}>
                {/* Hour */}
                <Pressable
                  style={[styles.timeBtn, { backgroundColor: withOpacity(theme.textTertiary, 0.08) }]}
                  onPress={() => setReminderHour((h) => (h > 0 ? h - 1 : 23))}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-down" size={16} color={theme.text} />
                </Pressable>
                <Text style={[styles.timeValue, { color: theme.primary }]}>
                  {String(reminderHour).padStart(2, "0")}
                </Text>
                <Pressable
                  style={[styles.timeBtn, { backgroundColor: withOpacity(theme.textTertiary, 0.08) }]}
                  onPress={() => setReminderHour((h) => (h < 23 ? h + 1 : 0))}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-up" size={16} color={theme.text} />
                </Pressable>

                <Text style={[styles.timeSeparator, { color: theme.textSecondary }]}>:</Text>

                {/* Minute */}
                <Pressable
                  style={[styles.timeBtn, { backgroundColor: withOpacity(theme.textTertiary, 0.08) }]}
                  onPress={() => setReminderMinute((m) => (m >= 5 ? m - 5 : 55))}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-down" size={16} color={theme.text} />
                </Pressable>
                <Text style={[styles.timeValue, { color: theme.primary }]}>
                  {String(reminderMinute).padStart(2, "0")}
                </Text>
                <Pressable
                  style={[styles.timeBtn, { backgroundColor: withOpacity(theme.textTertiary, 0.08) }]}
                  onPress={() => setReminderMinute((m) => (m < 55 ? m + 5 : 0))}
                  accessibilityRole="button"
                >
                  <Ionicons name="chevron-up" size={16} color={theme.text} />
                </Pressable>
              </View>
            </View>
          )}
        </Card>

        {/* Save button */}
        <Pressable
          style={[
            styles.saveButton,
            { backgroundColor: theme.primary },
            isSaving && { opacity: 0.6 },
          ]}
          onPress={() => void handleSave()}
          disabled={isSaving}
          accessibilityRole="button"
        >
          <Text style={styles.saveButtonText}>
            {isSaving ? tc("saving") : t("createHabit")}
          </Text>
        </Pressable>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  form: {
    flex: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 16,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  colorOption: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  colorSelected: {
    borderWidth: 3,
    borderColor: "#FFF",
  },
  frequencyRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  frequencyChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  frequencyText: {
    fontSize: 13,
    fontWeight: "500",
  },
  daysRow: {
    flexDirection: "row",
    gap: 6,
  },
  dayChip: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: {
    fontSize: 13,
    fontWeight: "600",
  },
  counterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  counterBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  counterValue: {
    fontSize: 24,
    fontWeight: "bold",
    minWidth: 32,
    textAlign: "center",
  },
  reminderCard: {
    marginTop: 16,
  },
  reminderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  reminderLabel: {
    fontSize: 16,
    fontWeight: "500",
  },
  reminderTime: {
    fontSize: 13,
    marginTop: 2,
  },
  timePickerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.06)",
  },
  timePickerControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  timeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  timeValue: {
    fontSize: 20,
    fontWeight: "bold",
    minWidth: 28,
    textAlign: "center",
  },
  timeSeparator: {
    fontSize: 20,
    fontWeight: "bold",
    marginHorizontal: 2,
  },
  saveButton: {
    marginTop: 24,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "bold",
  },
  bottomSpacer: {
    height: 40,
  },
});
