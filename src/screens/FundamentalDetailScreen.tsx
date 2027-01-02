import { useLanguage } from "../i18n/LanguageProvider";
import { RefreshControl, ScrollView, StyleSheet, Text } from "react-native";
import { getFundamentals } from "../api/client";
import ScreenState from "../components/ScreenState";
import StockDetailHeader from "../components/StockDetailHeader";
import { MetricGrid, MetricRows, Panel, ScaleBar, SignedBars } from "../components/DetailPanels";
import { useStockDetail } from "../hooks/useStockDetail";
import { parseFundamentalDetail, comparablePeriods, formatMetric as baseFormatMetric, formatMoney as baseFormatMoney } from "../models/stockDetailView";
import { colors, spacing } from "../theme/tokens";

const loadFundamental = async (symbol: string) => parseFundamentalDetail(await getFundamentals(symbol), symbol);

export default function FundamentalDetailScreen({ symbol }: { symbol: string }) {
  const { t, locale } = useLanguage();
  const formatMetric = (value: number | null, suffix = "", digits = 2) => baseFormatMetric(value, suffix, digits, locale);
  const formatMoney = (value: number | null) => baseFormatMoney(value, locale);
  const metric = (label: string, value: number | null, suffix = "", digits = 2) => ({ label, value: formatMetric(value, suffix, digits) });
  const money = (label: string, value: number | null) => ({ label, value: formatMoney(value) });
  const state = useStockDetail(symbol, loadFundamental);
  const stock = state.data;
  if (!stock) return <ScreenState title={state.busy ? t("Temel analiz yükleniyor") : t("Temel analiz alınamadı")} description={state.error || symbol} loading={state.busy} onRetry={state.busy ? undefined : state.refresh} />;
  const { analysis: a, valuation: v, financial: f } = stock;
  const comparable = comparablePeriods(stock.periodEnd, stock.previousPeriodEnd);
  return <ScrollView style={styles.page} contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={state.busy} onRefresh={state.refresh} tintColor={colors.primary} />}>
    <StockDetailHeader symbol={symbol} kind="fundamental" score={formatMetric(a.fundamental_score, a.fundamental_score === null ? "" : "/100", 1)} subtitle={t("Finansal dönem: ") + (stock.periodEnd ?? "—")} receivedAt={state.receivedAt} busy={state.busy} error={state.error} refresh={state.refresh} />
    <Panel title={t("Temel skor")} description={t("Backend'in bildirdiği skor; finansal verilerin tam olduğunu garanti etmez.")}>
      <ScaleBar label={t("Toplam")} value={a.fundamental_score} max={100} />
    </Panel>
    <Panel title={t("Değerleme")}>
      <MetricGrid rows={[money(t("Piyasa değeri"), v.market_cap), metric(t("F/K"), v.pe_ratio), metric(t("PD/DD"), v.price_to_book), metric(t("FD / Satış"), v.ev_to_sales), metric(t("FD / FAVÖK"), v.ev_to_ebitda)]} />
    </Panel>
    <Panel title={t("Kârlılık ve büyüme")}>
      <MetricGrid rows={[metric("ROE", a.roe, "%", 1), metric("TTM ROE", a.roe_ttm, "%", 1), metric(t("Net marj"), a.net_margin, "%", 1), metric(t("Faiz geliri büyümesi"), a.interest_income_growth, "%", 1)]} />
      <SignedBars rows={[{ label: t("Ciro büyümesi"), value: a.revenue_growth }, { label: t("Net kâr büyümesi"), value: a.net_income_growth }]} format={(value) => formatMetric(value, "%", 1)} />
    </Panel>
    <Panel title={t("Dönem karşılaştırması")} description={t("Aynı yıl içi dönem sonlarına ait API değerleri; para birimi ve muhasebe karşılaştırılabilirliği kaynağa bağlıdır.")}>
      <MetricRows rows={[{ label: t("Güncel dönem"), value: stock.periodEnd ?? "—" }, { label: t("Önceki dönem"), value: stock.previousPeriodEnd ?? "—" }]} />
      {comparable && f.revenue !== null && f.previous_revenue !== null ? <><Text style={styles.label}>{t("Hasılat")}</Text><SignedBars rows={[{ label: stock.previousPeriodEnd!, value: f.previous_revenue }, { label: stock.periodEnd!, value: f.revenue }]} format={formatMoney} /></> : <MetricRows rows={[money(t("Önceki hasılat"), f.previous_revenue), money(t("Güncel hasılat"), f.revenue)]} />}
      {comparable && f.net_income !== null && f.previous_net_income !== null ? <><Text style={styles.label}>{t("Net kâr")}</Text><SignedBars rows={[{ label: stock.previousPeriodEnd!, value: f.previous_net_income }, { label: stock.periodEnd!, value: f.net_income }]} format={formatMoney} /></> : <MetricRows rows={[money(t("Önceki net kâr"), f.previous_net_income), money(t("Güncel net kâr"), f.net_income)]} />}
      {!comparable ? <Text style={styles.caption}>{t("Eşleşen yıllık dönem tarihleri yok; karşılaştırma grafiği oluşturulmadı.")}</Text> : null}
    </Panel>
    <Panel title={t("Borçluluk")}>
      <MetricRows rows={[metric(t("Borç / özsermaye"), a.debt_to_equity), money(t("Net borç"), a.net_debt)]} />
    </Panel>
    <Panel title={t("Finansal özet")}>
      <MetricRows rows={[money(t("Hasılat"), f.revenue), money(t("Net kâr"), f.net_income), money(t("TTM net kâr"), f.ttm_net_income), money(t("TTM FAVÖK"), f.ttm_ebitda), money(t("Toplam varlık"), f.total_assets), money(t("Özsermaye"), f.total_equity), money(t("Toplam borç"), f.total_debt), money(t("Nakit"), f.cash)]} />
    </Panel>
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  label: { color: colors.text, fontSize: 14, fontWeight: "700", marginTop: spacing.sm },
  caption: { color: colors.subtle, fontSize: 12, lineHeight: 18 },
});
