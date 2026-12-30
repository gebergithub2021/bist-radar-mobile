import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { getHealth } from "../../api/client";
import { userErrorMessage } from "../../api/transport";
import { colors, radius, spacing } from "../../theme/tokens";

export default function Settings() {
  const [status, setStatus] = useState("Henüz kontrol edilmedi.");
  const [busy, setBusy] = useState(false);
  async function check() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await getHealth();
      setStatus(result.status === "ok" ? "Backend erişilebilir." : "Backend sağlıklı durum bildirmedi.");
    } catch (error) {
      setStatus(userErrorMessage(error, "Bağlantı kontrolü başarısız."));
    } finally {
      setBusy(false);
    }
  }
  return <ScrollView style={styles.page} contentContainerStyle={styles.content}>
    <Text style={styles.heading}>Bağlantı durumu</Text>
    <Text style={styles.text} accessibilityLiveRegion="polite">{status}</Text>
    <Pressable accessibilityRole="button" disabled={busy} onPress={check} style={styles.button}>
      {busy ? <ActivityIndicator color={colors.text} /> : <Text style={styles.buttonText}>Bağlantıyı kontrol et</Text>}
    </Pressable>
  </ScrollView>;
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  heading: { color: colors.text, fontSize: 22, fontWeight: "700" },
  text: { color: colors.muted, fontSize: 15 },
  button: { backgroundColor: colors.action, padding: spacing.md, borderRadius: radius.md, alignItems: "center" },
  buttonText: { color: colors.text, fontWeight: "700" },
});
