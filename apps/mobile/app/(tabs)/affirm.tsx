import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { SlideInRight } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { useTheme } from "../../shared/theme/ThemeProvider";

// Demo affirmations
const DEMO_AFFIRMATIONS = [
  {
    id: "1",
    text: "Cada día me acerco más a la persona que quiero ser.",
    category: "Crecimiento",
    categoryColor: "#22C55E",
  },
  {
    id: "2",
    text: "Merezco descansar profundamente y despertar con energía.",
    category: "Salud",
    categoryColor: "#F59E0B",
  },
  {
    id: "3",
    text: "Mi calma interior es más fuerte que cualquier tormenta externa.",
    category: "Calma",
    categoryColor: "#A855F7",
  },
  {
    id: "4",
    text: "Soy capaz de transformar los desafíos en oportunidades.",
    category: "Confianza",
    categoryColor: "#D97706",
  },
  {
    id: "5",
    text: "Las personas que me rodean enriquecen mi vida y yo la suya.",
    category: "Relaciones",
    categoryColor: "#EC4899",
  },
];

export default function AffirmScreen() {
  const theme = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  const affirmation = DEMO_AFFIRMATIONS[currentIndex]!;

  const nextAffirmation = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCurrentIndex((i) => (i + 1) % DEMO_AFFIRMATIONS.length);
    setIsFavorite(false);
  };

  const toggleFavorite = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsFavorite(!isFavorite);
  };

  return (
    <ScreenContainer>
      <Text style={[styles.header, { color: theme.text }]}>Afirmaciones</Text>

      {/* Main affirmation card */}
      <Animated.View
        key={affirmation.id}
        entering={SlideInRight.duration(300)}
      >
        <Card
          variant="elevated"
          style={[styles.mainCard, { backgroundColor: theme.card }]}
        >
          {/* Category badge */}
          <View
            style={[
              styles.categoryBadge,
              { backgroundColor: affirmation.categoryColor + "20" },
            ]}
          >
            <Text
              style={[styles.categoryText, { color: affirmation.categoryColor }]}
            >
              {affirmation.category}
            </Text>
          </View>

          {/* Affirmation text */}
          <Text style={[styles.affirmationText, { color: theme.text }]}>
            "{affirmation.text}"
          </Text>

          {/* Actions */}
          <View style={styles.actions}>
            <Pressable onPress={toggleFavorite} style={styles.actionButton}>
              <Ionicons
                name={isFavorite ? "heart" : "heart-outline"}
                size={26}
                color={isFavorite ? "#EF4444" : theme.textSecondary}
              />
            </Pressable>
            <Pressable style={styles.actionButton}>
              <Ionicons
                name="share-outline"
                size={24}
                color={theme.textSecondary}
              />
            </Pressable>
            <Pressable style={styles.actionButton}>
              <Ionicons
                name="copy-outline"
                size={22}
                color={theme.textSecondary}
              />
            </Pressable>
          </View>
        </Card>
      </Animated.View>

      {/* Next button */}
      <Pressable
        onPress={nextAffirmation}
        style={[styles.nextButton, { backgroundColor: theme.primary }]}
      >
        <Text style={[styles.nextButtonText, { color: theme.primaryText }]}>
          Siguiente afirmación
        </Text>
        <Ionicons name="arrow-forward" size={20} color={theme.primaryText} />
      </Pressable>

      {/* Delivery surfaces */}
      <Text style={[styles.sectionTitle, { color: theme.text }]}>
        Dónde ver tu afirmación
      </Text>

      <View style={styles.surfacesGrid}>
        {[
          { icon: "phone-portrait-outline" as const, label: "Wallpaper", active: true },
          { icon: "notifications-outline" as const, label: "Notificación", active: true },
          { icon: "alarm-outline" as const, label: "Alarma", active: true },
          { icon: "grid-outline" as const, label: "Widget", active: false },
          { icon: "eye-outline" as const, label: "AOD", active: false },
          { icon: "lock-closed-outline" as const, label: "Lock screen", active: false },
        ].map((surface) => (
          <Card
            key={surface.label}
            variant={surface.active ? "default" : "outlined"}
            style={[
              styles.surfaceCard,
              surface.active && { backgroundColor: theme.primary + "10" },
            ]}
          >
            <Ionicons
              name={surface.icon}
              size={24}
              color={surface.active ? theme.primary : theme.textTertiary}
            />
            <Text
              style={[
                styles.surfaceLabel,
                {
                  color: surface.active ? theme.text : theme.textTertiary,
                },
              ]}
            >
              {surface.label}
            </Text>
            {surface.active && (
              <View style={[styles.activeDot, { backgroundColor: theme.primary }]} />
            )}
            {!surface.active && (
              <Text style={[styles.comingSoon, { color: theme.textTertiary }]}>
                Pronto
              </Text>
            )}
          </Card>
        ))}
      </View>

      {/* Categories */}
      <Text style={[styles.sectionTitle, { color: theme.text }]}>
        Categorías
      </Text>
      <View style={styles.categoriesRow}>
        {[
          { name: "Confianza", icon: "💪", color: "#D97706" },
          { name: "Calma", icon: "🧘", color: "#A855F7" },
          { name: "Gratitud", icon: "🙏", color: "#22C55E" },
          { name: "Salud", icon: "🌱", color: "#F59E0B" },
          { name: "Amor", icon: "💝", color: "#EC4899" },
        ].map((cat) => (
          <Pressable
            key={cat.name}
            style={[styles.categoryChip, { borderColor: cat.color + "40" }]}
          >
            <Text style={styles.categoryIcon}>{cat.icon}</Text>
            <Text style={[styles.categoryChipText, { color: theme.text }]}>
              {cat.name}
            </Text>
          </Pressable>
        ))}
      </View>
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
  mainCard: {
    paddingVertical: 32,
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  categoryBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 20,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: "600",
  },
  affirmationText: {
    fontSize: 22,
    fontWeight: "600",
    lineHeight: 32,
    marginBottom: 24,
  },
  actions: {
    flexDirection: "row",
    gap: 20,
  },
  actionButton: {
    padding: 8,
  },
  nextButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 32,
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 12,
  },
  surfacesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 32,
  },
  surfaceCard: {
    width: "31%",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 8,
    gap: 6,
  },
  surfaceLabel: {
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  comingSoon: {
    fontSize: 10,
  },
  categoriesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryIcon: {
    fontSize: 16,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: "500",
  },
});
