import { useLanguage } from "../../i18n/LanguageProvider";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { getHealth, getNews } from "../../api/client";
import { newsEnabled } from "../../config/features";
import { isHealthy } from "../../models/dashboard";
import type { NewsItem, NewsResponse } from "../../models/news";
import { isSafeNewsLink, parseNewsResponse } from "../../models/newsValidation";
import { getRadarSnapshot, subscribeRadar } from "../../state/radarSnapshot";
import { colors, radius, spacing } from "../../theme/tokens";

type LoadState = "loading" | "ready" | "failed";
const formatTime = (value: number | string, locale: string) => new Date(value).toLocaleString(locale, {
  timeZone: "Europe/Istanbul", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
});

export default function Home() {
  const { t, locale } = useLanguage();
  const radar = useSyncExternalStore(subscribeRadar, getRadarSnapshot);
  const [health, setHealth] = useState<LoadState>("loading");
  const [newsState, setNewsState] = useState<LoadState>(newsEnabled ? "loading" : "ready");
  const [news, setNews] = useState<NewsResponse | null>(null);
  const generation = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++generation.current;
    setHealth("loading");
    if (newsEnabled) setNewsState("loading");
    await Promise.allSettled([
      getHealth().then((value) => {
        if (id === generation.current) setHealth(isHealthy(value) ? "ready" : "failed");
      }).catch(() => { if (id === generation.current) setHealth("failed"); }),
      ...(newsEnabled ? [getNews().then((value) => {
        const report = parseNewsResponse(value);
        if (id === generation.current) { setNews(report); setNewsState("ready"); }
      }).catch(() => { if (id === generation.current) setNewsState("failed"); })] : []),
    ]);
  }, []);

  const invalidate = useCallback(() => { ++generation.current; }, []);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) void refresh(); });
    return () => { active = false; invalidate(); };
  }, [refresh, invalidate]);

  async function openArticle(item: NewsItem) {
    if (!isSafeNewsLink(item.source_id, item.url)) {
      Alert.alert(t("Bağlantı güvenli değil."));
      return;
    }
    try { await Linking.openURL(item.url); }
    catch { Alert.alert(t("Haber bağlantısı açılamadı.")); }
  }

  const summary = radar.summary;
  const connectionColor = health === "ready" ? colors.success : health === "failed" ? colors.danger : colors.subtle;
  const newsItems = news?.status === "disabled" || news?.status === "no_sources" || news?.status === "unavailable"
    ? [] : (news?.items ?? []).slice(0, 3);

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={health === "loading" || (newsEnabled && newsState === "loading")} onRefresh={refresh} tintColor={colors.primary} />}>
      <View style={styles.header}>
        <View style={styles.grow}><Text style={styles.eyebrow}>{t("PİYASA RADARI")}</Text><Text style={styles.title}>{t("Piyasa özeti")}</Text></View>
        <View style={styles.connection} accessibilityLiveRegion="polite">
          <View style={[styles.dot, { backgroundColor: connectionColor }]} />
          <Text style={[styles.caption, { color: connectionColor }]}>{health === "ready" ? t("Veri bağlantısı var") : health === "failed" ? t("Veri bağlantısı yok") : t("Kontrol ediliyor")}</Text>
        </View>
      </View>

      <View style={styles.hero}>
        <View style={styles.row}>
          <View style={styles.grow}><Text style={styles.heroLabel}>BIST 100</Text><Text style={styles.heroTitle}>{t("Teknik radar")}</Text></View>
          <View style={styles.heroIcon}><Ionicons name="pulse-outline" size={32} color={colors.primary} /></View>
        </View>
        <View style={styles.metrics}>
          <View style={styles.metric}><Text style={styles.caption}>{t("Aday sayısı")}</Text><Text style={styles.metricValue}>{summary?.count ?? "—"}</Text></View>
          <View style={styles.metric}><Text style={styles.caption}>{t("Minimum skor")}</Text><Text style={styles.metricValue}>{summary ? summary.minimumScore : "—"}<Text style={styles.metricUnit}>{summary ? "/100" : ""}</Text></Text></View>
        </View>
        <Text style={styles.caption} accessibilityLiveRegion="polite">{radar.status === "loading" ? t("Tarama devam ediyor") : radar.status === "failed" ? (summary ? t("Son tarama başarısız; önceki sonuçlar") : t("Tarama sonucu alınamadı")) : summary ? t("Son sonuç alındı: ") + formatTime(summary.receivedAt, locale) : t("Bu oturumda henüz tarama yapılmadı.")}</Text>
        {summary?.leaders.length ? <View style={styles.leaders}>
          {summary.leaders.map((item) => <View key={item.symbol} style={styles.leader}>
            <Text style={styles.symbol}>{item.symbol}</Text><View style={styles.scoreTrack}><View style={[styles.scoreFill, { width: `${item.score}%` }]} /></View><Text style={styles.score}>{item.score}/100</Text>
          </View>)}
        </View> : null}
        <Pressable accessibilityRole="button" onPress={() => router.navigate("/radar")} style={styles.action}>
          <Text style={styles.actionText}>{t("Radarı aç")}</Text><Ionicons name="arrow-forward" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.quickActions}>
        <Pressable accessibilityRole="button" onPress={() => router.navigate("/strategies")} style={styles.quickCard}>
          <Ionicons name="options-outline" color={colors.primary} size={26} /><Text style={styles.cardTitle}>{t("Stratejiler")}</Text><Text style={styles.caption}>{t("Kurallarını oluştur")}</Text>
        </Pressable>
        {newsEnabled ? <Pressable accessibilityRole="button" onPress={() => router.navigate("/news")} style={styles.quickCard}>
          <Ionicons name="newspaper-outline" color={colors.primary} size={26} /><Text style={styles.cardTitle}>{t("Haberler")}</Text><Text style={styles.caption}>{t("Resmî kaynaklar")}</Text>
        </Pressable> : <Pressable accessibilityRole="button" onPress={() => router.navigate("/settings")} style={styles.quickCard}>
          <Ionicons name="settings-outline" color={colors.primary} size={26} /><Text style={styles.cardTitle}>{t("Ayarlar")}</Text><Text style={styles.caption}>{t("Bağlantı ve uygulama bilgisi")}</Text>
        </Pressable>}
      </View>

      {newsEnabled ? <>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t("Son finans haberleri")}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.navigate("/news")} hitSlop={8}><Text style={styles.link}>{t("Tümü")}</Text></Pressable>
      </View>
      <View style={styles.newsCard}>
        {newsState === "loading" && !news ? <ActivityIndicator color={colors.primary} /> : null}
        {newsState === "failed" ? <Text style={styles.notice}>{newsItems.length ? t("Haberler yenilenemedi; önceki kayıtlar gösteriliyor.") : t("Haberler alınamadı.")}</Text> : null}
        {newsState === "ready" && news?.status === "partial" ? <Text style={styles.notice}>{t("Bazı kaynaklar güncel değil veya erişilemiyor.")}</Text> : null}
        {newsState === "ready" && !newsItems.length ? <Text style={styles.caption}>{news?.status === "disabled" ? t("Haber servisi henüz etkin değil.") : news?.status === "unavailable" ? t("Haber kaynaklarına ulaşılamıyor.") : t("Listelenecek haber yok.")}</Text> : null}
        {newsItems.map((item, index) => <Pressable key={item.url + index} accessibilityRole="link" onPress={() => openArticle(item)} style={[styles.article, index > 0 && styles.separator]}>
          <View style={styles.row}><Text style={[styles.source, styles.grow]}>{item.source}</Text><Ionicons name="open-outline" size={17} color={colors.primary} /></View>
          <Text style={styles.articleTitle} numberOfLines={3}>{item.title}</Text>
          <Text style={styles.caption}>{item.date_kind === "updated" ? t("Güncellendi: ") : t("Yayın: ")}{formatTime(item.timestamp, locale)}{newsState === "failed" || news?.sources.some((s) => s.source_id === item.source_id && s.status === "stale") ? t(" · Önceki kayıt") : ""}</Text>
          <Text style={styles.caption}>{item.attribution}</Text>
        </Pressable>)}
        {newsState === "failed" ? <Pressable accessibilityRole="button" onPress={refresh} style={styles.retry}><Text style={styles.link}>{t("Tekrar dene")}</Text></Pressable> : null}
      </View>
      </> : null}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  grow: { flex: 1 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: "800", letterSpacing: 1.5 },
  title: { fontSize: 27, fontWeight: "800", color: colors.text, marginTop: 4 },
  connection: { flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 1 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  caption: { color: colors.subtle, fontSize: 12, lineHeight: 18 },
  hero: { backgroundColor: colors.surface, borderColor: "#274873", borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  heroLabel: { color: colors.primary, fontSize: 13, fontWeight: "700" },
  heroTitle: { color: colors.text, fontSize: 23, fontWeight: "800", marginTop: 3 },
  heroIcon: { backgroundColor: colors.surfaceRaised, padding: 12, borderRadius: radius.md },
  metrics: { flexDirection: "row", gap: spacing.sm },
  metric: { flex: 1, backgroundColor: colors.background, padding: 12, borderRadius: radius.md, gap: 6 },
  metricValue: { fontSize: 30, color: colors.text, fontWeight: "800", fontVariant: ["tabular-nums"] },
  metricUnit: { color: colors.subtle, fontSize: 12 },
  leaders: { gap: 10 },
  leader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  symbol: { width: 65, color: colors.text, fontWeight: "700", fontSize: 13 },
  scoreTrack: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: "hidden" },
  scoreFill: { height: "100%", borderRadius: 3, backgroundColor: colors.primary },
  score: { color: colors.muted, fontSize: 12, fontVariant: ["tabular-nums"] },
  action: { backgroundColor: colors.action, borderRadius: radius.md, padding: spacing.md, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  actionText: { color: colors.text, fontWeight: "700", fontSize: 15 },
  quickActions: { flexDirection: "row", gap: spacing.sm },
  quickCard: { flex: 1, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, gap: 6 },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "700" },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: "700", flex: 1 },
  link: { color: colors.primary, fontWeight: "700", fontSize: 14 },
  newsCard: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  article: { gap: 5, paddingVertical: spacing.sm },
  separator: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.md },
  source: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  articleTitle: { color: colors.text, fontSize: 15, lineHeight: 22, fontWeight: "600" },
  notice: { fontSize: 13, lineHeight: 19, color: colors.warning },
  retry: { paddingVertical: spacing.sm },
});
