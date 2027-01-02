import { useLanguage } from "../i18n/LanguageProvider";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { colors, radius, spacing } from "../theme/tokens";

export default function StockDetailHeader({ symbol, kind, score, subtitle, receivedAt, busy, error, refresh }: {
  symbol: string; kind: "technical" | "fundamental"; score: string; subtitle: string; receivedAt: number | null;
  busy: boolean; error: string; refresh: () => void;
}) {
  const { t, locale } = useLanguage();
  return <View style={styles.card}>
    <View style={styles.row}>
      <View style={styles.grow}><Text style={styles.symbol}>{symbol}</Text><Text style={styles.caption}>{subtitle}</Text></View>
      <View style={styles.scoreBox}><Text style={styles.caption}>{kind === "technical" ? t("Teknik skor") : t("Temel skor")}</Text><Text style={styles.score}>{score}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={t("Analizi yenile")} accessibilityState={{ disabled: busy }} disabled={busy} onPress={refresh} style={[styles.refresh, busy && styles.disabled]}><Ionicons name="refresh-outline" size={21} color={colors.primary} /></Pressable>
    </View>
    <View style={styles.tabs}>
      {(["technical", "fundamental"] as const).map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === kind }}
        onPress={() => { if (item !== kind) router.replace({ pathname: item === "technical" ? "/stocks/[symbol]/technical" : "/stocks/[symbol]/fundamental", params: { symbol } }); }}
        style={[styles.tab, item === kind && styles.active]}><Text style={[styles.tabText, item === kind && styles.activeText]}>{item === "technical" ? t("Teknik analiz") : t("Temel analiz")}</Text></Pressable>)}
    </View>
    <Text style={styles.caption} accessibilityLiveRegion="polite">{busy ? t("Yenileniyor; önceki veriler gösteriliyor.") : receivedAt !== null ? t("Son yanıt: ") + new Date(receivedAt).toLocaleString(locale, { timeZone: "Europe/Istanbul" }) : t("Henüz yanıt alınmadı.")}</Text>
    {error ? <Text style={styles.warning}>{t("Yenileme başarısız; önceki veriler gösteriliyor. ")}{t(error)}</Text> : null}
  </View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  grow: { flex: 1, gap: 4 },
  symbol: { fontSize: 30, fontWeight: "800", color: colors.text, flexShrink: 1 },
  caption: { color: colors.subtle, fontSize: 12, lineHeight: 18 },
  scoreBox: { alignItems: "flex-end" },
  score: { color: colors.primary, fontSize: 24, fontWeight: "800", fontVariant: ["tabular-nums"] },
  refresh: { borderRadius: radius.md, backgroundColor: colors.surfaceRaised, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.5 },
  tabs: { flexDirection: "row", gap: spacing.sm },
  tab: { flex: 1, minHeight: 44, padding: 8, borderRadius: radius.md, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  tabText: { color: colors.muted, fontSize: 13, fontWeight: "700" },
  active: { borderColor: colors.primary, backgroundColor: colors.surfaceRaised },
  activeText: { color: colors.primary },
  warning: { color: colors.warning, fontSize: 13, lineHeight: 20 },
});
