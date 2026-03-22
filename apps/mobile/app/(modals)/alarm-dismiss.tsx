import { StyleSheet, Text, View } from "react-native";

export default function AlarmDismissScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.time}>07:00</Text>
      <Text style={styles.instruction}>
        Escribe la afirmación para apagar la alarma
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  time: {
    fontSize: 72,
    color: "#F59E0B",
    fontWeight: "bold",
    marginBottom: 32,
  },
  instruction: {
    fontSize: 18,
    color: "#F5F5DC",
    textAlign: "center",
  },
});
