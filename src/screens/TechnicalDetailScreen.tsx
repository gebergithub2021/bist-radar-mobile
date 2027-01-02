import { useLanguage } from "../i18n/LanguageProvider";
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import * as Linking from "expo-linking";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getStockDetail } from "../api/client";
import ScreenState from "../components/ScreenState";
import StockDetailHeader from "../components/StockDetailHeader";
import { MetricGrid, Panel, ScaleBar, SignedBars } from "../components/DetailPanels";
import { useStockDetail } from "../hooks/useStockDetail";
import { parseTechnicalDetail, formatMetric as baseFormatMetric, isSafeKapDisclosureLink } from "../models/stockDetailView";
import { colors, radius, spacing } from "../theme/tokens";

const loadTechnical = async (symbol: string) => parseTechnicalDetail(await getStockDetail(symbol), symbol);
async function openKapDisclosure(url: string | null, t: (message: string) => string) {
  if (!isSafeKapDisclosureLink(url)) return;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(t("KAP bildirimi açılamadı."), t("Bağlantıyı daha sonra tekrar deneyin."));
  }
}


export default function TechnicalDetailScreen({ symbol }: { symbol: string }) {
  const { t, locale } = useLanguage();
  const formatMetric = (value: number | null, suffix = "", digits = 2) => baseFormatMetric(value, suffix, digits, locale);
  const metric = (label: string, value: number | null, suffix = "", digits = 2) => ({ label, value: formatMetric(value, suffix, digits) });
  const state = useStockDetail(symbol, loadTechnical);
  const stock = state.data;
  if (!stock) return <ScreenState title={state.busy ? t("Teknik analiz yükleniyor") : t("Teknik analiz alınamadı")} description={state.error || symbol} loading={state.busy} onRetry={state.busy ? undefined : state.refresh} />;
  const technical = stock.technical;
  return <ScrollView style={styles.page} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={state.busy} onRefresh={state.refresh} tintColor={colors.primary} />}>
    <StockDetailHeader symbol={symbol} kind="technical" score={stock.score + "/100"} subtitle={stock.rating ? t("Model sınıfı: ") + t(stock.rating) : t("Model sınıfı yok")} receivedAt={state.receivedAt} busy={state.busy} error={state.error} refresh={state.refresh} />
    <View style={styles.priceCard}>
      <Text style={styles.caption}>{t("Son kapanış")}</Text><Text style={styles.price}>{formatMetric(technical.close, " ₺")}</Text>
      <Text style={styles.caption}>SMA 20: {formatMetric(technical.sma20, " ₺")}</Text>
      <Text style={styles.caption}>{t("Canlı fiyat veya tarihsel fiyat serisi değildir.")}</Text>
    </View>
    <Panel title={t("52 haftalık konum")} description={t("API'nin bildirdiği 52 haftalık aralık içindeki konum.")}>
      <ScaleBar label={t("Aralık içindeki konum (%)")} value={technical.position_52w} max={100} />
      <MetricGrid rows={[metric(t("Zirveye uzaklık"), technical.high_52w_distance, "%", 1), metric(t("ATR / fiyat"), technical.atr_percent, "%")]} />
    </Panel>
    <Panel title="Momentum" description={t("Aynı ölçekli yüzde değişimleri; zaman serisi değildir.")}>
      <SignedBars rows={[{ label: t("5 işlem günü"), value: technical.momentum5 }, { label: t("20 işlem günü"), value: technical.momentum20 }]} format={(v) => formatMetric(v, "%")} />
    </Panel>
    <Panel title={t("Teknik göstergeler")}>
      <MetricGrid rows={[metric("RSI 14", technical.rsi14, "", 1), metric("ADX 14", technical.adx14, "", 1), metric("SMA 20", technical.sma20, " ₺"), metric("MACD", technical.macd), metric(t("MACD sinyal"), technical.signal), metric("MACD Histogram", technical.histogram), metric(t("Hacim oranı"), technical.volume_ratio, "×"), metric("ATR 14", technical.atr14), metric(t("ATR / fiyat"), technical.atr_percent, "%"), metric(t("52H konum"), technical.position_52w, "%", 1)]} />
    </Panel>
    <Panel title={t("Teknik skor dağılımı")} description={t("MACD puanı çizgi değerine değil, histogramın kapanış fiyatına oranına dayanır.")}>
      {stock.scores ? <><ScaleBar label="SMA" value={stock.scores.sma} max={30} /><ScaleBar label="RSI" value={stock.scores.rsi} max={30} /><ScaleBar label="MACD Histogram" value={stock.scores.macd} max={40} /><ScaleBar label={t("Toplam")} value={stock.scores.total} max={100} /></> : <Text style={styles.caption}>{t("Skor dağılımı eksik veya tutarsız.")}</Text>}
    </Panel>
    <Panel title={t("KAP bildirimi")}>
      <Text style={styles.body}>{stock.kap.status === "news" ? stock.kap.title ?? t("Bildirim başlığı alınamadı.") : stock.kap.status === "unavailable" ? t("KAP servisine ulaşılamıyor.") : stock.kap.status === "none" ? t("KAP bildirimi gösterilmiyor.") : t("KAP durumu bilinmiyor.")}</Text>
      {stock.kap.importance ? <Text style={styles.caption}>{t("Önem: ")}{t(({ HIGH: "Yüksek", MEDIUM: "Orta", LOW: "Düşük" } as Record<string, string>)[stock.kap.importance] ?? stock.kap.importance)}</Text> : null}
      {stock.kap.url ? <Pressable accessibilityRole="link" accessibilityLabel={t("Orijinal KAP bildirimini aç")}
        onPress={() => void openKapDisclosure(stock.kap.url, t)} style={({ pressed }) => [styles.kapLink, pressed && styles.pressed]}>
        <Ionicons name="open-outline" size={19} color={colors.text} />
        <Text style={styles.linkText}>{t("KAP bildirimini aç")}</Text>
      </Pressable> : stock.kap.status === "news" ? <Text style={styles.caption}>{t("Geçerli KAP bağlantısı bulunamadı.")}</Text> : null}
    </Panel>
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  priceCard: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  caption: { color: colors.subtle, fontSize: 12, lineHeight: 18 },
  price: { color: colors.text, fontSize: 34, fontWeight: "800", fontVariant: ["tabular-nums"] },
  kapLink: { backgroundColor: colors.action, borderRadius: radius.md, minHeight: 44, padding: spacing.sm, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  linkText: { color: colors.text, fontSize: 14, fontWeight: "700", flexShrink: 1 },
  pressed: { opacity: 0.75 },
  body: { color: colors.text, fontSize: 14, lineHeight: 21 },
});
