import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { CandidateAnalysis } from "../models/analysis";

interface CandidateCardProps {
  candidate: CandidateAnalysis;
  onTechnicalPress: () => void;
  onFundamentalPress: () => void;
}

export default function CandidateCard({
  candidate,
  onTechnicalPress,
  onFundamentalPress,
}: CandidateCardProps) {
  const { technical, fundamental } = candidate;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.symbol}>
            {technical.symbol}
          </Text>

          <Text style={styles.rating}>
            {technical.rating}
          </Text>
        </View>

        <View style={styles.scoreContainer}>
          <Text style={styles.scoreLabel}>
            Teknik Skor
          </Text>

          <Text style={styles.score}>
            {technical.score}
          </Text>
        </View>
      </View>

      <View style={styles.divider} />

      <View style={styles.row}>
        <View style={styles.metric}>
          <Text style={styles.metricLabel}>
            Fiyat
          </Text>

          <Text style={styles.metricValue}>
            {technical.technical.close.toFixed(2)} ₺
          </Text>
        </View>

        <View style={styles.metric}>
          <Text style={styles.metricLabel}>
            RSI
          </Text>

          <Text style={styles.metricValue}>
            {technical.technical.rsi14.toFixed(1)}
          </Text>
        </View>

        <View style={styles.metric}>
          <Text style={styles.metricLabel}>
            ADX
          </Text>

          <Text style={styles.metricValue}>
            {technical.technical.adx14.toFixed(1)}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.fundamental}>
          Temel Skor:{" "}
          {fundamental
            ? fundamental.fundamental_score.toFixed(1)
            : "Veri yok"}
        </Text>

        {technical.kap.has_news && (
          <View style={styles.kapBadge}>
            <Text style={styles.kapText}>
              KAP
            </Text>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            pressed && styles.actionButtonPressed,
          ]}
          onPress={onTechnicalPress}
        >
          <Text style={styles.actionButtonText}>
            Teknik Analiz
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.actionButton,
            styles.fundamentalButton,
            pressed && styles.actionButtonPressed,
          ]}
          onPress={onFundamentalPress}
        >
          <Text style={styles.actionButtonText}>
            Temel Analiz
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#151B2D",
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#252D42",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  symbol: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
  },

  rating: {
    color: "#94A3B8",
    fontSize: 13,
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
    fontSize: 26,
    fontWeight: "700",
  },

  divider: {
    height: 1,
    backgroundColor: "#252D42",
    marginVertical: 16,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  metric: {
    flex: 1,
  },

  metricLabel: {
    color: "#64748B",
    fontSize: 12,
    marginBottom: 5,
  },

  metricValue: {
    color: "#E2E8F0",
    fontSize: 15,
    fontWeight: "600",
  },

  footer: {
    marginTop: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  fundamental: {
    color: "#CBD5E1",
    fontSize: 13,
  },

  kapBadge: {
    backgroundColor: "#F59E0B",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  kapText: {
    color: "#111827",
    fontSize: 11,
    fontWeight: "800",
  },

  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },

  actionButton: {
    flex: 1,
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
  },

  fundamentalButton: {
    backgroundColor: "#334155",
  },

  actionButtonPressed: {
    opacity: 0.7,
  },

  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});