import { StyleSheet, Text, View } from "react-native";

export default function AiCoachScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Coach de bienestar</Text>
      <Text style={styles.subtitle}>Tu asistente personal de sueño y bienestar</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    opacity: 0.7,
  },
});
