import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { withOpacity } from "@amanecer/shared-utils";

import { useTheme } from "../../shared/theme/ThemeProvider";

type FaqItem = {
  question: string;
  answer: string;
};

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Como funciona el seguimiento de sueno?",
    answer: "Amanecer usa los sensores de tu telefono para detectar movimiento durante la noche. Coloca tu telefono en la cama o mesita de noche y activa el seguimiento antes de dormir.",
  },
  {
    question: "Mis datos son privados?",
    answer: "Si. Todos tus datos se guardan unicamente en tu dispositivo. Nada se envia a servidores externos. Puedes verificarlo en Perfil > Privacidad.",
  },
  {
    question: "Como cambio el tipo de captcha de la alarma?",
    answer: "Ve a la pantalla de edicion de tu alarma y selecciona el tipo de desafio: escribir afirmacion, problema matematico, agitar el telefono, entre otros.",
  },
  {
    question: "Puedo exportar mis datos?",
    answer: "Si. Ve a Perfil > Exportar mis datos. Se generara un archivo JSON con toda tu informacion que puedes guardar o compartir.",
  },
  {
    question: "Que es el cronotipo?",
    answer: "Es tu predisposicion natural para dormir y despertar. Los madrugadores rinden mejor temprano, los nocturnos mas tarde. Amanecer adapta las notificaciones a tu cronotipo.",
  },
  {
    question: "Como funciona el Coach IA?",
    answer: "El Coach IA (proximamente) analizara tus patrones de sueno y bienestar para darte recomendaciones personalizadas basadas en evidencia cientifica.",
  },
];

function FaqRow({ item }: { item: FaqItem }) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);

  return (
    <Pressable
      onPress={() => setExpanded(!expanded)}
      style={[styles.faqRow, { borderBottomColor: theme.borderLight }]}
      accessibilityRole="button"
      accessibilityLabel={item.question}
      accessibilityState={{ expanded }}
    >
      <View style={styles.faqHeader}>
        <Text style={[styles.faqQuestion, { color: theme.text }]}>{item.question}</Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={theme.textTertiary}
        />
      </View>
      {expanded && (
        <Text style={[styles.faqAnswer, { color: theme.textSecondary }]}>
          {item.answer}
        </Text>
      )}
    </Pressable>
  );
}

export default function HelpScreen() {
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
        <Text style={[styles.title, { color: theme.text }]}>Ayuda</Text>
        <View style={{ width: 24 }} />
      </View>

      <Text style={[styles.sectionTitle, { color: theme.text }]}>Preguntas frecuentes</Text>

      {FAQ_ITEMS.map((item) => (
        <FaqRow key={item.question} item={item} />
      ))}

      <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 24 }]}>Contacto</Text>

      <Pressable
        style={[styles.contactRow, { backgroundColor: withOpacity(theme.primary, 0.08) }]}
        onPress={() => void Linking.openURL("mailto:hola@amanecer.app?subject=Ayuda%20con%20Amanecer")}
        accessibilityRole="link"
        accessibilityLabel="Enviar correo de ayuda"
      >
        <Ionicons name="mail-outline" size={20} color={theme.primary} />
        <Text style={[styles.contactText, { color: theme.text }]}>hola@amanecer.app</Text>
      </Pressable>

      <Text style={[styles.versionText, { color: theme.textTertiary }]}>
        Amanecer v0.1.0
      </Text>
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
  sectionTitle: { fontSize: 16, fontWeight: "600", marginBottom: 12 },
  faqRow: { paddingVertical: 14, borderBottomWidth: 1 },
  faqHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  faqQuestion: { fontSize: 14, fontWeight: "500", flex: 1, marginRight: 8 },
  faqAnswer: { fontSize: 13, lineHeight: 19, marginTop: 8 },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 12,
  },
  contactText: { fontSize: 15, fontWeight: "500" },
  versionText: { fontSize: 12, textAlign: "center", marginTop: 32 },
});
