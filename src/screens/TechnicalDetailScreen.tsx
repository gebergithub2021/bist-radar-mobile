import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import {getStockDetail} from "../api/client";
import { ScanItem } from "../models/scan";
import { RootStackParamList } from "../navigation/types";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "TechnicalDetail"
>;

export default function TechnicalDetailScreen ({ route }: Props) {
  const { symbol } = route.params;

  const [stock, setStock] = useState<ScanItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStock() {
      try {
        setLoading(true);
        setError("");

        const response = await getStockDetail(symbol);
        setStock(response);
      } catch (err) {
        console.error(err);
        setError("Hisse detayları alınamadı.");
      } finally {
        setLoading(false);
      }
    }

    loadStock();
  }, [symbol]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>
          {symbol} analiz ediliyor...
        </Text>
      </View>
    );
  }

  if (error || !stock) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorTitle}>Veri alınamadı</Text>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const technical = stock.technical;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <View style={styles.hero}>
        <View>
          <Text style={styles.symbol}>{stock.symbol}</Text>
          <Text style={styles.rating}>{stock.rating}</Text>
        </View>

        <View style={styles.scoreContainer}>
          <Text style={styles.scoreLabel}>Teknik Skor</Text>
          <Text style={styles.score}>{stock.score}</Text>
        </View>
      </View>

      <Text style={styles.price}>
        {technical.close.toFixed(2)} ₺
      </Text>

      <Text style={styles.sectionTitle}>Teknik Göstergeler</Text>

      <View style={styles.grid}>
        <Metric
          label="RSI (14)"
          value={technical.rsi14.toFixed(1)}
        />

        <Metric
          label="ADX (14)"
          value={technical.adx14.toFixed(1)}
        />

        <Metric
          label="SMA (20)"
          value={technical.sma20.toFixed(2)}
        />

        <Metric
          label="MACD"
          value={technical.macd.toFixed(2)}
        />

        <Metric
          label="MACD Signal"
          value={technical.signal.toFixed(2)}
        />

        <Metric
          label="Histogram"
          value={technical.histogram.toFixed(2)}
        />

        <Metric
          label="Hacim Oranı"
          value={technical.volume_ratio.toFixed(2)}
        />

        <Metric
          label="Momentum 5"
          value={technical.momentum5.toFixed(2)}
        />

        <Metric
          label="Momentum 20"
          value={technical.momentum20.toFixed(2)}
        />

        <Metric
          label="ATR %"
          value={technical.atr_percent.toFixed(2)}
        />

        <Metric
          label="52H Pozisyon"
          value={technical.position_52w.toFixed(1)}
        />

        <Metric
          label="52H Zirve Uzaklığı"
          value={technical.high_52w_distance.toFixed(1)}
        />
      </View>

      <Text style={styles.sectionTitle}>Skor Dağılımı</Text>

      <View style={styles.scoreCard}>
        <ScoreRow label="SMA" value={stock.scores.sma} />
        <ScoreRow label="RSI" value={stock.scores.rsi} />
        <ScoreRow label="MACD" value={stock.scores.macd} />

        <View style={styles.scoreDivider} />

        <ScoreRow
          label="Toplam"
          value={stock.scores.total}
          strong
        />
      </View>

      {stock.kap.has_news && (
        <>
          <Text style={styles.sectionTitle}>KAP</Text>

          <View style={styles.kapCard}>
            <Text style={styles.kapBadge}>KAP HABERİ</Text>
            <Text style={styles.kapTitle}>
              {stock.kap.title}
            </Text>
            <Text style={styles.kapImportance}>
              Önem: {stock.kap.importance}
            </Text>
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function ScoreRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: number;
  strong?: boolean;
}) {
  return (
    <View style={styles.scoreRow}>
      <Text
        style={[
          styles.scoreRowLabel,
          strong && styles.strong,
        ]}
      >
        {label}
      </Text>

      <Text
        style={[
          styles.scoreRowValue,
          strong && styles.strong,
        ]}
      >
        {value}
      </Text>
    </View>
  );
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

  rating: {
    color: "#94A3B8",
    fontSize: 15,
    marginTop: 3,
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

  price: {
    color: "#E2E8F0",
    fontSize: 22,
    fontWeight: "700",
    marginTop: 20,
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    marginTop: 30,
    marginBottom: 12,
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },

  metric: {
    width: "48%",
    backgroundColor: "#151B2D",
    borderWidth: 1,
    borderColor: "#252D42",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },

  metricLabel: {
    color: "#64748B",
    fontSize: 12,
  },

  metricValue: {
    color: "#E2E8F0",
    fontSize: 17,
    fontWeight: "700",
    marginTop: 6,
  },

  scoreCard: {
    backgroundColor: "#151B2D",
    borderWidth: 1,
    borderColor: "#252D42",
    borderRadius: 14,
    padding: 16,
  },

  scoreRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 7,
  },

  scoreRowLabel: {
    color: "#94A3B8",
    fontSize: 15,
  },

  scoreRowValue: {
    color: "#E2E8F0",
    fontSize: 15,
  },

  strong: {
    color: "#4ADE80",
    fontWeight: "800",
  },

  scoreDivider: {
    height: 1,
    backgroundColor: "#252D42",
    marginVertical: 7,
  },

  kapCard: {
    backgroundColor: "#151B2D",
    borderWidth: 1,
    borderColor: "#252D42",
    borderRadius: 14,
    padding: 16,
  },

  kapBadge: {
    color: "#F59E0B",
    fontSize: 12,
    fontWeight: "800",
  },

  kapTitle: {
    color: "#E2E8F0",
    fontSize: 15,
    fontWeight: "600",
    marginTop: 8,
    lineHeight: 21,
  },

  kapImportance: {
    color: "#94A3B8",
    fontSize: 13,
    marginTop: 8,
  },
});