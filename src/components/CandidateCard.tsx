import { useLanguage } from "../i18n/LanguageProvider";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { RadarCandidate } from "../models/radarView";
import { colors, radius, spacing } from "../theme/tokens";

interface CandidateCardProps {
  candidate: RadarCandidate;
  onTechnicalPress: () => void;
  onFundamentalPress: () => void;
}

function numberText(locale: string, value: number | null, digits = 1, suffix = "") {
  return value === null ? "—" : value.toLocaleString(locale, {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  }) + suffix;
}

const ratingLabels = { STRONG: "Güçlü", PASS: "Geçti", WATCH: "İzle", FAIL: "Geçemedi" } as const;
const kapLabels = { news: "KAP bildirimi var", none: "KAP bildirimi gösterilmiyor", unavailable: "KAP erişilemiyor", unknown: "KAP durumu bilinmiyor" } as const;

export default function CandidateCard({ candidate, onTechnicalPress, onFundamentalPress }: CandidateCardProps) {
  const { t, locale } = useLanguage();
  const format = (value: number | null, digits = 1, suffix = "") => numberText(locale, value, digits, suffix);
  const { symbol, score, rating, close, rsi, adx, momentum5, fundamentalScore, kap } = candidate;
  const momentumColor = momentum5 === null || momentum5 === 0 ? colors.subtle : momentum5 > 0 ? colors.success : colors.danger;
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.identity}>
          <Text style={styles.symbol}>{symbol}</Text>
          <Text style={styles.caption}>{rating ? t(ratingLabels[rating]) : t("Sınıf yok")}</Text>
        </View>
        <View style={styles.scoreBox}>
          <Text style={styles.caption}>{t("Teknik skor")}</Text>
          <Text style={styles.score}>{score}<Text style={styles.unit}>/100</Text></Text>
        </View>
      </View>
      <View style={styles.track} accessibilityLabel={t("Teknik skor") + ": " + score + " / 100"}>
        <View style={[styles.fill, { width: `${score}%` }]} />
      </View>
      <View style={styles.metrics}>
        <View style={styles.metric}>
          <Text style={styles.caption}>{t("Son kapanış")}</Text>
          <Text style={styles.price}>{format(close, 2, " ₺")}</Text>
        </View>
        <View style={styles.metric}>
          <Text style={styles.caption}>{t("5 gün momentum")}</Text>
          <Text style={[styles.value, { color: momentumColor }]}>{momentum5 !== null && momentum5 > 0 ? "+" : ""}{format(momentum5, 2, "%")}</Text>
        </View>
      </View>
      <View style={styles.metrics}>
        <View style={styles.smallMetric}><Text style={styles.caption}>RSI 14</Text><Text style={styles.value}>{format(rsi)}</Text></View>
        <View style={styles.smallMetric}><Text style={styles.caption}>ADX 14</Text><Text style={styles.value}>{format(adx)}</Text></View>
        <View style={styles.smallMetric}><Text style={styles.caption}>{t("Temel skor")}</Text><Text style={styles.value}>{format(fundamentalScore)}</Text></View>
      </View>
      <View style={styles.status}>
        <Ionicons name={kap === "news" ? "document-text-outline" : "information-circle-outline"} size={16} color={kap === "news" ? colors.primary : colors.subtle} />
        <Text style={[styles.caption, { flex: 1 }]}>{t(kapLabels[kap])}</Text>
      </View>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={symbol + " " + t("Teknik analiz")} onPress={onTechnicalPress}
          style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}>
          <Ionicons name="analytics-outline" color={colors.text} size={17} /><Text style={styles.buttonText}>{t("Teknik analiz")}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={symbol + " " + t("Temel analiz")} onPress={onFundamentalPress}
          style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}>
          <Ionicons name="stats-chart-outline" color={colors.text} size={17} /><Text style={styles.buttonText}>{t("Temel analiz")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, borderColor: colors.border, borderWidth: 1, padding: spacing.md, gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  identity: { flex: 1, gap: 3 },
  symbol: { color: colors.text, fontSize: 23, fontWeight: "800" },
  caption: { fontSize: 12, color: colors.subtle, lineHeight: 18 },
  scoreBox: { alignItems: "flex-end", gap: 2 },
  score: { fontSize: 30, color: colors.primary, fontWeight: "800", fontVariant: ["tabular-nums"] },
  unit: { color: colors.subtle, fontSize: 12 },
  track: { height: 5, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: "hidden" },
  fill: { backgroundColor: colors.primary, height: "100%", borderRadius: 3 },
  metrics: { flexDirection: "row", gap: spacing.sm },
  metric: { flex: 1, gap: 3, backgroundColor: colors.background, padding: 10, borderRadius: radius.md },
  smallMetric: { flex: 1, gap: 4 },
  price: { fontSize: 19, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"] },
  value: { fontSize: 16, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"] },
  status: { flexDirection: "row", alignItems: "center", gap: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: spacing.sm },
  actions: { flexDirection: "row", gap: spacing.sm },
  button: { flex: 1, minHeight: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center", flexDirection: "row", flexWrap: "wrap", padding: 8, gap: 5 },
  primary: { backgroundColor: colors.action },
  secondary: { backgroundColor: colors.surfaceRaised, borderColor: colors.border, borderWidth: 1 },
  pressed: { opacity: 0.75 },
  buttonText: { color: colors.text, fontWeight: "700", fontSize: 12 },
});
