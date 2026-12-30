import { RefreshControl, ScrollView, StyleSheet, Text } from "react-native";
import { getFundamentals } from "../api/client";
import ScreenState from "../components/ScreenState";
import StockDetailHeader from "../components/StockDetailHeader";
import { MetricGrid, MetricRows, Panel, ScaleBar, SignedBars } from "../components/DetailPanels";
import { useStockDetail } from "../hooks/useStockDetail";
import { parseFundamentalDetail, comparablePeriods, formatMetric, formatMoney } from "../models/stockDetailView";
import { colors, spacing } from "../theme/tokens";

const loadFundamental = async (symbol: string) => parseFundamentalDetail(await getFundamentals(symbol), symbol);
const metric = (label: string, value: number | null, suffix = "", digits = 2) => ({ label, value: formatMetric(value, suffix, digits) });
const money = (label: string, value: number | null) => ({ label, value: formatMoney(value) });

export default function FundamentalDetailScreen({ symbol }: { symbol: string }) {
  const state = useStockDetail(symbol, loadFundamental);
  const stock = state.data;
  if (!stock) return <ScreenState title={state.busy ? "Temel analiz yükleniyor" : "Temel analiz alınamadı"} description={state.error || symbol} loading={state.busy} onRetry={state.busy ? undefined : state.refresh} />;
  const { analysis: a, valuation: v, financial: f } = stock;
  const comparable = comparablePeriods(stock.periodEnd, stock.previousPeriodEnd);
  return <ScrollView style={styles.page} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={state.busy} onRefresh={state.refresh} tintColor={colors.primary} />}>
    <StockDetailHeader symbol={symbol} kind="fundamental" score={formatMetric(a.fundamental_score, a.fundamental_score === null ? "" : "/100", 1)} subtitle={"Finansal dönem: " + (stock.periodEnd ?? "—")} receivedAt={state.receivedAt} busy={state.busy} error={state.error} refresh={state.refresh} />
    <Panel title="Temel skor" description="Backend'in bildirdiği skor; finansal verilerin tam olduğunu garanti etmez.">
      <ScaleBar label="Toplam" value={a.fundamental_score} max={100} />
    </Panel>
    <Panel title="Değerleme">
      <MetricGrid rows={[money("Piyasa değeri", v.market_cap), metric("F/K", v.pe_ratio), metric("PD/DD", v.price_to_book), metric("FD / Satış", v.ev_to_sales), metric("FD / FAVÖK", v.ev_to_ebitda)]} />
    </Panel>
    <Panel title="Kârlılık ve büyüme">
      <MetricGrid rows={[metric("ROE", a.roe, "%", 1), metric("TTM ROE", a.roe_ttm, "%", 1), metric("Net marj", a.net_margin, "%", 1), metric("Faiz geliri büyümesi", a.interest_income_growth, "%", 1)]} />
      <SignedBars rows={[{ label: "Ciro büyümesi", value: a.revenue_growth }, { label: "Net kâr büyümesi", value: a.net_income_growth }]} format={(value) => formatMetric(value, "%", 1)} />
    </Panel>
    <Panel title="Dönem karşılaştırması" description="Aynı yıl içi dönem sonlarına ait API değerleri; para birimi ve muhasebe karşılaştırılabilirliği kaynağa bağlıdır.">
      <MetricRows rows={[{ label: "Güncel dönem", value: stock.periodEnd ?? "—" }, { label: "Önceki dönem", value: stock.previousPeriodEnd ?? "—" }]} />
      {comparable && f.revenue !== null && f.previous_revenue !== null ? <><Text style={styles.label}>Hasılat</Text><SignedBars rows={[{ label: stock.previousPeriodEnd!, value: f.previous_revenue }, { label: stock.periodEnd!, value: f.revenue }]} format={formatMoney} /></> : <MetricRows rows={[money("Önceki hasılat", f.previous_revenue), money("Güncel hasılat", f.revenue)]} />}
      {comparable && f.net_income !== null && f.previous_net_income !== null ? <><Text style={styles.label}>Net kâr</Text><SignedBars rows={[{ label: stock.previousPeriodEnd!, value: f.previous_net_income }, { label: stock.periodEnd!, value: f.net_income }]} format={formatMoney} /></> : <MetricRows rows={[money("Önceki net kâr", f.previous_net_income), money("Güncel net kâr", f.net_income)]} />}
      {!comparable ? <Text style={styles.caption}>Eşleşen yıllık dönem tarihleri yok; karşılaştırma grafiği oluşturulmadı.</Text> : null}
    </Panel>
    <Panel title="Borçluluk">
      <MetricRows rows={[metric("Borç / özsermaye", a.debt_to_equity), money("Net borç", a.net_debt)]} />
    </Panel>
    <Panel title="Finansal özet">
      <MetricRows rows={[money("Hasılat", f.revenue), money("Net kâr", f.net_income), money("TTM net kâr", f.ttm_net_income), money("TTM FAVÖK", f.ttm_ebitda), money("Toplam varlık", f.total_assets), money("Özsermaye", f.total_equity), money("Toplam borç", f.total_debt), money("Nakit", f.cash)]} />
    </Panel>
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  label: { color: colors.text, fontSize: 14, fontWeight: "700", marginTop: spacing.sm },
  caption: { color: colors.subtle, fontSize: 12, lineHeight: 18 },
});
