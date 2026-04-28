import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { withOpacity } from "@amanecer/shared-utils";

import { useTheme } from "../../shared/theme/ThemeProvider";

type PrivacyItemProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
};

function PrivacyItem({ icon, title, description }: PrivacyItemProps) {
  const theme = useTheme();
  return (
    <View style={styles.item}>
      <View style={[styles.iconWrap, { backgroundColor: withOpacity(theme.primary, 0.08) }]}>
        <Ionicons name={icon} size={20} color={theme.primary} importantForAccessibility="no" />
      </View>
      <View style={styles.itemText}>
        <Text style={[styles.itemTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.itemDesc, { color: theme.textSecondary }]}>{description}</Text>
      </View>
    </View>
  );
}

export default function PrivacyScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation("profile");
  const { t: tc } = useTranslation("common");

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tc("back")}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>{t("privacy")}</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={[styles.banner, { backgroundColor: withOpacity(theme.primary, 0.08) }]}>
        <Ionicons name="shield-checkmark" size={32} color={theme.primary} importantForAccessibility="no" />
        <Text style={[styles.bannerText, { color: theme.text }]}>
          {t("privacyBanner")}
        </Text>
      </View>

      <PrivacyItem
        icon="phone-portrait-outline"
        title={t("privacyLocalTitle")}
        description={t("privacyLocalDesc")}
      />
      <PrivacyItem
        icon="lock-closed-outline"
        title={t("privacyEncryptionTitle")}
        description={t("privacyEncryptionDesc")}
      />
      <PrivacyItem
        icon="server-outline"
        title={t("privacyDbTitle")}
        description={t("privacyDbDesc")}
      />
      <PrivacyItem
        icon="cloud-offline-outline"
        title={t("privacyNoServersTitle")}
        description={t("privacyNoServersDesc")}
      />
      <PrivacyItem
        icon="eye-off-outline"
        title={t("privacyOfflineTitle")}
        description={t("privacyOfflineDesc")}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  title: { fontSize: 20, fontWeight: "bold" },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  bannerText: { fontSize: 16, fontWeight: "600", flex: 1 },
  item: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 20,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  itemText: { flex: 1 },
  itemTitle: { fontSize: 15, fontWeight: "600", marginBottom: 4 },
  itemDesc: { fontSize: 13, lineHeight: 18 },
});
