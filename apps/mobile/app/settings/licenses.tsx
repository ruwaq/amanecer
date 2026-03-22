import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useTheme } from "../../shared/theme/ThemeProvider";

const LICENSES = [
  { name: "React Native", license: "MIT", url: "https://github.com/facebook/react-native" },
  { name: "Expo", license: "MIT", url: "https://github.com/expo/expo" },
  { name: "Drizzle ORM", license: "Apache 2.0", url: "https://github.com/drizzle-team/drizzle-orm" },
  { name: "Zustand", license: "MIT", url: "https://github.com/pmndrs/zustand" },
  { name: "i18next", license: "MIT", url: "https://github.com/i18next/i18next" },
  { name: "React Native Reanimated", license: "MIT", url: "https://github.com/software-mansion/react-native-reanimated" },
  { name: "React Native MMKV", license: "MIT", url: "https://github.com/mrousavy/react-native-mmkv" },
  { name: "Expo Router", license: "MIT", url: "https://github.com/expo/router" },
  { name: "Expo Notifications", license: "MIT", url: "https://github.com/expo/expo" },
  { name: "Expo Sensors", license: "MIT", url: "https://github.com/expo/expo" },
] as const;

export default function LicensesScreen() {
  const theme = useTheme();
  const router = useRouter();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Volver">
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>Licencias</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        Amanecer usa las siguientes librerias de codigo abierto:
      </Text>

      {LICENSES.map((lib) => (
        <Pressable
          key={lib.name}
          style={[styles.row, { borderBottomColor: theme.borderLight }]}
          onPress={() => void Linking.openURL(lib.url)}
          accessibilityRole="link"
          accessibilityLabel={`${lib.name}, licencia ${lib.license}`}
        >
          <View style={styles.rowLeft}>
            <Text style={[styles.libName, { color: theme.text }]}>{lib.name}</Text>
            <Text style={[styles.libLicense, { color: theme.textSecondary }]}>{lib.license}</Text>
          </View>
          <Ionicons name="open-outline" size={16} color={theme.textTertiary} />
        </Pressable>
      ))}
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
  subtitle: { fontSize: 14, marginBottom: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  rowLeft: { flex: 1 },
  libName: { fontSize: 15, fontWeight: "500" },
  libLicense: { fontSize: 12, marginTop: 2 },
});
