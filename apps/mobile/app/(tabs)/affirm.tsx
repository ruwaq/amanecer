import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Dimensions, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { SlideInRight } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useTranslation } from "react-i18next";

import { colors } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";

import { useAffirmationStore } from "../../features/affirmations/stores/affirmationStore";
import * as affirmationService from "../../features/affirmations/services/affirmationService";
import {
  shareAffirmation,
  copyAffirmation,
} from "../../features/affirmations/services/shareService";
import {
  getSurfaceSettings,
  syncAffirmationToSurfaces,
  type SurfaceSettings,
} from "../../features/affirmations/services/displayService";
import { Card } from "../../shared/components/Card";
import { FeatureErrorBoundary } from "../../shared/components/FeatureErrorBoundary";
import { ScreenContainer } from "../../shared/components/ScreenContainer";
import { ScreenHeader } from "../../shared/components/ScreenHeader";
import { SectionTitle } from "../../shared/components/SectionTitle";
import { useTheme } from "../../shared/theme/ThemeProvider";

export default function AffirmScreen() {
  const theme = useTheme();
  return (
    <FeatureErrorBoundary feature="affirm" theme={theme}>
      <AffirmScreenContent />
    </FeatureErrorBoundary>
  );
}

function AffirmScreenContent() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("affirmations");
  const todayAffirmation = useAffirmationStore((s) => s.todayAffirmation);
  const categories = useAffirmationStore((s) => s.categories);
  const isLoading = useAffirmationStore((s) => s.isLoading);
  const error = useAffirmationStore((s) => s.error);
  const init = useAffirmationStore((s) => s.init);
  const nextAffirmation = useAffirmationStore((s) => s.nextAffirmation);
  const toggleFavorite = useAffirmationStore((s) => s.toggleFavorite);
  const recordView = useAffirmationStore((s) => s.recordView);

  const [surfaceSettings, setSurfaceSettings] = useState<SurfaceSettings>(getSurfaceSettings);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  useEffect(() => {
    void init();
  }, [init]);

  // Record view when affirmation is displayed + sync to surfaces
  useEffect(() => {
    if (todayAffirmation) {
      void recordView("in_app");
      // Find category for color
      const cat = categories.find((c) => c.id === todayAffirmation.categoryId);
      syncAffirmationToSurfaces(
        todayAffirmation.text,
        cat?.name ?? t("defaultCategory"),
        cat?.color ?? colors.amber[500],
      );
    }
  }, [todayAffirmation?.id, recordView, categories]);

  // Refresh surface settings when screen is focused
  useFocusEffect(
    useCallback(() => {
      setSurfaceSettings(getSurfaceSettings());
    }, []),
  );

  // FIX 12: Category chip press — filter affirmations by category
  const handleCategoryPress = async (categoryId: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const isDeselect = selectedCategoryId === categoryId;
    setSelectedCategoryId(isDeselect ? null : categoryId);

    try {
      if (isDeselect) {
        // Deselect: get a new random affirmation
        await nextAffirmation();
      } else {
        // Select: get a random affirmation from this category
        const results = await affirmationService.getByCategory(categoryId);
        if (results.length === 0) {
          // Category has no affirmations — deselect and get random
          setSelectedCategoryId(null);
          await nextAffirmation();
          return;
        }
        const randomIndex = Math.floor(Math.random() * results.length);
        const pick = results[randomIndex];
        if (pick) {
          useAffirmationStore.setState({
            todayAffirmation: {
              id: pick.id,
              userId: pick.userId,
              text: pick.text,
              source: pick.source as "builtin" | "user" | "ai",
              categoryId: pick.categoryId,
              language: pick.language,
              isFavorite: pick.isFavorite ?? false,
              viewCount: pick.viewCount,
              lastViewedAt: pick.lastViewedAt,
              createdAt: pick.createdAt,
            },
          });
        }
      }
    } catch {
      // Silent failure — category filter is non-critical
    }
  };

  const handleDisplaySettings = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/affirmation/display-settings");
  };

  const handleNext = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    void nextAffirmation();
  };

  const handleToggleFavorite = () => {
    if (!todayAffirmation) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    void toggleFavorite(todayAffirmation.id);
  };

  const handleShare = () => {
    if (!todayAffirmation) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    void shareAffirmation(
      todayAffirmation.text,
      currentCategory?.name ?? t("defaultCategory"),
    );
  };

  const handleCopy = () => {
    if (!todayAffirmation) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    void copyAffirmation(todayAffirmation.text);
  };

  const handleWallpaper = () => {
    if (!todayAffirmation) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: "/affirmation/wallpaper-preview",
      params: {
        text: todayAffirmation.text,
        category: currentCategory?.name ?? t("defaultCategory"),
        categoryColor: categoryColor,
      },
    });
  };

  if (isLoading) {
    return (
      <ScreenContainer>
        <ScreenHeader title={t("title")} />
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={theme.primary} />
          <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
            {t("loadingAffirmations")}
          </Text>
        </View>
      </ScreenContainer>
    );
  }

  if (error) {
    return (
      <ScreenContainer>
        <ScreenHeader title={t("title")} />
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
      <ScreenHeader title={t("title")} />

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
                  accessibilityLabel={todayAffirmation.isFavorite ? t("removeFavorite") : t("addFavorite")}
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
                  accessibilityLabel={t("share")}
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
                  accessibilityLabel={t("copy")}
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
            accessibilityLabel={t("nextAffirmation")}
            style={[styles.nextButton, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.nextButtonText, { color: theme.primaryText }]}>
              {t("nextAffirmation")}
            </Text>
            <Ionicons name="arrow-forward" size={20} color={theme.primaryText} />
          </Pressable>
        </>
      ) : (
        <Card variant="outlined" style={styles.emptyCard}>
          <Ionicons name="sunny-outline" size={40} color={theme.textTertiary} />
          <Text style={[styles.emptyText, { color: theme.textTertiary }]}>
            {t("noAffirmations")}
          </Text>
        </Card>
      )}

      {/* Delivery surfaces */}
      <SectionTitle title={t("surfacesTitle")} />

      <View style={styles.surfacesGrid}>
        {([
          { icon: "phone-portrait-outline" as const, label: t("surfaceWallpaper"), key: "wallpaper" as const, onPress: handleWallpaper },
          { icon: "notifications-outline" as const, label: t("surfaceNotification"), key: "notification" as const, onPress: handleDisplaySettings },
          { icon: "alarm-outline" as const, label: t("surfaceAlarm"), key: "alarm" as const, onPress: handleDisplaySettings },
          { icon: "grid-outline" as const, label: t("surfaceWidget"), key: "widget" as const, onPress: handleDisplaySettings },
          { icon: "eye-outline" as const, label: t("surfaceAod"), key: "aod" as const, onPress: handleDisplaySettings },
          { icon: "lock-closed-outline" as const, label: t("surfaceLockScreen"), key: "lockScreen" as const, onPress: handleDisplaySettings },
        ] as const).map((surface) => {
          const isEnabled = surfaceSettings[surface.key];
          return (
            <Pressable
              key={surface.label}
              onPress={surface.onPress}
              accessibilityRole="button"
              accessibilityLabel={surface.label}
            >
              <Card
                variant="default"
                style={[
                  styles.surfaceCard,
                  isEnabled && { backgroundColor: withOpacity(theme.primary, 0.06) },
                ]}
              >
                <Ionicons
                  name={surface.icon}
                  size={24}
                  color={isEnabled ? theme.primary : theme.textTertiary}
                />
                <Text
                  style={[
                    styles.surfaceLabel,
                    {
                      color: isEnabled ? theme.text : theme.textTertiary,
                    },
                  ]}
                >
                  {surface.label}
                </Text>
                <View
                  style={[
                    styles.activeDot,
                    {
                      backgroundColor: isEnabled
                        ? theme.primary
                        : withOpacity(theme.textTertiary, 0.3),
                    },
                  ]}
                />
              </Card>
            </Pressable>
          );
        })}
      </View>

      {/* Categories from store */}
      <SectionTitle title={t("categories")} />
      {categories.length > 0 ? (
        <View style={styles.categoriesRow}>
          {categories.map((cat) => {
            const isSelected = selectedCategoryId === cat.id;
            return (
              <Pressable
                key={cat.id}
                style={[
                  styles.categoryChip,
                  { borderColor: isSelected ? cat.color : withOpacity(cat.color, 0.25) },
                  isSelected && { backgroundColor: withOpacity(cat.color, 0.12) },
                ]}
                onPress={() => void handleCategoryPress(cat.id)}
                accessibilityRole="button"
                accessibilityLabel={cat.name}
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={styles.categoryIcon}>{cat.icon}</Text>
                <Text style={[styles.categoryChipText, { color: isSelected ? cat.color : theme.text }]}>
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <Text style={[styles.emptyCategoriesText, { color: theme.textTertiary }]}>
          {t("noCategories")}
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
    fontSize: 20,
    fontWeight: "600",
    lineHeight: 30,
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
    width: (Dimensions.get("window").width - 40 - 20) / 3,
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 4,
    gap: 6,
  },
  surfaceLabel: {
    fontSize: 11,
    fontWeight: "500",
    textAlign: "center",
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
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
    fontSize: 13,
    fontWeight: "500",
  },
  emptyCategoriesText: {
    fontSize: 14,
    marginBottom: 20,
  },
});
