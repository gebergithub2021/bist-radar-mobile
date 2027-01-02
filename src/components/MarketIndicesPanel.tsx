import { useLanguage } from "../i18n/LanguageProvider";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getMarketIndices } from "../api/client";
import { indexSymbols, parseMarketIndices, type IndexSnapshot } from "../models/marketIndices";
import { colors, radius, spacing } from "../theme/tokens";

const labels = { XU100: "BIST 100", XU030: "BIST 30", XBANK: "BIST Banka" };


export default function MarketIndicesPanel() {
  const { t, locale } = useLanguage();
  const formatter = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dateLabel = (value: string) => new Date(value + "T00:00:00Z").toLocaleDateString(locale, { timeZone: "UTC" });
  const [snapshot, setSnapshot] = useState<IndexSnapshot | null>(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const generation = useRef(0);
  const load = useCallback(async () => {
    if (pending.current) return;
    pending.current = true;
    const id = ++generation.current;
    setBusy(true);
    setFailed(false);
    try {
      const result = parseMarketIndices(await getMarketIndices());
      if (id === generation.current) setSnapshot(result);
    } catch {
      if (id === generation.current) setFailed(true);
    } finally {
      if (id === generation.current) { pending.current = false; setBusy(false); }
    }
  }, []);
  const invalidate = useCallback(() => { ++generation.current; pending.current = false; }, []);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) void load(); });
    return () => { active = false; invalidate(); };
  }, [load, invalidate]);

  if (snapshot?.status === "disabled" && !failed) return null;
  return <View style={styles.panel}>
    <View style={styles.header}>
      <View style={styles.grow}>
        <Text style={styles.heading}>{t("Piyasa endeksleri")}</Text>
        <Text style={styles.caption}>{t("Önceki tarihli günlük veri · bugün hariç")}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={t("Endeksleri yenile")} accessibilityState={{ disabled: busy, busy }}
        disabled={busy} onPress={() => void load()} style={styles.refresh}>
        {busy ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="refresh-outline" size={22} color={colors.primary} />}
      </Pressable>
    </View>
    <View style={styles.cards}>
      {indexSymbols.map(symbol => {
        const quote = snapshot?.items.find(item => item.symbol === symbol);
        const change = quote?.change_percent;
        const changeColor = typeof change !== "number" || change === 0 ? colors.subtle : change > 0 ? colors.success : colors.danger;
        return <View key={symbol} style={styles.card}>
          <Text style={styles.label}>{t(labels[symbol])}</Text>
          <Text style={styles.value}>{quote?.close != null ? formatter.format(quote.close) : "—"}</Text>
          <Text style={[styles.change, { color: changeColor }]}>{typeof change === "number" ? `${change > 0 ? "+" : ""}${formatter.format(change)}%` : "—"}</Text>
          <Text style={styles.caption}>{quote?.date ? dateLabel(quote.date) : t("Veri yok")}</Text>
        </View>;
      })}
    </View>
    {failed ? <Text style={styles.notice} accessibilityLiveRegion="polite">{snapshot ? t("Endeksler yenilenemedi; önceki veriler gösteriliyor.") : t("Endeks verileri alınamadı.")}</Text>
      : snapshot?.status === "partial" || snapshot?.status === "unavailable" ? <Text style={styles.notice}>{t("Bazı endeks verileri alınamadı.")}</Text> : null}
    {snapshot && snapshot.status !== "disabled" ? <Text style={styles.caption}>{t("Yahoo Finance · yerel geliştirme verisi")}</Text> : null}
  </View>;
}

const styles = StyleSheet.create({
  panel: { gap: spacing.sm, paddingBottom: spacing.sm },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  grow: { flex: 1, gap: 3 },
  heading: { color: colors.text, fontWeight: "800", fontSize: 19 },
  caption: { color: colors.subtle, fontSize: 11, lineHeight: 16 },
  refresh: { backgroundColor: colors.surfaceRaised, borderRadius: radius.md, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  cards: { flexDirection: "row", gap: 6 },
  card: { flex: 1, minWidth: 0, padding: 8, gap: 4, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md },
  label: { fontSize: 12, color: colors.muted, fontWeight: "700" },
  value: { color: colors.text, fontSize: 15, fontWeight: "800", fontVariant: ["tabular-nums"] },
  change: { fontSize: 13, fontWeight: "700", fontVariant: ["tabular-nums"] },
  notice: { color: colors.warning, fontSize: 12, lineHeight: 17 },
});
