import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { SlideInRight } from "react-native-reanimated";
import * as Haptics from "expo-haptics";

import { colors } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";

import { useAffirmationStore } from "../../features/affirmations/stores/affirmationStore";
import {
  shareAffirmation,
  copyAffirmation,
} from "../../features/affirmations/services/shareService";
import { Card } from "../../shared/components/Card";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";

export default function AffirmScreen() {
  const theme = useTheme();
  const router = useRouter();
  const todayAffirmation = useAffirmationStore((s) => s.todayAffirmation);
  const categories = useAffirmationStore((s) => s.categories);
  const isLoading = useAffirmationStore((s) => s.isLoading);
  const error = useAffirmationStore((s) => s.error);
  const init = useAffirmationStore((s) => s.init);
  const nextAffirmation = useAffirmationStore((s) => s.nextAffirmation);
  const toggleFavorite = useAffirmationStore((s) => s.toggleFavorite);
  const recordView = useAffirmationStore((s) => s.recordView);

  useEffect(() => {
    void init();
  }, [init]);

  // Record view when affirmation is displayed
  useEffect(() => {
    if (todayAffirmation) {
      void recordView("in_app");
    }
  }, [todayAffirmation?.id, recordView]);

  const handleNext = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    void nextAffirmation();
  };

  const handleToggleFavorite = () => {
    if (!todayAffirmation) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    void toggleFavorite(todayAffirmation.id);
  };

  const handleShare = () => {
    if (!todayAffirmation) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    void shareAffirmation(
      todayAffirmation.text,
      currentCategory?.name ?? "Afirmacion",
    );
  };

  const handleCopy = () => {
    if (!todayAffirmation) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    void copyAffirmation(todayAffirmation.text);
  };

  const handleWallpaper = () => {
    if (!todayAffirmation) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: "/affirmation/wallpaper-preview",
      params: {
        text: todayAffirmation.text,
        category: currentCategory?.name ?? "Afirmacion",
        categoryColor: categoryColor,
      },
    });
  };

  if (isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader title="Afirmaciones" />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            Cargando afirmaciones...
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer>
        <ScreenHeader title="Afirmaciones" />
        <View style={styles.centered}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        </View>
      </ScreenContainer>
    );
  }

  // Find category info for the current affirmation
  const currentCategory = todayAffirmation
    ? categories.find((c) => c.id === todayAffirmation.categoryId)
    : null;
  const categoryColor = currentCategory?.color ?? theme.primary;

  return (
    <ScreenContainer>
      <ScreenHeader title="Afirmaciones" />

      {/* Main affirmation card */}
      {todayAffirmation ? (
        <>
          <Animated.View
            key={todayAffirmation.id}
            entering={SlideInRight.duration(300)}
          >
            <Card
              variant="elevated"
              style={[styles.mainCard, { backgroundColor: theme.card }]}
            >
              {/* Category badge */}
              {currentCategory && (
                <View
                  style={[
                    styles.categoryBadge,
                    { backgroundColor: withOpacity(categoryColor, 0.12) },
                  ]}
                >
                  <Text
                    style={[styles.categoryText, { color: categoryColor }]}
                  >
                    {currentCategory.name}
                  </Text>
                </View>
              )}

              {/* Affirmation text */}
              <Text style={[styles.affirmationText, { color: theme.text }]}>
                &ldquo;{todayAffirmation.text}&rdquo;
              </Text>

              {/* Actions */}
              <View style={styles.actions}>
                <Pressable
                  onPress={handleToggleFavorite}
                  style={styles.actionButton}
                  accessibilityRole="button"
                  accessibilityLabel={todayAffirmation.isFavorite ? "Quitar de favoritos" : "Agregar a favoritos"}
                >
                  <Ionicons
                    name={todayAffirmation.isFavorite ? "heart" : "heart-outline"}
                    size={26}
                    color={todayAffirmation.isFavorite ? colors.error : theme.textSecondary}
                  />
                </Pressable>
                <Pressable
                  onPress={handleShare}
                  style={styles.actionButton}
                  accessibilityRole="button"
                  accessibilityLabel="Compartir afirmacion"
                >
                  <Ionicons
                    name="share-outline"
                    size={24}
                    color={theme.textSecondary}
                  />
                </Pressable>
                <Pressable
                  onPress={handleCopy}
                  style={styles.actionButton}
                  accessibilityRole="button"
                  accessibilityLabel="Copiar afirmacion"
                >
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
            onPress={handleNext}
            accessibilityRole="button"
            accessibilityLabel="Siguiente afirmación"
            style={[styles.nextButton, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.nextButtonText, { color: theme.primaryText }]}>
              Siguiente afirmación
            </Text>
            <Ionicons name="arrow-forward" size={20} color={theme.primaryText} />
          </Pressable>
        </>
      ) : (
        <Card variant="outlined" style={styles.emptyCard}>
          <Ionicons name="sunny-outline" size={40} color={theme.textTertiary} />
          <Text style={[styles.emptyText, { color: theme.textTertiary }]}>
            No hay afirmaciones disponibles. Agrega categorías para empezar.
          </Text>
        </Card>
      )}

      {/* Delivery surfaces */}
      <SectionTitle title="Dónde ver tu afirmación" />

      <View style={styles.surfacesGrid}>
        {[
          { icon: "phone-portrait-outline" as const, label: "Wallpaper", active: true, onPress: handleWallpaper },
          { icon: "notifications-outline" as const, label: "Notificacion", active: true, onPress: undefined },
          { icon: "alarm-outline" as const, label: "Alarma", active: true, onPress: undefined },
          { icon: "grid-outline" as const, label: "Widget", active: false, onPress: undefined },
          { icon: "eye-outline" as const, label: "AOD", active: false, onPress: undefined },
          { icon: "lock-closed-outline" as const, label: "Lock screen", active: false, onPress: undefined },
        ].map((surface) => (
          <Pressable
            key={surface.label}
            onPress={surface.onPress}
            disabled={!surface.onPress}
            accessibilityRole="button"
            accessibilityLabel={surface.label}
          >
          <Card
            variant={surface.active ? "default" : "outlined"}
            style={[
              styles.surfaceCard,
              surface.active && { backgroundColor: withOpacity(theme.primary, 0.06) },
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
          </Pressable>
        ))}
      </View>

      {/* Categories from store */}
      <SectionTitle title="Categorías" />
      {categories.length > 0 ? (
        <View style={styles.categoriesRow}>
          {categories.map((cat) => (
            <Pressable
              key={cat.id}
              style={[styles.categoryChip, { borderColor: withOpacity(cat.color, 0.25) }]}
            >
              <Text style={styles.categoryIcon}>{cat.icon}</Text>
              <Text style={[styles.categoryChipText, { color: theme.text }]}>
                {cat.name}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <Text style={[styles.emptyCategoriesText, { color: theme.textTertiary }]}>
          No hay categorías cargadas.
        </Text>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    paddingVertical: 80,
  },
  loadingText: {
    fontSize: 14,
    marginTop: 8,
  },
  errorText: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 20,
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
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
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
  emptyCard: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 12,
    marginBottom: 32,
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 20,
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
  emptyCategoriesText: {
    fontSize: 14,
    marginBottom: 20,
  },
});
