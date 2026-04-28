import { useState } from "react";
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Accelerometer } from "expo-sensors";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";

import { spacing, typography } from "@amanecer/ui";
import { withOpacity } from "@amanecer/shared-utils";
import { useTranslation } from "react-i18next";

import { Button } from "../../shared/components/Button";
import { useTheme } from "../../shared/theme/ThemeProvider";
import { notificationService } from "../../shared/services/notificationService";

type PermissionItem = {
  id: string;
  icon: string;
  titleKey: string;
  descKey: string;
  optional: boolean;
};

const PERMISSION_ITEMS: PermissionItem[] = [
  { id: "notifications", icon: "\u{1F514}", titleKey: "notificationsPermission", descKey: "notificationsPermissionDesc", optional: false },
  { id: "sensors", icon: "\u{1F4F1}", titleKey: "sensorsPermission", descKey: "sensorsPermissionDesc", optional: true },
];

export default function PermissionsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("onboarding");
  const { t: tc } = useTranslation("common");
  const [granted, setGranted] = useState<Record<string, boolean>>({});
  const [requesting, setRequesting] = useState<string | null>(null);

  const handleRequest = async (id: string) => {
    setRequesting(id);
    try {
      if (id === "notifications") {
        const granted = await notificationService.requestPermissions();
        setGranted((prev) => ({ ...prev, [id]: granted }));
      } else if (id === "sensors") {
        const { status } = await Accelerometer.requestPermissionsAsync();
        setGranted((prev) => ({ ...prev, [id]: status === "granted" }));
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Permission request failed or unavailable on this device
      setGranted((prev) => ({ ...prev, [id]: false }));
    } finally {
      setRequesting(null);
    }
  };

  const handleNext = () => {
    router.push("/(onboarding)/consent" as never);
  };

  const handleSkip = () => {
    router.push("/(onboarding)/consent" as never);
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={tc("back")}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>
          {t("permissionsTitle")}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {t("permissionsSubtitle")}
        </Text>

        <View style={styles.permissions}>
          {PERMISSION_ITEMS.map((perm) => {
            const isGranted = granted[perm.id] === true;
            const isRequesting = requesting === perm.id;
            return (
              <View
                key={perm.id}
                style={[
                  styles.permissionCard,
                  {
                    backgroundColor: isGranted
                      ? withOpacity(theme.accent, 0.1)
                      : theme.card,
                    borderColor: isGranted ? theme.accent : theme.border,
                  },
                ]}
              >
                <View style={styles.permissionInfo}>
                  <Text style={styles.permissionIcon}>{perm.icon}</Text>
                  <View style={styles.permissionText}>
                    <View style={styles.permissionTitleRow}>
                      <Text style={[styles.permissionTitle, { color: theme.text }]}>
                        {t(perm.titleKey)}
                      </Text>
                      {perm.optional && (
                        <Text style={[styles.optionalBadge, { color: theme.textTertiary }]}>
                          {tc("optional")}
                        </Text>
                      )}
                    </View>
                    <Text style={[styles.permissionDescription, { color: theme.textSecondary }]}>
                      {t(perm.descKey)}
                    </Text>
                  </View>
                </View>
                <Pressable
                  onPress={() => handleRequest(perm.id)}
                  disabled={isGranted || isRequesting}
                  accessibilityRole="button"
                  accessibilityLabel={`${t(perm.titleKey)}: ${isGranted ? t("permissionGranted") : t("allow")}`}
                  accessibilityState={{ disabled: isGranted || isRequesting }}
                  style={({ pressed }) => [
                    styles.allowButton,
                    {
                      backgroundColor: isGranted
                        ? theme.accent
                        : theme.primary,
                      opacity: isGranted ? 1 : pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.allowButtonText, { color: theme.primaryText }]}>
                    {isGranted ? t("granted") : isRequesting ? "..." : t("allow")}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title={tc("next")}
          onPress={handleNext}
          size="lg"
        />
        <Pressable
          onPress={handleSkip}
          style={styles.skipButton}
          accessibilityRole="button"
          accessibilityLabel={t("skipForNow")}
        >
          <Text style={[styles.skipText, { color: theme.textSecondary }]}>
            {t("skipForNow")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing[5],
    justifyContent: "space-between",
  },
  content: {
    flex: 1,
    paddingTop: spacing[4],
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -8,
    marginBottom: spacing[2],
  },
  title: {
    fontSize: typography.fontSize["2xl"],
    fontWeight: "bold",
    marginBottom: spacing[2],
  },
  subtitle: {
    fontSize: typography.fontSize.base,
    marginBottom: spacing[8],
  },
  permissions: {
    gap: spacing[4],
  },
  permissionCard: {
    padding: spacing[4],
    borderRadius: 16,
    borderWidth: 1,
    gap: spacing[3],
  },
  permissionInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
  },
  permissionIcon: {
    fontSize: 32,
  },
  permissionText: {
    flex: 1,
  },
  permissionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  permissionTitle: {
    fontSize: typography.fontSize.base,
    fontWeight: "600",
  },
  optionalBadge: {
    fontSize: typography.fontSize.xs,
  },
  permissionDescription: {
    fontSize: typography.fontSize.sm,
    marginTop: 2,
  },
  allowButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[2],
    borderRadius: 10,
  },
  allowButtonText: {
    fontSize: typography.fontSize.sm,
    fontWeight: "600",
  },
  footer: {
    paddingBottom: spacing[10],
    gap: spacing[3],
  },
  skipButton: {
    alignItems: "center",
    paddingVertical: spacing[2],
  },
  skipText: {
    fontSize: typography.fontSize.sm,
  },
});
