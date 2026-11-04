
import { useState } from "react";
import { StyleSheet, Text, TextInput, View, Pressable, ScrollView } from "react-native";

export default function StrategyBuilderScreen() {
  const [strategyName, setStrategyName] = useState("");
  const [selectedMetric, setSelectedMetric] = useState("rsi14");
  const [selectedOperator, setSelectedOperator] = useState("GT");
  const [targetValue, setTargetValue] = useState("50");

  const handleRunStrategy = async () => {
  const numericValue = Number(targetValue.trim().replace(",", "."));

  if (
    !targetValue.trim() ||
    !Number.isFinite(numericValue)
  ) {
    alert("Geçerli bir karşılaştırma değeri gir.");
    return;
  }

  const strategy = {
    name: strategyName.trim() || "Yeni Stratejim",
    universe: "BIST100",
    rules: {
      operator: "AND",
      children: [
        {
          metric: selectedMetric,
          operator: selectedOperator,
          value: numericValue,
        },
      ],
    },
  };

  try {
    const response = await fetch(
      "http://10.0.2.2:8000/strategies/validate",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(strategy),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.log("Strateji doğrulama hatası:", result);
      alert("Strateji doğrulanamadı.");
      return;
    }

    console.log("Strateji doğrulama sonucu:", result);
    alert("Strateji başarıyla doğrulandı!");
  } catch (error) {
    console.log("API bağlantı hatası:", error);
    alert("Backend bağlantısı kurulamadı.");
  }
};

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}
    keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>
        Gelişmiş Strateji Oluşturucu
      </Text>

      <Text style={styles.description}>
        Kendi yatırım stratejini oluştur.
      </Text>

      <Text style={styles.label}>Strateji Adı</Text>

      <TextInput
        style={styles.input}
        placeholder="Örn: RSI ve MACD Stratejim"
        placeholderTextColor="#64748B"
        value={strategyName}
        onChangeText={setStrategyName}
      />
      <Text style={styles.label}>Teknik Gösterge</Text>

        {[
            { label: "RSI", value: "rsi14" },
            { label: "MACD", value: "macd" },
            { label: "SMA20", value: "sma20" },
        ].map((metric) => (
    <Pressable
    key={metric.value}
    style={[
      styles.metricButton,
      selectedMetric === metric.value && styles.metricButtonSelected,
    ]}
    onPress={() => setSelectedMetric(metric.value)}
    >
    <Text style={styles.metricText}>{metric.label}</Text>
    </Pressable>
    ))}
    <Text style={styles.label}>Karşılaştırma Koşulu</Text>

    <View style={styles.operatorRow}>
    {[
        { label: "Büyüktür (>)", value: "GT" },
        { label: "Küçüktür (<)", value: "LT" },
        { label: "Eşittir (=)", value: "EQ" },
    ].map((operator) => (
    <Pressable
      key={operator.value}
      style={[
        styles.operatorButton,
        selectedOperator === operator.value &&
          styles.metricButtonSelected,
      ]}
      onPress={() => setSelectedOperator(operator.value)}
    >
      <Text style={styles.operatorText}>
        {operator.label}
      </Text>
    </Pressable>
  ))}
</View>
        <Text style={styles.label}>Karşılaştırma Değeri</Text>

        <TextInput
        style={styles.input}
        placeholder="Örn: 50"
        placeholderTextColor="#64748B"
        keyboardType="numeric"
        value={targetValue}
        onChangeText={setTargetValue}
        />

        <Text style={styles.label}>Strateji Önizlemesi</Text>

        <View style={styles.previewBox}>
        <Text style={styles.previewText}>
        {selectedMetric === "rsi14" ? "RSI" : selectedMetric.toUpperCase()} {{ GT: ">", LT: "<", EQ: "=" }[selectedOperator]} {targetValue}
  </Text>
</View>

<Pressable style={styles.runButton} onPress={handleRunStrategy}>
  <Text style={styles.runButtonText}>
    Stratejiyi Çalıştır
  </Text>
</Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B1020",
    padding: 20,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 12,
  },
  description: {
    color: "#94A3B8",
    fontSize: 15,
    lineHeight: 22,
  },
  label: {
    color: "#E2E8F0",
    fontSize: 15,
    fontWeight: "600",
    marginTop: 28,
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#1E293B",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: "#FFFFFF",
    fontSize: 16,
  },
  metricButton: {
  backgroundColor: "#1E293B",
  padding: 14,
  borderRadius: 10,
  marginBottom: 8,
  borderWidth: 1,
  borderColor: "#334155",
},
metricButtonSelected: {
  borderColor: "#3B82F6",
  backgroundColor: "#1E3A5F",
},
metricText: {
  color: "#FFFFFF",
  fontSize: 15,
  fontWeight: "600",
},
operatorRow: {
  flexDirection: "row",
  gap: 8,
},
operatorButton: {
  flex: 1,
  backgroundColor: "#1E293B",
  borderWidth: 1,
  borderColor: "#334155",
  borderRadius: 10,
  paddingVertical: 12,
  paddingHorizontal: 6,
  alignItems: "center",
  justifyContent: "center",
},
operatorText: {
  color: "#FFFFFF",
  fontSize: 12,
  fontWeight: "600",
  textAlign: "center",
},
previewBox: {
  backgroundColor: "#172554",
  borderWidth: 1,
  borderColor: "#3B82F6",
  borderRadius: 12,
  padding: 18,
  alignItems: "center",
},
previewText: {
  color: "#FFFFFF",
  fontSize: 20,
  fontWeight: "700",
},

runButton: {
  backgroundColor: "#2563EB",
  borderRadius: 12,
  paddingVertical: 16,
  alignItems: "center",
  marginTop: 24,
},
runButtonText: {
  color: "#FFFFFF",
  fontSize: 16,
  fontWeight: "700",
},
});
