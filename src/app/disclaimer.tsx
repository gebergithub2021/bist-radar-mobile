import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import LanguageSelector from "../components/LanguageSelector";
import { useLanguage } from "../i18n/LanguageProvider";
import { legal } from "../i18n/legal";
import { colors, radius, spacing } from "../theme/tokens";

export default function Disclaimer() {
  const { language, acknowledge } = useLanguage();
  const copy = legal[language];
  return <SafeAreaView style={styles.page}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.brand}><Ionicons name="pulse-outline" color={colors.primary} size={29} /><Text style={styles.brandText}>BistRadarAI</Text></View>
      <LanguageSelector />
      <View style={styles.heading}>
        <Ionicons name="alert-circle-outline" color={colors.warning} size={32} />
        <Text accessibilityRole="header" style={styles.title}>{copy.noticeTitle}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.lead}>{copy.noticeLead}</Text>
        {copy.notice.map((paragraph, index) => <Text key={index} style={styles.paragraph}>{paragraph}</Text>)}
      </View>
      <Pressable accessibilityRole="button" onPress={acknowledge} style={styles.button}>
        <Text style={styles.buttonText}>{copy.acknowledge}</Text><Ionicons name="checkmark-circle-outline" color={colors.text} size={22} />
      </Pressable>
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg, flexGrow: 1 },
  brand: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  brandText: { color: colors.text, fontWeight: "800", fontSize: 22 },
  heading: { gap: spacing.sm, flexDirection: "row", alignItems: "center" },
  title: { flex: 1, color: colors.text, fontWeight: "800", fontSize: 23 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md },
  lead: { color: colors.warning, fontSize: 19, fontWeight: "800" },
  paragraph: { color: colors.muted, fontSize: 15, lineHeight: 23 },
  button: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, minHeight: 52, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.action },
  buttonText: { color: colors.text, fontSize: 16, fontWeight: "800" },
});
