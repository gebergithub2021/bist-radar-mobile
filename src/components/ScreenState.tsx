import { useLanguage } from "../i18n/LanguageProvider";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing } from "../theme/tokens";

export default function ScreenState({ title, description, loading, onRetry }: {
  title: string; description?: string; loading?: boolean; onRetry?: () => void;
}) {
  const { t } = useLanguage();
  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      {loading ? <ActivityIndicator color={colors.primary} size="large" /> : null}
      <Text style={styles.title}>{t(title)}</Text>
      {description ? <Text style={styles.description}>{t(description)}</Text> : null}
      {onRetry ? <Pressable accessibilityRole="button" onPress={onRetry} style={styles.button}><Text style={styles.buttonText}>{t("Tekrar Dene")}</Text></Pressable> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", padding: spacing.lg, gap: spacing.md },
  title: { color: colors.text, fontSize: 19, fontWeight: "700", textAlign: "center" },
  description: { color: colors.muted, fontSize: 14, textAlign: "center", lineHeight: 21 },
  button: { backgroundColor: colors.action, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: 12 },
  buttonText: { color: colors.text, fontWeight: "700" },
});
