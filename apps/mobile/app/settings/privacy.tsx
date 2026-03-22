import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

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
        <Ionicons name={icon} size={20} color={theme.primary} />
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

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Volver">
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </Pressable>
        <Text style={[styles.title, { color: theme.text }]}>Privacidad</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={[styles.banner, { backgroundColor: withOpacity(theme.primary, 0.08) }]}>
        <Ionicons name="shield-checkmark" size={32} color={theme.primary} />
        <Text style={[styles.bannerText, { color: theme.text }]}>
          Tus datos nunca salen de tu dispositivo
        </Text>
      </View>

      <PrivacyItem
        icon="phone-portrait-outline"
        title="Almacenamiento local"
        description="Todos tus datos se guardan en tu telefono. Diario, sesiones de sueno, afirmaciones y preferencias permanecen en el dispositivo."
      />
      <PrivacyItem
        icon="lock-closed-outline"
        title="Cifrado MMKV"
        description="Tus preferencias se almacenan con cifrado AES en MMKV. Nadie puede leerlas sin la clave de la app."
      />
      <PrivacyItem
        icon="server-outline"
        title="Base de datos SQLite"
        description="Tus registros de sueno, entradas de gratitud y afirmaciones se guardan en una base de datos SQLite local."
      />
      <PrivacyItem
        icon="cloud-offline-outline"
        title="Sin servidores externos"
        description="Amanecer no envia datos a ningun servidor. No hay analytics, no hay tracking, no hay anuncios."
      />
      <PrivacyItem
        icon="eye-off-outline"
        title="Sin acceso a internet"
        description="La app funciona completamente offline. No necesita conexion a internet para ninguna funcionalidad."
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
