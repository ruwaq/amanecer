import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as Haptics from "expo-haptics";

import { Card } from "../../shared/components/Card";
import { MoodSelector } from "../../shared/components/MoodSelector";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { getTimeOfDay } from "@amanecer/shared-utils";

// Demo prompts
const PROMPTS = {
  morning: [
    "¿Qué te emociona de este nuevo día?",
    "¿Por qué persona te sientes agradecido/a esta mañana?",
    "¿Qué pequeño placer disfrutarás hoy?",
  ],
  evening: [
    "¿Qué momento de hoy te hizo sonreír?",
    "¿Quién te ayudó hoy, aunque sea de forma pequeña?",
    "¿Cómo sería tu vida sin algo que hoy diste por sentado?",
  ],
  general: [
    "¿Qué habilidad tuya agradeces tener?",
    "¿Cuándo fue la última vez que alguien te agradeció?",
    "¿Qué lugar te hace sentir en paz?",
  ],
};

// Demo entries
const DEMO_ENTRIES = [
  {
    id: "1",
    content: "Mi hermana me llamó solo para saber cómo estaba. Eso me llenó el corazón.",
    mood: 5,
    date: "Hoy",
    prompt: "¿Quién te hizo sonreír hoy?",
  },
  {
    id: "2",
    content: "Pude terminar el proyecto a tiempo. Me siento capaz y orgulloso.",
    mood: 4,
    date: "Ayer",
    prompt: "¿Qué lograste esta semana?",
  },
  {
    id: "3",
    content: "La lluvia en la ventana mientras tomaba café. Paz pura.",
    mood: 4,
    date: "Hace 3 días",
    prompt: "¿Qué momento de calma tuviste?",
  },
];

export default function GratitudeScreen() {
  const theme = useTheme();
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [entry, setEntry] = useState("");
  const [showInput, setShowInput] = useState(false);

  const timeOfDay = getTimeOfDay(new Date().getHours());
  const promptCategory = timeOfDay === "morning" ? "morning" : timeOfDay === "night" ? "evening" : "general";
  const prompt = PROMPTS[promptCategory][Math.floor(Math.random() * 3)];

  // Garden level based on entries
  const gardenLevel = 3;
  const streak = 12;
  const gardenEmojis = ["🌱", "🌿", "🌻", "🌳", "🌺"];

  const handleSave = () => {
    if (!entry.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setEntry("");
    setSelectedMood(null);
    setShowInput(false);
  };

  return (
    <ScreenContainer>
      <Text style={[styles.header, { color: theme.text }]}>Gratitud</Text>

      {/* Garden / Streak Card */}
      <Card variant="elevated" style={styles.gardenCard}>
        <View style={styles.gardenRow}>
          <View style={styles.gardenVisual}>
            <Text style={styles.gardenEmoji}>
              {gardenEmojis[Math.min(gardenLevel, gardenEmojis.length - 1)]}
            </Text>
            <Text style={[styles.gardenLevel, { color: theme.accent }]}>
              Nivel {gardenLevel}
            </Text>
          </View>
          <View style={styles.gardenStats}>
            <Text style={[styles.streakNumber, { color: theme.text }]}>{streak}</Text>
            <Text style={[styles.streakLabel, { color: theme.textSecondary }]}>
              días cultivando
            </Text>
          </View>
        </View>
        <View style={[styles.gardenProgress, { backgroundColor: theme.surfaceVariant }]}>
          <View
            style={[
              styles.gardenProgressFill,
              {
                backgroundColor: theme.accent,
                width: `${(gardenLevel / 5) * 100}%`,
              },
            ]}
          />
        </View>
      </Card>

      {/* Prompt of the day */}
      <Card
        variant="outlined"
        style={[styles.promptCard, { borderColor: theme.primary + "40" }]}
      >
        <View style={styles.promptHeader}>
          <Ionicons name="sparkles" size={18} color={theme.primary} />
          <Text style={[styles.promptLabel, { color: theme.primary }]}>
            {timeOfDay === "morning" ? "Reflexión matutina" : timeOfDay === "night" ? "Reflexión nocturna" : "Momento de gratitud"}
          </Text>
        </View>
        <Text style={[styles.promptText, { color: theme.text }]}>{prompt}</Text>

        {!showInput ? (
          <Pressable
            onPress={() => setShowInput(true)}
            style={[styles.respondButton, { backgroundColor: theme.primary }]}
          >
            <Ionicons name="create-outline" size={18} color={theme.primaryText} />
            <Text style={[styles.respondText, { color: theme.primaryText }]}>
              Responder
            </Text>
          </Pressable>
        ) : (
          <View style={styles.inputArea}>
            {/* Mood selector */}
            <Text style={[styles.moodLabel, { color: theme.textSecondary }]}>
              ¿Cómo te sientes?
            </Text>
            <MoodSelector selected={selectedMood} onSelect={setSelectedMood} />

            {/* Text input */}
            <TextInput
              style={[
                styles.textInput,
                {
                  color: theme.text,
                  backgroundColor: theme.surfaceVariant,
                  borderColor: theme.border,
                },
              ]}
              placeholder="Escribe tu gratitud..."
              placeholderTextColor={theme.textTertiary}
              multiline
              value={entry}
              onChangeText={setEntry}
              autoFocus
            />

            {/* Voice option */}
            <View style={styles.inputActions}>
              <Pressable style={styles.voiceButton}>
                <Ionicons name="mic-outline" size={22} color={theme.textSecondary} />
                <Text style={[styles.voiceText, { color: theme.textSecondary }]}>
                  Voz
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSave}
                style={[
                  styles.saveButton,
                  {
                    backgroundColor: entry.trim() ? theme.primary : theme.surfaceVariant,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.saveText,
                    {
                      color: entry.trim() ? theme.primaryText : theme.textTertiary,
                    },
                  ]}
                >
                  Guardar
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </Card>

      {/* Recent entries */}
      <Text style={[styles.sectionTitle, { color: theme.text }]}>
        Entradas recientes
      </Text>
      {DEMO_ENTRIES.map((e) => (
        <Card key={e.id} style={styles.entryCard}>
          <View style={styles.entryHeader}>
            <Text style={styles.entryMood}>
              {e.mood === 5 ? "😊" : e.mood === 4 ? "🙂" : "😐"}
            </Text>
            <Text style={[styles.entryDate, { color: theme.textTertiary }]}>
              {e.date}
            </Text>
          </View>
          <Text style={[styles.entryContent, { color: theme.text }]}>
            {e.content}
          </Text>
          <Text style={[styles.entryPrompt, { color: theme.textTertiary }]}>
            {e.prompt}
          </Text>
        </Card>
      ))}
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
  inputArea: {
    gap: 16,
  },
  moodLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  textInput: {
    minHeight: 100,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    lineHeight: 22,
    textAlignVertical: "top",
    borderWidth: 1,
  },
  inputActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  voiceButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
  },
  voiceText: {
    fontSize: 14,
  },
  saveButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
  },
  saveText: {
    fontSize: 15,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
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
    marginBottom: 8,
  },
  entryPrompt: {
    fontSize: 12,
    fontStyle: "italic",
  },
});
