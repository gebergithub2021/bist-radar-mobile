import { useLanguage } from "../../i18n/LanguageProvider";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, FlatList, Linking, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { Redirect } from "expo-router";
import { newsEnabled } from "../../config/features";
import { getNews } from "../../api/client";
import { userErrorMessage } from "../../api/transport";
import ScreenState from "../../components/ScreenState";
import type { NewsItem, NewsResponse } from "../../models/news";
import { isSafeNewsLink, parseNewsResponse } from "../../models/newsValidation";
import { colors, radius, spacing } from "../../theme/tokens";

export default function NewsRoute() {
  return newsEnabled ? <News /> : <Redirect href="/" />;
}

function News() {
  const { t, locale } = useLanguage();
  const [report, setReport] = useState<NewsResponse | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const generation = useRef(0);
  const load = useCallback(async () => {
    const id = ++generation.current;
    setBusy(true);
    setError("");
    try {
      const response = parseNewsResponse(await getNews());
      if (id === generation.current) setReport(response);
    } catch (err) {
      if (id === generation.current) setError(userErrorMessage(err, "Haber verisi alınamadı veya geçersiz."));
    } finally {
      if (id === generation.current) setBusy(false);
    }
  }, []);
  const invalidate = useCallback(() => { ++generation.current; }, []);
  useEffect(() => {
    // Defer the initial load; cleanup prevents a queued or obsolete response.
    let active = true;
    void Promise.resolve().then(() => { if (active) void load(); });
    return () => { active = false; invalidate(); };
  }, [load, invalidate]);

  async function open(item: NewsItem) {
    if (!isSafeNewsLink(item.source_id, item.url)) {
      Alert.alert(t("Bağlantı güvenli değil."));
      return;
    }
    try {
      await Linking.openURL(item.url);
    } catch {
      Alert.alert(t("Haber bağlantısı açılamadı."));
    }
  }

  if (!report && busy) return <ScreenState title={t("Haberler yükleniyor")} loading />;
  if (!report || error && report.items.length === 0) return <ScreenState title={t("Haberler alınamadı")} description={error} onRetry={load} />;
  const empty = report.status === "disabled" ? "Haber servisi henüz etkin değil."
    : report.status === "unavailable" ? "Haber kaynaklarına ulaşılamıyor."
    : "Şu anda listelenecek haber yok.";
  const notice = error ? "Yenileme başarısız; önceki haberler gösteriliyor."
    : report.status === "partial" ? "Bazı haber kaynakları güncel değil veya ulaşılamıyor." : "";
  return <FlatList
    style={styles.page}
    contentContainerStyle={styles.content}
    data={report.items}
    keyExtractor={(item) => item.url}
    refreshControl={<RefreshControl refreshing={busy} onRefresh={load} tintColor={colors.primary} />}
    ListHeaderComponent={notice ? <Text style={styles.notice}>{t(notice)}</Text> : undefined}
    ListEmptyComponent={<ScreenState title={empty} onRetry={load} />}
    renderItem={({ item }) => {
      const stale = Boolean(error) || report.sources.some((source) => source.source_id === item.source_id && source.status === "stale");
      return <Pressable accessibilityRole="link" onPress={() => open(item)} style={styles.card}>
        <View style={styles.row}><Text style={styles.source}>{item.source}</Text>{stale ? <Text style={styles.notice}>{t("Önceki kayıt")}</Text> : null}<Ionicons name="open-outline" color={colors.primary} size={18} /></View>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.date}>{item.date_kind === "updated" ? t("Güncellendi: ") : t("Yayın: ")}{new Date(item.timestamp).toLocaleString(locale, { timeZone: "Europe/Istanbul" })}</Text>
        <Text style={styles.date}>{item.attribution}</Text>
      </Pressable>;
    }}
  />;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, flexGrow: 1 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  source: { flex: 1, color: colors.primary, fontWeight: "700", fontSize: 13 },
  title: { color: colors.text, fontSize: 16, fontWeight: "700", lineHeight: 24 },
  date: { color: colors.subtle, fontSize: 12, lineHeight: 17 },
  notice: { color: colors.warning, fontSize: 13, lineHeight: 19 },
});
