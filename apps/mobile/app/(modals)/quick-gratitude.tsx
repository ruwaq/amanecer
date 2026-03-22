import { StyleSheet, Text, View } from "react-native";

export default function QuickGratitudeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Momento de gratitud</Text>
      <Text style={styles.prompt}>¿Qué persona te hizo sonreír hoy?</Text>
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
    marginBottom: 16,
  },
  prompt: {
    fontSize: 18,
    textAlign: "center",
    opacity: 0.7,
  },
});
