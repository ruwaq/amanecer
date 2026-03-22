import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "../../shared/theme/ThemeProvider";

export default function GratitudeScreen() {
  const theme = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <Text style={[styles.title, { color: theme.text }]}>Gratitud</Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        Tu diario de agradecimiento
      </Text>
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
    fontSize: 30,
    fontFamily: "Inter-Bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "Inter-Regular",
  },
});
