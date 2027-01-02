import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import * as Linking from "expo-linking";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getStockDetail } from "../api/client";
import ScreenState from "../components/ScreenState";
import StockDetailHeader from "../components/StockDetailHeader";
import { MetricGrid, Panel, ScaleBar, SignedBars } from "../components/DetailPanels";
import { useStockDetail } from "../hooks/useStockDetail";
import { parseTechnicalDetail, formatMetric, isSafeKapDisclosureLink } from "../models/stockDetailView";
import { colors, radius, spacing } from "../theme/tokens";

const loadTechnical = async (symbol: string) => parseTechnicalDetail(await getStockDetail(symbol), symbol);
async function openKapDisclosure(url: string | null) {
  if (!isSafeKapDisclosureLink(url)) return;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("KAP bildirimi açılamadı.", "Bağlantıyı daha sonra tekrar deneyin.");
  }
}

const metric = (label: string, value: number | null, suffix = "", digits = 2) => ({ label, value: formatMetric(value, suffix, digits) });

export default function TechnicalDetailScreen({ symbol }: { symbol: string }) {
  const state = useStockDetail(symbol, loadTechnical);
  const stock = state.data;
  if (!stock) return <ScreenState title={state.busy ? "Teknik analiz yükleniyor" : "Teknik analiz alınamadı"} description={state.error || symbol} loading={state.busy} onRetry={state.busy ? undefined : state.refresh} />;
  const t = stock.technical;
  return <ScrollView style={styles.page} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={state.busy} onRefresh={state.refresh} tintColor={colors.primary} />}>
    <StockDetailHeader symbol={symbol} kind="technical" score={stock.score + "/100"} subtitle={stock.rating ? "Model sınıfı: " + stock.rating : "Model sınıfı yok"} receivedAt={state.receivedAt} busy={state.busy} error={state.error} refresh={state.refresh} />
    <View style={styles.priceCard}>
      <Text style={styles.caption}>Son kapanış</Text><Text style={styles.price}>{formatMetric(t.close, " ₺")}</Text>
      <Text style={styles.caption}>SMA 20: {formatMetric(t.sma20, " ₺")}</Text>
      <Text style={styles.caption}>Canlı fiyat veya tarihsel fiyat serisi değildir.</Text>
    </View>
    <Panel title="52 haftalık konum" description="API'nin bildirdiği 52 haftalık aralık içindeki konum.">
      <ScaleBar label="Aralık içindeki konum (%)" value={t.position_52w} max={100} />
      <MetricGrid rows={[metric("Zirveye uzaklık", t.high_52w_distance, "%", 1), metric("ATR / fiyat", t.atr_percent, "%")]} />
    </Panel>
    <Panel title="Momentum" description="Aynı ölçekli yüzde değişimleri; zaman serisi değildir.">
      <SignedBars rows={[{ label: "5 işlem günü", value: t.momentum5 }, { label: "20 işlem günü", value: t.momentum20 }]} format={(v) => formatMetric(v, "%")} />
    </Panel>
    <Panel title="Teknik göstergeler">
      <MetricGrid rows={[metric("RSI 14", t.rsi14, "", 1), metric("ADX 14", t.adx14, "", 1), metric("SMA 20", t.sma20, " ₺"), metric("MACD", t.macd), metric("MACD sinyal", t.signal), metric("MACD Histogram", t.histogram), metric("Hacim oranı", t.volume_ratio, "×"), metric("ATR 14", t.atr14), metric("ATR / fiyat", t.atr_percent, "%"), metric("52H konum", t.position_52w, "%", 1)]} />
    </Panel>
    <Panel title="Teknik skor dağılımı" description="MACD puanı çizgi değerine değil, histogramın kapanış fiyatına oranına dayanır.">
      {stock.scores ? <><ScaleBar label="SMA" value={stock.scores.sma} max={30} /><ScaleBar label="RSI" value={stock.scores.rsi} max={30} /><ScaleBar label="MACD Histogram" value={stock.scores.macd} max={40} /><ScaleBar label="Toplam" value={stock.scores.total} max={100} /></> : <Text style={styles.caption}>Skor dağılımı eksik veya tutarsız.</Text>}
    </Panel>
    <Panel title="KAP bildirimi">
      <Text style={styles.body}>{stock.kap.status === "news" ? stock.kap.title ?? "Bildirim başlığı alınamadı." : stock.kap.status === "unavailable" ? "KAP servisine ulaşılamıyor." : stock.kap.status === "none" ? "KAP bildirimi gösterilmiyor." : "KAP durumu bilinmiyor."}</Text>
      {stock.kap.importance ? <Text style={styles.caption}>Önem: {stock.kap.importance}</Text> : null}
      {stock.kap.url ? <Pressable accessibilityRole="link" accessibilityLabel="Orijinal KAP bildirimini aç"
        onPress={() => void openKapDisclosure(stock.kap.url)} style={({ pressed }) => [styles.kapLink, pressed && styles.pressed]}>
        <Ionicons name="open-outline" size={19} color={colors.text} />
        <Text style={styles.linkText}>KAP bildirimini aç</Text>
      </Pressable> : stock.kap.status === "news" ? <Text style={styles.caption}>Geçerli KAP bağlantısı bulunamadı.</Text> : null}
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
