import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import { getFundamentals } from "../api/client";
import { FundamentalResponse } from "../models/fundamentals";
import { RootStackParamList } from "../navigation/types";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "FundamentalDetail"
>;

export default function FundamentalDetailScreen({
  route,
}: Props) {
  const { symbol } = route.params;

  const [fundamentals, setFundamentals] =
    useState<FundamentalResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadFundamentals() {
      try {
        setLoading(true);
        setError("");

        const response = await getFundamentals(symbol);
        setFundamentals(response);
      } catch (err) {
        console.error(err);
        setError("Temel analiz verileri alınamadı.");
      } finally {
        setLoading(false);
      }
    }

    loadFundamentals();
  }, [symbol]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>
          {symbol} temel analizi yükleniyor...
        </Text>
      </View>
    );
  }

  if (error || !fundamentals) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>
          Veri alınamadı
        </Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const analysis = fundamentals.analysis;
  const valuation = fundamentals.valuation;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.hero}>
        <View>
          <Text style={styles.symbol}>
            {fundamentals.symbol}
          </Text>
          <Text style={styles.period}>
            Dönem: {fundamentals.period_end ?? "—"}
          </Text>
        </View>

        <View style={styles.scoreContainer}>
          <Text style={styles.scoreLabel}>
            Temel Skor
          </Text>
          <Text style={styles.score}>
            {analysis.fundamental_score.toFixed(1)}
          </Text>
        </View>
      </View>

        <Text style={styles.sectionTitle}>
        Değerleme
        </Text>

        <View style={styles.card}>
        <Row label="Piyasa Değeri" value={formatMoney(valuation.market_cap)}/>

        <Row label="F/K" value={formatRatio(valuation.pe_ratio)}/>

        <Row label="PD/DD" value={formatRatio(valuation.price_to_book)}/>

        <Row label="FD/Satış" value={formatRatio(valuation.ev_to_sales)}/>
        <Row label="FD/FAVÖK" value={formatRatio(valuation.ev_to_ebitda)}/>
        </View>

      <Text style={styles.sectionTitle}>
        Kârlılık ve Büyüme
      </Text>

      <View style={styles.card}>
        <Row label="ROE" value={formatPercent(analysis.roe)} />
        <Row
          label="TTM ROE"
          value={formatPercent(analysis.roe_ttm)}
        />
        <Row
          label="Net Marj"
          value={formatPercent(analysis.net_margin)}
        />
        <Row
          label="Ciro Büyümesi"
          value={formatPercent(analysis.revenue_growth)}
        />
        <Row
          label="Net Kâr Büyümesi"
          value={formatPercent(analysis.net_income_growth)}
        />

        {analysis.interest_income_growth !== null && (
          <Row
            label="Faiz Geliri Büyümesi"
            value={formatPercent(
              analysis.interest_income_growth
            )}
          />
        )}
      </View>

      <Text style={styles.sectionTitle}>
        Borçluluk
      </Text>

      <View style={styles.card}>
        <Row
          label="Borç / Özsermaye"
          value={formatNumber(analysis.debt_to_equity)}
        />
        <Row
          label="Net Borç"
          value={formatMoney(analysis.net_debt)}
        />
      </View>

      <Text style={styles.sectionTitle}>
        Finansal Özet
      </Text>

      <View style={styles.card}>
        <Row
          label="Hasılat"
          value={formatMoney(fundamentals.revenue)}
        />
        <Row
          label="Net Kâr"
          value={formatMoney(fundamentals.net_income)}
        />
        <Row
          label="TTM Net Kâr"
          value={formatMoney(fundamentals.ttm_net_income)}
        />
        <Row
          label="Toplam Varlık"
          value={formatMoney(fundamentals.total_assets)}
        />
        <Row
          label="Özsermaye"
          value={formatMoney(fundamentals.total_equity)}
        />
        <Row
          label="Toplam Borç"
          value={formatMoney(fundamentals.total_debt)}
        />
        <Row
          label="Nakit"
          value={formatMoney(fundamentals.cash)}
        />
      </View>

      <Text style={styles.sectionTitle}>
        Dönem Karşılaştırması
      </Text>

      <View style={styles.card}>
        <Row
          label="Güncel Dönem"
          value={fundamentals.period_end ?? "—"}
        />
        <Row
          label="Önceki Dönem"
          value={fundamentals.previous_period_end ?? "—"}
        />
        <Row
          label="Önceki Hasılat"
          value={formatMoney(fundamentals.previous_revenue)}
        />
        <Row
          label="Önceki Net Kâr"
          value={formatMoney(
            fundamentals.previous_net_income
          )}
        />
      </View>
    </ScrollView>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function formatPercent(value: number | null): string {
  if (value === null) {
    return "—";
  }

  return `${value.toFixed(1)}%`;
}

function formatNumber(value: number | null): string {
  if (value === null) {
    return "—";
  }

  return value.toFixed(2);
}

function formatMoney(value: number | null): string {
  if (value === null) {
    return "—";
  }

  const absoluteValue = Math.abs(value);

  if (absoluteValue >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2)} Mr ₺`;
  }

  if (absoluteValue >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)} Mn ₺`;
  }

  if (absoluteValue >= 1_000) {
    return `${(value / 1_000).toFixed(2)} Bin ₺`;
  }

  return `${value.toFixed(2)} ₺`;
}

function formatRatio(value: number | null): string {
  if (value === null) {
    return "—";
  }

  return value.toFixed(2);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B1020",
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  center: {
    flex: 1,
    backgroundColor: "#0B1020",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  loadingText: {
    color: "#CBD5E1",
    marginTop: 16,
    fontSize: 16,
  },

  errorTitle: {
    color: "#F87171",
    fontSize: 20,
    fontWeight: "700",
  },

  errorText: {
    color: "#CBD5E1",
    marginTop: 8,
    textAlign: "center",
  },

  hero: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  symbol: {
    color: "#FFFFFF",
    fontSize: 34,
    fontWeight: "800",
  },

  period: {
    color: "#94A3B8",
    fontSize: 13,
    marginTop: 5,
  },

  scoreContainer: {
    alignItems: "flex-end",
  },

  scoreLabel: {
    color: "#94A3B8",
    fontSize: 12,
  },

  score: {
    color: "#4ADE80",
    fontSize: 34,
    fontWeight: "800",
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    marginTop: 30,
    marginBottom: 12,
  },

  card: {
    backgroundColor: "#151B2D",
    borderWidth: 1,
    borderColor: "#252D42",
    borderRadius: 14,
    padding: 16,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
  },

  rowLabel: {
    color: "#94A3B8",
    fontSize: 14,
    flex: 1,
  },

  rowValue: {
    color: "#E2E8F0",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "right",
  },
});