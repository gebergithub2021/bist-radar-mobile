import { useLanguage } from "../i18n/LanguageProvider";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { signedBarFractions } from "../models/stockDetailView";
import { colors, radius, spacing } from "../theme/tokens";

export function Panel({ title, children, description }: { title: string; children: ReactNode; description?: string }) {
  const { t } = useLanguage();
  return <View style={styles.panel}><Text style={styles.title}>{t(title)}</Text>{description ? <Text style={styles.caption}>{t(description)}</Text> : null}{children}</View>;
}
export function MetricGrid({ rows }: { rows: readonly { label: string; value: string }[] }) {
  const { t } = useLanguage();
  return <View style={styles.grid}>{rows.map(({ label, value }) => <View key={label} style={styles.metric}>
    <Text style={styles.caption}>{t(label)}</Text><Text style={styles.value}>{value}</Text>
  </View>)}</View>;
}
export function MetricRows({ rows }: { rows: readonly { label: string; value: string }[] }) {
  const { t } = useLanguage();
  return <View>{rows.map(({ label, value }, index) => <View key={label} style={[styles.row, index > 0 && styles.line]}>
    <Text style={styles.rowLabel}>{t(label)}</Text><Text style={styles.rowValue}>{value}</Text>
  </View>)}</View>;
}
export function ScaleBar({ label, value, max }: { label: string; value: number | null; max: number }) {
  const { t, locale } = useLanguage();
  const valid = value !== null && Number.isFinite(value) && value >= 0 && value <= max && max > 0;
  return <View style={styles.barGroup}>
    <View style={styles.row}><Text style={styles.rowLabel}>{t(label)}</Text><Text style={styles.rowValue}>{valid ? value.toLocaleString(locale, { maximumFractionDigits: 1 }) + "/" + max : "—"}</Text></View>
    <View style={styles.track} accessibilityLabel={valid ? t(label) + ": " + value + " / " + max : t(label) + ": " + t("Veri yok")}>
      {valid ? <View style={[styles.fill, { width: `${value / max * 100}%` }]} /> : null}
    </View>
  </View>;
}
export function SignedBars({ rows, format }: { rows: readonly { label: string; value: number | null }[]; format: (value: number | null) => string }) {
  const { t } = useLanguage();
  const fractions = signedBarFractions(rows.map((row) => row.value));
  return <View style={styles.chart}>{rows.map((row, index) => {
    const fraction = fractions[index];
    return <View key={row.label} style={styles.barGroup}>
      <View style={styles.row}><Text style={styles.rowLabel}>{t(row.label)}</Text><Text style={styles.rowValue}>{format(row.value)}</Text></View>
      <View style={styles.signedTrack} accessibilityLabel={t(row.label) + ": " + format(row.value)}>
        <View style={styles.half}>{fraction !== null && fraction < 0 ? <View style={[styles.negative, { width: `${Math.abs(fraction) * 100}%` }]} /> : null}</View>
        <View style={styles.zero} />
        <View style={styles.halfPositive}>{fraction !== null && fraction > 0 ? <View style={[styles.positive, { width: `${fraction * 100}%` }]} /> : null}</View>
      </View>
    </View>;
  })}<View style={styles.axis}><Text style={styles.caption}>{t("Negatif")}</Text><Text style={styles.caption}>0</Text><Text style={styles.caption}>{t("Pozitif")}</Text></View></View>;
}
const styles = StyleSheet.create({
  panel: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  title: { color: colors.text, fontSize: 17, fontWeight: "700" },
  caption: { color: colors.subtle, fontSize: 12, lineHeight: 18 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: spacing.sm },
  metric: { width: "48%", backgroundColor: colors.background, borderRadius: radius.md, padding: 10, gap: 4 },
  value: { color: colors.text, fontWeight: "700", fontSize: 17, fontVariant: ["tabular-nums"] },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, justifyContent: "space-between", paddingVertical: 7 },
  line: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
  rowLabel: { flex: 1, color: colors.muted, fontSize: 14, lineHeight: 19 },
  rowValue: { color: colors.text, fontSize: 14, fontWeight: "700", fontVariant: ["tabular-nums"], textAlign: "right", flexShrink: 1 },
  barGroup: { gap: 3 },
  track: { height: 7, backgroundColor: colors.surfaceRaised, borderRadius: 4, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.primary, borderRadius: 4 },
  chart: { gap: spacing.sm },
  signedTrack: { flexDirection: "row", height: 10, backgroundColor: colors.background, borderRadius: 5, overflow: "hidden", alignItems: "center" },
  half: { flex: 1, alignItems: "flex-end", height: "100%" },
  halfPositive: { flex: 1, alignItems: "flex-start", height: "100%" },
  zero: { width: 1, height: "100%", backgroundColor: colors.subtle },
  negative: { height: "100%", backgroundColor: colors.danger },
  positive: { height: "100%", backgroundColor: colors.primary },
  axis: { flexDirection: "row", justifyContent: "space-between" },
});
