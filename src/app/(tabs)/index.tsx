import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, radius, spacing } from "../../theme/tokens";

export default function Home() {
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.title}>Piyasa radarı</Text>
        <Text style={styles.description}>BIST 100 hisseleri, teknik ve temel analizler, finans haberleri.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.navigate("/radar")} style={styles.action}>
          <Text style={styles.actionText}>Radarı aç</Text>
          <Ionicons name="arrow-forward" size={20} color={colors.text} />
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.navigate("/strategies")} style={styles.card}>
        <Ionicons name="options-outline" color={colors.primary} size={24} />
        <View style={{ flex: 1 }}><Text style={styles.cardTitle}>Stratejiler</Text><Text style={styles.description}>Koşullarını oluştur ve doğrula.</Text></View>
        <Ionicons name="chevron-forward" color={colors.subtle} size={20} />
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => router.navigate("/news")} style={styles.card}>
        <Ionicons name="newspaper-outline" color={colors.primary} size={24} />
        <View style={{ flex: 1 }}><Text style={styles.cardTitle}>Finans haberleri</Text><Text style={styles.description}>Resmî kaynakların son duyuruları.</Text></View>
        <Ionicons name="chevron-forward" color={colors.subtle} size={20} />
      </Pressable>
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md },
  hero: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 28, fontWeight: "800", color: colors.text },
  description: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  action: { backgroundColor: colors.action, borderRadius: radius.md, padding: spacing.md, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  actionText: { color: colors.text, fontWeight: "700", fontSize: 15 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: spacing.md, flexDirection: "row", gap: spacing.md, alignItems: "center" },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "700" },
});
