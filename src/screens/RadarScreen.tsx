import { useLanguage } from "../i18n/LanguageProvider";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";

import { getBist100Analysis } from "../api/client";
import { userErrorMessage } from "../api/transport";
import CandidateCard from "../components/CandidateCard";
import MarketIndicesPanel from "../components/MarketIndicesPanel";
import { parseRadarSummary } from "../models/dashboard";
import { projectRadarCandidates, selectRadarCandidates, type RadarCandidate, type RadarFilter, type RadarSort } from "../models/radarView";
import { beginRadarScan, finishRadarScan } from "../state/radarSnapshot";
import { colors, radius, spacing } from "../theme/tokens";

const filters: { value: RadarFilter; label: string }[] = [
  { value: "all", label: "Tümü" }, { value: "kap", label: "KAP bildirimi" }, { value: "fundamental", label: "Temel skoru var" },
];
const sorts: { value: RadarSort; label: string }[] = [
  { value: "score", label: "Teknik skor" }, { value: "fundamental", label: "Temel skor" }, { value: "symbol", label: "A–Z" },
];

export default function RadarScreen() {
  const { t, locale } = useLanguage();
  const [candidates, setCandidates] = useState<RadarCandidate[]>([]);
  const [minimumScore, setMinimumScore] = useState<number | null>(null);
  const [receivedAt, setReceivedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<RadarFilter>("all");
  const [sort, setSort] = useState<RadarSort>("score");
  const visible = useMemo(() => selectRadarCandidates(candidates, query, filter, sort), [candidates, query, filter, sort]);
  const currentScan = useRef<number | null>(null);

  const loadCandidates = useCallback(async (isRefresh = false) => {
    if (currentScan.current !== null) return;
    const scanId = beginRadarScan();
    currentScan.current = scanId;
    try {
      setRefreshing(isRefresh);
      setLoading(!isRefresh);
      setError("");
      const response = await getBist100Analysis();
      if (currentScan.current !== scanId) return;
      const summary = parseRadarSummary(response, Date.now());
      const projected = projectRadarCandidates(response.results);
      finishRadarScan(scanId, summary);
      setCandidates(projected);
      setMinimumScore(summary.minimumScore);
      setReceivedAt(summary.receivedAt);
    } catch (err) {
      if (currentScan.current !== scanId) return;
      finishRadarScan(scanId, null);
      setError(userErrorMessage(err, "Radar verileri alınamadı."));
    } finally {
      if (currentScan.current === scanId) {
        currentScan.current = null;
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const cancelScan = useCallback(() => {
    const id = currentScan.current;
    currentScan.current = null;
    if (id !== null) finishRadarScan(id, null);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) void loadCandidates(); });
    return () => { active = false; cancelScan(); };
  }, [loadCandidates, cancelScan]);

  const clearFilters = () => { setQuery(""); setFilter("all"); };
  const initialLoading = receivedAt === null && (loading || refreshing);
  const initialError = receivedAt === null && Boolean(error);

  return (
    <FlatList
      style={styles.page}
      contentContainerStyle={styles.content}
      data={visible}
      keyboardShouldPersistTaps="handled"
      keyExtractor={(item) => item.symbol}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadCandidates(true)} tintColor={colors.primary} />}
      ListHeaderComponent={<View style={styles.header}>
        <MarketIndicesPanel />
        <View style={styles.titleRow}>
          <View style={styles.grow}><Text style={styles.title}>{t("BIST 100 radar")}</Text><Text style={styles.caption}>{t("Teknik ve temel tarama sonuçları")}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel={t("Radarı yeniden tara")} disabled={refreshing || loading} onPress={() => void loadCandidates(true)}
            style={[styles.iconButton, (refreshing || loading) && styles.disabled]}><Ionicons name="refresh-outline" size={24} color={colors.primary} /></Pressable>
        </View>
        {initialLoading ? <View style={styles.scanCard} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.primary} size="small" />
          <View style={styles.grow}><Text style={styles.sectionTitle}>{t("BIST 100 taranıyor")}</Text><Text style={styles.caption}>{t("Teknik ve temel analiz sonuçları hazırlanıyor.")}</Text></View>
        </View> : initialError ? <View style={styles.warning}><Ionicons name="alert-circle-outline" color={colors.warning} size={22} /><View style={styles.grow}><Text style={styles.sectionTitle}>{t("Tarama tamamlanamadı")}</Text><Text style={styles.warningText}>{t(error)}</Text><Pressable accessibilityRole="button" onPress={() => void loadCandidates()} style={styles.strategyButton}><Text style={styles.strategyText}>{t("Tekrar dene")}</Text></Pressable></View></View> : null}
        {receivedAt !== null ? <>
        <View style={styles.summary}>
          <View style={styles.metric}><Text style={styles.caption}>{t("Dönen aday")}</Text><Text style={styles.metricValue}>{candidates.length}</Text></View>
          <View style={styles.metric}><Text style={styles.caption}>{t("Tarama eşiği")}</Text><Text style={styles.metricValue}>{minimumScore ?? "—"}<Text style={styles.unit}>{minimumScore === null ? "" : "/100"}</Text></Text></View>
        </View>
        <Text style={styles.caption} accessibilityLiveRegion="polite">{refreshing ? t("Yeniden taranıyor; önceki sonuçlar gösteriliyor.") : receivedAt !== null ? t("Son sonuç alındı: ") + new Date(receivedAt).toLocaleString(locale, { timeZone: "Europe/Istanbul" }) : t("Sonuç henüz alınmadı.")}</Text>
        {error ? <View style={styles.warning}><Ionicons name="alert-circle-outline" color={colors.warning} size={20} /><Text style={styles.warningText}>{t("Yenileme başarısız; önceki sonuçlar gösteriliyor. ")}{t(error)}</Text></View> : null}
        <Pressable accessibilityRole="button" onPress={() => router.navigate("/strategies")} style={styles.strategyButton}>
          <Ionicons name="options-outline" color={colors.primary} size={20} /><Text style={styles.strategyText}>{t("Strateji oluştur")}</Text><Ionicons name="chevron-forward" color={colors.primary} size={18} />
        </Pressable>
        <View style={styles.search}>
          <Ionicons name="search-outline" color={colors.subtle} size={21} />
          <TextInput accessibilityLabel={t("Hisse kodu ara")} autoCapitalize="characters" autoCorrect={false} maxLength={12} placeholder={t("Hisse kodu ara")} placeholderTextColor={colors.subtle} value={query} onChangeText={setQuery} style={styles.input} returnKeyType="search" />
          {query ? <Pressable accessibilityRole="button" accessibilityLabel={t("Aramayı temizle")} onPress={() => setQuery("")} hitSlop={8}><Ionicons name="close-circle" color={colors.subtle} size={20} /></Pressable> : null}
        </View>
        <View style={styles.chips}>
          {filters.map((item) => <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: filter === item.value }} onPress={() => setFilter(item.value)} style={[styles.chip, filter === item.value && styles.selected]}><Text style={[styles.chipText, filter === item.value && styles.selectedText]}>{t(item.label)}</Text></Pressable>)}
        </View>
        <Text style={styles.caption}>{t("Sırala")}</Text>
        <View style={styles.chips}>
          {sorts.map((item) => <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: sort === item.value }} onPress={() => setSort(item.value)} style={[styles.chip, sort === item.value && styles.selected]}><Text style={[styles.chipText, sort === item.value && styles.selectedText]}>{t(item.label)}</Text></Pressable>)}
        </View>
        <View style={styles.titleRow}><Text style={styles.sectionTitle}>{t("Adaylar")}</Text><Text style={styles.caption} accessibilityLiveRegion="polite">{visible.length} / {candidates.length}</Text></View>
        </> : <Pressable accessibilityRole="button" onPress={() => router.navigate("/strategies")} style={styles.strategyButton}>
          <Ionicons name="options-outline" color={colors.primary} size={20} /><Text style={styles.strategyText}>{t("Strateji oluştur")}</Text><Ionicons name="chevron-forward" color={colors.primary} size={18} />
        </Pressable>}
      </View>}
      ListEmptyComponent={receivedAt === null ? undefined : <View style={styles.empty}>
        <Ionicons name="search-outline" size={30} color={colors.subtle} />
        <Text style={styles.sectionTitle}>{candidates.length ? t("Eşleşen aday yok") : t("Aday sonucu yok")}</Text>
        <Text style={styles.emptyText}>{candidates.length ? t("Arama veya filtreyi değiştirebilirsin.") : t("Son tarama yanıtında eşiği karşılayan aday dönmedi. Bu, tüm hisselerin başarıyla tarandığı anlamına gelmez.")}</Text>
        {candidates.length ? <Pressable accessibilityRole="button" onPress={clearFilters} style={styles.strategyButton}><Text style={styles.strategyText}>{t("Filtreleri temizle")}</Text></Pressable> : null}
      </View>}
      renderItem={({ item }) => <CandidateCard candidate={item}
        onTechnicalPress={() => router.push({ pathname: "/stocks/[symbol]/technical", params: { symbol: item.symbol } })}
        onFundamentalPress={() => router.push({ pathname: "/stocks/[symbol]/fundamental", params: { symbol: item.symbol } })} />}
    />
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl, flexGrow: 1 },
  header: { gap: spacing.sm, paddingBottom: spacing.md },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  grow: { flex: 1, gap: 4 },
  title: { color: colors.text, fontSize: 25, fontWeight: "800" },
  caption: { color: colors.subtle, fontSize: 12, lineHeight: 18 },
  iconButton: { backgroundColor: colors.surfaceRaised, borderRadius: radius.md, width: 46, height: 46, justifyContent: "center", alignItems: "center" },
  disabled: { opacity: 0.5 },
  scanCard: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: radius.lg },
  summary: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm },
  metric: { flex: 1, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: 4 },
  metricValue: { color: colors.text, fontSize: 30, fontWeight: "800", fontVariant: ["tabular-nums"] },
  unit: { color: colors.subtle, fontSize: 12 },
  warning: { flexDirection: "row", alignItems: "center", gap: spacing.sm, backgroundColor: colors.surface, padding: spacing.sm, borderRadius: radius.md, borderColor: colors.warning, borderWidth: 1 },
  warningText: { color: colors.warning, fontSize: 13, lineHeight: 19, flex: 1 },
  strategyButton: { flexDirection: "row", alignItems: "center", gap: spacing.sm, padding: 12, backgroundColor: colors.surfaceRaised, borderRadius: radius.md, minHeight: 44 },
  strategyText: { color: colors.primary, fontSize: 14, fontWeight: "700", flex: 1 },
  search: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, minHeight: 48, paddingHorizontal: 12, gap: spacing.sm, marginTop: spacing.sm },
  input: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: 10, minHeight: 40, justifyContent: "center" },
  selected: { borderColor: colors.primary, backgroundColor: colors.surfaceRaised },
  chipText: { color: colors.muted, fontWeight: "600", fontSize: 12 },
  selectedText: { color: colors.primary },
  sectionTitle: { color: colors.text, fontWeight: "700", fontSize: 18 },
  separator: { height: spacing.md },
  empty: { alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
  emptyText: { color: colors.subtle, textAlign: "center", fontSize: 14, lineHeight: 21 },
});
