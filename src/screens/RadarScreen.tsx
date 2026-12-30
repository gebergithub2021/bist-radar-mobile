import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { getBist100Analysis } from "../api/client";
import CandidateCard from "../components/CandidateCard";
import { CandidateAnalysis } from "../models/analysis";
import { router } from "expo-router";
import { userErrorMessage } from "../api/transport";
import { colors } from "../theme/tokens";

export default function RadarScreen() {
  const [candidates, setCandidates] = useState<CandidateAnalysis[]>([]);
  const [minimumScore, setMinimumScore] = useState<number>(85);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function loadCandidates(isRefresh = false) {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await getBist100Analysis();

      setCandidates(response.results);
      setMinimumScore(response.minimum_score);
    } catch (err) {
      setError(userErrorMessage(err, "Radar verileri alınamadı."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    let active = true;
    getBist100Analysis().then((response) => {
      if (!active) return;
      setCandidates(response.results);
      setMinimumScore(response.minimum_score);
    }).catch((err) => {
      if (active) setError(userErrorMessage(err, "Radar verileri alınamadı."));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>
          BIST 100 taranıyor...
        </Text>
      </View>
    );
  }

  if (error && candidates.length === 0) {
  return (
    <View style={styles.center}>
      <Text style={styles.errorTitle}>Bağlantı hatası</Text>
      <Text style={styles.errorText}>{error}</Text>

      <Pressable
        style={styles.strategyButton}
        onPress={() => loadCandidates()}
      >
        <Text style={styles.strategyButtonText}>
          Tekrar Dene
        </Text>
      </Pressable>
    </View>
  );
}

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>BistRadarAI</Text>
        <Text style={styles.subtitle}>
          BIST 100 Teknik Radar
        </Text>

        
        <Pressable
          style={styles.strategyButton}
          onPress={() => router.navigate("/strategies")}
        >
        <Text style={styles.strategyButtonText}>
          + Strateji Oluştur
        </Text>
        </Pressable>


        <View style={styles.summary}>
          <Text style={styles.summaryText}>
            Minimum skor: {minimumScore}
          </Text>

          <Text style={styles.summaryText}>
            {candidates.length} aday
          </Text>
        </View>
      </View>

      {error ? <Text style={[styles.errorText, { padding: 12 }]}>Yenileme başarısız; önceki sonuçlar gösteriliyor. {error}</Text> : null}
      <FlatList
        data={candidates}
        keyExtractor={(item) => item.technical.symbol}
        renderItem={({ item }) => (
        <CandidateCard
        candidate={item}
        onTechnicalPress={() =>
        router.push({ pathname: "/stocks/[symbol]/technical", params: { symbol: item.technical.symbol } })
    }
    onFundamentalPress={() =>
      router.push({ pathname: "/stocks/[symbol]/fundamental", params: { symbol: item.technical.symbol } })
      }
      />
      )}
        contentContainerStyle={[
          styles.list,
          candidates.length === 0 && styles.emptyList,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadCandidates(true)}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              Radar temiz
            </Text>
            <Text style={styles.emptyText}>
              Şu anda {minimumScore}+ teknik skora ulaşan
              BIST 100 hissesi bulunamadı.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  center: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },

  loadingText: {
    color: colors.muted,
    fontSize: 16,
    marginTop: 16,
  },

  errorTitle: {
    color: colors.danger,
    fontSize: 20,
    fontWeight: "700",
  },

  errorText: {
    color: colors.muted,
    fontSize: 15,
    marginTop: 10,
    textAlign: "center",
  },

  header: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 18,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "800",
  },

  subtitle: {
    color: "#94A3B8",
    fontSize: 15,
    marginTop: 4,
  },

  
  strategyButton: {
    backgroundColor: colors.action,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
    marginTop: 20,
    alignItems: "center",
  },

  strategyButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },


  summary: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
  },

  summaryText: {
    color: "#64748B",
    fontSize: 13,
  },

  list: {
    paddingHorizontal: 16,
    paddingBottom: 30,
  },

  emptyList: {
    flexGrow: 1,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
  },

  emptyTitle: {
    color: "#E2E8F0",
    fontSize: 20,
    fontWeight: "700",
  },

  emptyText: {
    color: "#94A3B8",
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 21,
  },
});