import { useLanguage } from "../../i18n/LanguageProvider";
import { router } from "expo-router";
import LanguageSelector from "../../components/LanguageSelector";
import Ionicons from "@expo/vector-icons/Ionicons";
import Constants from "expo-constants";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { getHealth } from "../../api/client";
import { userErrorMessage } from "../../api/transport";
import { newsEnabled } from "../../config/features";
import { isHealthy } from "../../models/dashboard";
import { colors, radius, spacing } from "../../theme/tokens";

type ConnectionStatus = "idle" | "checking" | "connected" | "unavailable";

export default function Settings() {
  const { t, locale } = useLanguage();
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [detail, setDetail] = useState("");
  const generation = useRef(0);
  const pending = useRef(false);
  useEffect(() => () => { ++generation.current; pending.current = false; }, []);

  async function check() {
    if (pending.current) return;
    pending.current = true;
    const id = ++generation.current;
    setStatus("checking");
    setDetail("");
    try {
      const result = await getHealth();
      if (id !== generation.current) return;
      setStatus(isHealthy(result) ? "connected" : "unavailable");
    } catch (error) {
      if (id !== generation.current) return;
      setStatus("unavailable");
      setDetail(userErrorMessage(error, "Bağlantı kontrolü başarısız."));
    } finally {
      if (id === generation.current) {
        pending.current = false;
        setCheckedAt(Date.now());
      }
    }
  }

  const statusLabel = {
    idle: "Henüz kontrol edilmedi",
    checking: "Kontrol ediliyor",
    connected: "Veri bağlantısı var",
    unavailable: "Veri bağlantısı doğrulanamadı",
  }[status];
  const statusColor = status === "connected" ? colors.success
    : status === "unavailable" ? colors.danger : colors.subtle;
  const busy = status === "checking";
  const version = Constants.expoConfig?.version;

  return <ScrollView style={styles.page} contentContainerStyle={styles.content}>
    <View style={styles.brand}>
      <View style={styles.brandIcon}><Ionicons name="pulse-outline" size={32} color={colors.primary} /></View>
      <View style={styles.grow}>
        <Text style={styles.heading}>BistRadarAI</Text>
        <Text style={styles.caption}>{t("Sürüm ")}{version || t("bilgisi yok")}</Text>
      </View>
    </View>
    <View style={styles.card}><LanguageSelector /></View>
    <Pressable accessibilityRole="button" onPress={() => router.push("/about")} style={[styles.card, styles.row]}><Ionicons name="information-circle-outline" size={24} color={colors.primary} /><Text style={[styles.label, styles.grow]}>{t("Hakkında")}</Text><Ionicons name="chevron-forward" color={colors.primary} size={20} /></Pressable>
    <Text accessibilityRole="header" style={styles.sectionTitle}>{t("Bağlantı")}</Text>
    <View style={styles.card}>
      <View style={styles.row} accessibilityLiveRegion="polite">
        <View style={[styles.dot, { backgroundColor: statusColor }]} />
        <Text style={[styles.status, { color: statusColor }]}>{t(statusLabel)}</Text>
      </View>
      {detail ? <Text style={styles.text}>{t(detail)}</Text> : null}
      <Text style={styles.caption}>{checkedAt && !busy
        ? t("Son kontrol: ") + new Date(checkedAt).toLocaleString(locale, { timeZone: "Europe/Istanbul" })
        : t("Veri bağlantısını kontrol edebilirsiniz.")}</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy, busy }}
        disabled={busy} onPress={check} style={[styles.button, busy && styles.disabled]}>
        {busy ? <ActivityIndicator color={colors.text} /> : <Ionicons name="refresh-outline" color={colors.text} size={20} />}
        <Text style={styles.buttonText}>{busy ? t("Kontrol ediliyor") : t("Bağlantıyı kontrol et")}</Text>
      </Pressable>
      <Text style={styles.caption}>{t("Başarılı bağlantı, tüm veri kaynaklarının güncel olduğunu garanti etmez.")}</Text>
    </View>
    <Text accessibilityRole="header" style={styles.sectionTitle}>{t("Veri kapsamı")}</Text>
    <View style={styles.card}>
      <Text style={styles.label}>{t("Teknik radar · BIST 100")}</Text>
      <Text style={styles.text}>{t("Skorlar teknik göstergelere dayanır. Eksik veya doğrulanamayan veriler geçerli sinyal olarak değerlendirilmemelidir.")}</Text>
      <View style={styles.separator} />
      <Text style={styles.label}>{t("Şirket bildirimleri · KAP")}</Text>
      <Text style={styles.text}>{t("KAP erişimi ve veri durumu hisse analizinde ayrı gösterilir.")}</Text>
      {newsEnabled ? <><View style={styles.separator} /><Text style={styles.label}>{t("Finans haberleri")}</Text><Text style={styles.text}>{t("Kaynak durumu ve yayın bilgisi haber ekranında gösterilir.")}</Text></> : null}
    </View>
    <Text accessibilityRole="header" style={styles.sectionTitle}>{t("Bilgilendirme")}</Text>
    <View style={styles.card}>
      <Text style={styles.text}>{t("Piyasa verileri gecikmeli veya eksik olabilir. Analizler yatırım tavsiyesi değildir; alım veya satım garantisi vermez.")}</Text>
    </View>
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  brand: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm },
  brandIcon: { backgroundColor: colors.surfaceRaised, padding: spacing.md, borderRadius: radius.lg },
  grow: { flex: 1 },
  heading: { color: colors.text, fontSize: 25, fontWeight: "800" },
  caption: { color: colors.subtle, fontSize: 12, lineHeight: 18 },
  sectionTitle: { color: colors.text, fontWeight: "700", fontSize: 18 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  dot: { width: 9, height: 9, borderRadius: 5 },
  status: { fontSize: 15, fontWeight: "700", flex: 1 },
  label: { color: colors.text, fontSize: 15, fontWeight: "700" },
  text: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  separator: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, marginVertical: spacing.xs },
  button: { backgroundColor: colors.action, padding: spacing.md, borderRadius: radius.md, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm },
  disabled: { opacity: 0.7 },
  buttonText: { color: colors.text, fontWeight: "700", flexShrink: 1 },
});
