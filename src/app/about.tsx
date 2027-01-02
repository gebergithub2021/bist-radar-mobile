import Constants from "expo-constants";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useLanguage } from "../i18n/LanguageProvider";
import { legal } from "../i18n/legal";
import { colors, radius, spacing } from "../theme/tokens";

export default function About() {
  const { language, t } = useLanguage();
  const copy = legal[language];
  return <ScrollView style={styles.page} contentContainerStyle={styles.content}>
    <Text accessibilityRole="header" style={styles.title}>{copy.aboutTitle}</Text>
    <Text style={styles.caption}>{t("Sürüm ")}{Constants.expoConfig?.version ?? t("bilgisi yok")}</Text>
    {[{ title: copy.purposeTitle, paragraphs: [copy.purpose] },
      { title: copy.sourceTitle, paragraphs: [copy.source] },
      { title: copy.noticeLead, paragraphs: copy.notice },
      { title: copy.futureTitle, paragraphs: [copy.future] },
    ].map((section, index) => <View key={index} style={styles.card}>
      <Text accessibilityRole="header" style={[styles.section, index === 2 && { color: colors.warning }]}>{section.title}</Text>
      {section.paragraphs.map((paragraph, i) => <Text key={i} style={styles.paragraph}>{paragraph}</Text>)}
    </View>)}
    <Text style={styles.caption}>{copy.yahooAttribution}</Text>
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xl },
  title: { color: colors.text, fontWeight: "800", fontSize: 25 },
  caption: { color: colors.subtle, fontSize: 13 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  section: { color: colors.text, fontWeight: "700", fontSize: 18 },
  paragraph: { color: colors.muted, fontSize: 15, lineHeight: 23 },
});
