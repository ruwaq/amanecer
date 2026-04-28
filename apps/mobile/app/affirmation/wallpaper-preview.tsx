import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import { withOpacity } from "@amanecer/shared-utils";
import { useTranslation } from "react-i18next";

import { shareAffirmation } from "../../features/affirmations/services/shareService";
import { useTheme } from "../../shared/theme/ThemeProvider";

export default function WallpaperPreviewScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("affirmations");
  const { t: tc } = useTranslation("common");
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    text: string;
    category: string;
    categoryColor: string;
  }>();

  const affirmationText = params.text ?? "";
  const category = params.category ?? "";
  const categoryColor = params.categoryColor ?? theme.primary;

  const handleShare = async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await shareAffirmation(affirmationText, category);
    } catch {
      // Share cancelled or failed — silent
    }
  };

  const handleClose = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Wallpaper preview area — AMOLED-friendly */}
      <View style={[styles.wallpaperArea, { backgroundColor: "#000000" }]}>
        {/* Category label at top */}
        <View
          style={[
            styles.categoryBadge,
            {
              backgroundColor: withOpacity(categoryColor, 0.15),
              marginTop: insets.top + 60,
            },
          ]}
        >
          <Text style={[styles.categoryText, { color: categoryColor }]}>
            {category}
          </Text>
        </View>

        {/* Affirmation text centered */}
        <Text style={styles.affirmationText}>
          &ldquo;{affirmationText}&rdquo;
        </Text>

        {/* Subtle branding */}
        <Text style={styles.brandText}>Amanecer</Text>
      </View>

      {/* Instructions bar */}
      <View
        style={[
          styles.instructionsBar,
          {
            backgroundColor: theme.surface,
            paddingBottom: Math.max(insets.bottom, 16),
          },
        ]}
      >
        <Text style={[styles.instructionsText, { color: theme.textSecondary }]}>
          {t("wallpaperInstructions")}
        </Text>

        <View style={styles.actionsRow}>
          <Pressable
            onPress={handleShare}
            style={[styles.actionButton, { backgroundColor: theme.primary }]}
            accessibilityRole="button"
            accessibilityLabel={t("share")}
          >
            <Ionicons name="share-outline" size={20} color={theme.primaryText} />
            <Text style={[styles.actionButtonText, { color: theme.primaryText }]}>
              {t("shareButton")}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleClose}
            style={[
              styles.actionButton,
              { backgroundColor: withOpacity(theme.text, 0.08) },
            ]}
            accessibilityRole="button"
            accessibilityLabel={tc("back")}
          >
            <Ionicons name="arrow-back" size={20} color={theme.text} />
            <Text style={[styles.actionButtonText, { color: theme.text }]}>
              {tc("back")}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  wallpaperArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  categoryBadge: {
    position: "absolute",
    top: 0,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: "600",
  },
  affirmationText: {
    fontSize: 28,
    fontWeight: "700",
    lineHeight: 40,
    color: "#F5F5DC", // warm white for AMOLED
    textAlign: "center",
  },
  brandText: {
    position: "absolute",
    bottom: 40,
    fontSize: 14,
    fontWeight: "500",
    color: "rgba(245, 245, 220, 0.3)", // very subtle
    letterSpacing: 2,
  },
  instructionsBar: {
    paddingTop: 16,
    paddingHorizontal: 20,
    gap: 14,
  },
  instructionsText: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
});
