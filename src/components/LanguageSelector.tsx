import { Pressable, StyleSheet, Text, View } from "react-native";
import { useLanguage } from "../i18n/LanguageProvider";
import { colors, radius, spacing } from "../theme/tokens";

export default function LanguageSelector() {
  const { language, setLanguage } = useLanguage();
  return <View style={styles.container}>
    <Text style={styles.label}>Dil / Language</Text>
    <View style={styles.row}>
      {(["tr", "en"] as const).map(option => <Pressable key={option} accessibilityRole="button"
        accessibilityState={{ selected: language === option }} onPress={() => setLanguage(option)}
        style={[styles.button, language === option && styles.selected]}>
        <Text style={[styles.text, language === option && styles.active]}>{option === "tr" ? "Türkçe" : "English"}</Text>
      </Pressable>)}
    </View>
  </View>;
}
const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { color: colors.muted, fontSize: 13, fontWeight: "600" },
  row: { flexDirection: "row", gap: spacing.sm },
  button: { flex: 1, minHeight: 46, justifyContent: "center", alignItems: "center", borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  selected: { borderColor: colors.primary, backgroundColor: colors.surfaceRaised },
  text: { color: colors.muted, fontSize: 15, fontWeight: "700" },
  active: { color: colors.primary },
});
