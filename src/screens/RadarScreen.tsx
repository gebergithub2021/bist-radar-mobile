import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { getBist100Analysis } from "../api/client";
import CandidateCard from "../components/CandidateCard";
import { CandidateAnalysis } from "../models/analysis";
import { NativeStackScreenProps } from "@react-navigation/native-stack";

import { RootStackParamList } from "../navigation/types";


type Props = NativeStackScreenProps<
  RootStackParamList,
  "Radar"
>;

export default function RadarScreen ({ navigation,}:Props){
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
      console.error(err);
      setError("Radar verileri alınamadı.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadCandidates();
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

        <View style={styles.summary}>
          <Text style={styles.summaryText}>
            Minimum skor: {minimumScore}
          </Text>

          <Text style={styles.summaryText}>
            {candidates.length} aday
          </Text>
        </View>
      </View>

      <FlatList
        data={candidates}
        keyExtractor={(item) => item.technical.symbol}
        renderItem={({ item }) => (
        <CandidateCard
        candidate={item}
        onTechnicalPress={() =>
        navigation.navigate("TechnicalDetail", {
        symbol: item.technical.symbol,
      })
    }
    onFundamentalPress={() =>
      navigation.navigate("FundamentalDetail", {
        symbol: item.technical.symbol,
      })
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
    backgroundColor: "#0B1020",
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
    fontSize: 16,
    marginTop: 16,
  },

  errorTitle: {
    color: "#F87171",
    fontSize: 20,
    fontWeight: "700",
  },

  errorText: {
    color: "#CBD5E1",
    fontSize: 15,
    marginTop: 10,
    textAlign: "center",
  },

  header: {
    paddingTop: 60,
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