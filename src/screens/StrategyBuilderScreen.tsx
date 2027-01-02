import { useLanguage } from "../i18n/LanguageProvider";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { getStrategyMetrics, runStrategyScan, validateStrategy } from "../api/client";
import { userErrorMessage } from "../api/transport";
import ScreenState from "../components/ScreenState";
import { buildStrategy, MAX_CONDITIONS, metricLabels, newCondition, operatorLabels, parseStrategyMetrics, parseStrategyReport, validateAcknowledgement, type DraftCondition, type Logic, type Metric, type Operator, type StrategyPayload, type StrategyReport } from "../models/strategyBuilder";
import { formatMetric as baseFormatMetric } from "../models/stockDetailView";
import { colors, radius, spacing } from "../theme/tokens";

const operators = Object.keys(operatorLabels) as Operator[];

function Choice({ label, value, choices, onChange, disabled }: { label: string; value: Metric; choices: Metric[]; onChange: (value: Metric) => void; disabled: boolean }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  return <View style={styles.field}>
    <Text style={styles.label}>{t(label)}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={t(label) + ": " + t(metricLabels[value])} accessibilityState={{ expanded: open, disabled }} disabled={disabled} onPress={() => setOpen(!open)} style={styles.select}>
      <Text style={styles.inputText}>{t(metricLabels[value])}</Text><Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={colors.subtle} />
    </Pressable>
    {open && !disabled ? <View style={styles.chips}>{choices.map((metric) => <Chip key={metric} label={metricLabels[metric]} selected={metric === value} onPress={() => { onChange(metric); setOpen(false); }} />)}</View> : null}
  </View>;
}
function Chip({ label, selected, disabled, onPress }: { label: string; selected: boolean; disabled?: boolean; onPress: () => void }) {
  const { t } = useLanguage();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected, disabled: Boolean(disabled) }} disabled={disabled} onPress={onPress} style={[styles.chip, selected && styles.selected, disabled && styles.disabled]}><Text style={[styles.chipText, selected && styles.selectedText]}>{t(label)}</Text></Pressable>;
}
const statuses = { MATCH: "Eşleşti", NO_MATCH: "Eşleşmedi", UNKNOWN: "Belirsiz" };

export default function StrategyBuilderScreen() {
  const { t, locale } = useLanguage();
  const formatMetric = (value: number | null) => baseFormatMetric(value, "", 2, locale);
  const [available, setAvailable] = useState<Metric[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [name, setName] = useState(() => t("Yeni stratejim"));
  const [logic, setLogic] = useState<Logic>("AND");
  const [conditions, setConditions] = useState<DraftCondition[]>([]);
  const [busy, setBusy] = useState<"validate" | "scan" | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; success: boolean } | null>(null);
  const [result, setResult] = useState<{ request: StrategyPayload; report: StrategyReport } | null>(null);
  const [resultTab, setResultTab] = useState<"matches" | "unknown">("matches");
  const [expanded, setExpanded] = useState<string | null>(null);
  const nextId = useRef(1);
  const generation = useRef(0);
  const locked = useRef(false);

  const loadMetrics = useCallback(async () => {
    const id = ++generation.current;
    setCatalogLoading(true);
    setCatalogError("");
    try {
      const metrics = parseStrategyMetrics(await getStrategyMetrics());
      if (generation.current !== id) return;
      setAvailable(metrics);
      setConditions([newCondition(nextId.current++, metrics)]);
    } catch (err) {
      if (generation.current === id) setCatalogError(userErrorMessage(err, "Taranabilir göstergeler alınamadı."));
    } finally {
      if (generation.current === id) setCatalogLoading(false);
    }
  }, []);
  const invalidate = useCallback(() => { ++generation.current; locked.current = false; }, []);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) void loadMetrics(); });
    return () => { active = false; invalidate(); };
  }, [loadMetrics, invalidate]);

  function changed() { setFeedback(null); setResult(null); setExpanded(null); }
  function edit(id: number, patch: Partial<DraftCondition>) {
    if (locked.current) return;
    changed();
    setConditions((rows) => rows.map((row) => row.id === id ? { ...row, ...patch } : row));
  }
  function add() {
    if (locked.current || conditions.length >= MAX_CONDITIONS) return;
    changed();
    const condition = newCondition(nextId.current++, available);
    setConditions((rows) => rows.length < MAX_CONDITIONS ? [...rows, condition] : rows);
  }
  function remove(id: number) {
    if (locked.current || conditions.length <= 1) return;
    changed();
    setConditions((rows) => rows.length > 1 ? rows.filter((row) => row.id !== id) : rows);
  }
  async function submit(mode: "validate" | "scan") {
    if (locked.current) return;
    let request: StrategyPayload;
    try { request = buildStrategy(name, logic, conditions, available); }
    catch (error) { setFeedback({ success: false, text: error instanceof Error ? error.message : "Koşulları kontrol et." }); return; }
    locked.current = true;
    const id = ++generation.current;
    setBusy(mode); setFeedback(null); setResult(null); setExpanded(null);
    try {
      if (mode === "validate") {
        validateAcknowledgement(await validateStrategy(request), request);
        if (id === generation.current) setFeedback({ success: true, text: "Strateji doğrulandı. Henüz piyasa taraması yapılmadı." });
      } else {
        const report = parseStrategyReport(await runStrategyScan(request), request);
        if (id === generation.current) {
          setResult({ request, report });
          setResultTab("matches");
          setFeedback({ success: true, text: "Tarama yanıtı alındı." });
        }
      }
    } catch (error) {
      if (id === generation.current) setFeedback({ success: false, text: userErrorMessage(error, "Strateji yanıtı alınamadı veya geçersiz.") });
    } finally {
      if (id === generation.current) { locked.current = false; setBusy(null); }
    }
  }

  if (catalogLoading) return <ScreenState title={t("Göstergeler yükleniyor")} loading />;
  if (catalogError || !available.length) return <ScreenState title={t("Strateji göstergeleri alınamadı")} description={catalogError} onRetry={loadMetrics} />;
  const disabled = busy !== null;
  return <ScrollView style={styles.page} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <View style={styles.titleRow}><View style={styles.grow}><Text style={styles.title}>{t("Strateji oluştur")}</Text><Text style={styles.caption}>{t("BIST 100 · teknik göstergeler")}</Text></View><Ionicons name="options-outline" size={28} color={colors.primary} /></View>
    <View style={styles.panel}>
      <Text style={styles.label}>{t("Strateji adı")}</Text>
      <TextInput accessibilityLabel={t("Strateji adı")} editable={!disabled} style={styles.input} value={name} maxLength={100} onChangeText={(text) => { if (!locked.current) { changed(); setName(text); } }} />
      <Text style={styles.label}>{t("Koşullar nasıl birleştirilsin?")}</Text>
      <View style={styles.chips}>
        <Chip label={t("VE · Tümü")} selected={logic === "AND"} disabled={disabled} onPress={() => { if (!locked.current) { changed(); setLogic("AND"); } }} />
        <Chip label={t("VEYA · En az biri")} selected={logic === "OR"} disabled={disabled} onPress={() => { if (!locked.current) { changed(); setLogic("OR"); } }} />
      </View>
    </View>
    <View style={styles.titleRow}><Text style={styles.section}>{t("Koşullar")}</Text><Text style={styles.caption}>{conditions.length}/{MAX_CONDITIONS}</Text></View>
    {conditions.map((condition, index) => <View key={condition.id} style={styles.panel}>
      <View style={styles.titleRow}><Text style={styles.section}>{index + 1}{t(". koşul")}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={(index + 1) + ". " + t("Koşulu sil")} accessibilityState={{ disabled: disabled || conditions.length === 1 }} disabled={disabled || conditions.length === 1} onPress={() => remove(condition.id)} style={[styles.iconButton, (disabled || conditions.length === 1) && styles.disabled]}><Ionicons name="trash-outline" color={colors.danger} size={20} /></Pressable>
      </View>
      <Choice label={t("Gösterge")} value={condition.metric} choices={available} disabled={disabled} onChange={(metric) => edit(condition.id, { metric })} />
      <Text style={styles.label}>{t("Karşılaştırma")}</Text>
      <View style={styles.chips}>{operators.map((operator) => <Chip key={operator} label={operatorLabels[operator]} selected={condition.operator === operator} disabled={disabled} onPress={() => edit(condition.id, { operator })} />)}</View>
      <View style={styles.chips}>
        <Chip label={t("Sabit sayı")} selected={condition.mode === "value"} disabled={disabled} onPress={() => edit(condition.id, { mode: "value" })} />
        <Chip label={t("Diğer gösterge")} selected={condition.mode === "metric"} disabled={disabled} onPress={() => edit(condition.id, { mode: "metric" })} />
      </View>
      {condition.mode === "value" ? <TextInput accessibilityLabel={(index + 1) + ". " + t("Karşılaştırma değeri")} editable={!disabled} style={styles.input} placeholder={t("Sayı gir")} placeholderTextColor={colors.subtle} keyboardType="numbers-and-punctuation" maxLength={32} value={condition.target} onChangeText={(target) => edit(condition.id, { target })} /> : <Choice label={t("Karşılaştırılacak gösterge")} value={condition.compareTo} choices={available} disabled={disabled} onChange={(compareTo) => edit(condition.id, { compareTo })} />}
    </View>)}
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || conditions.length >= MAX_CONDITIONS }} disabled={disabled || conditions.length >= MAX_CONDITIONS} onPress={add} style={[styles.secondary, (disabled || conditions.length >= MAX_CONDITIONS) && styles.disabled]}><Ionicons name="add-circle-outline" color={colors.primary} size={20} /><Text style={styles.secondaryText}>{t("Koşul ekle")}</Text></Pressable>
    <View style={styles.panel}><Text style={styles.section}>{t("Strateji önizlemesi")}</Text>
      {conditions.map((c, i) => <Text key={c.id} style={styles.preview}>{i ? (logic === "AND" ? t("VE  ") : t("VEYA  ")) : ""}{t(metricLabels[c.metric])} {operatorLabels[c.operator]} {c.mode === "metric" ? t(metricLabels[c.compareTo]) : c.target || "—"}</Text>)}
    </View>
    <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={() => void submit("validate")} style={[styles.secondary, disabled && styles.disabled]}><Text style={styles.secondaryText}>{t("Stratejiyi doğrula")}</Text></Pressable>
    <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={() => void submit("scan")} style={[styles.primary, disabled && styles.disabled]}>{busy === "scan" ? <ActivityIndicator color={colors.text} /> : <Ionicons name="scan-outline" color={colors.text} size={20} />}<Text style={styles.primaryText}>{busy === "scan" ? t("BIST 100 taranıyor...") : t("Stratejiyle tara")}</Text></Pressable>
    {busy === "validate" ? <ActivityIndicator color={colors.primary} /> : null}
    {feedback ? <Text accessibilityLiveRegion="polite" style={[styles.message, { color: feedback.success ? colors.success : colors.warning }]}>{t(feedback.text)}</Text> : null}
    {result ? <View style={styles.panel}>
      <Text style={styles.section}>{result.request.name}{t(" · Sonuç")}</Text>
      <View style={styles.chips}>
        <Chip label={t("Eşleşen") + " (" + result.report.matches.length + ")"} selected={resultTab === "matches"} onPress={() => { setResultTab("matches"); setExpanded(null); }} />
        <Chip label={t("Belirsiz") + " (" + result.report.unknown.length + ")"} selected={resultTab === "unknown"} onPress={() => { setResultTab("unknown"); setExpanded(null); }} />
      </View>
      <Text style={styles.caption}>{t("Yalnızca sunucunun döndürdüğü eşleşen ve belirsiz sonuçlar. Tüm hisselerin başarıyla tarandığı anlamına gelmez.")}</Text>
      {result.report[resultTab].length === 0 ? <Text style={styles.caption}>{t("Bu grupta sonuç dönmedi.")}</Text> : result.report[resultTab].map((stock) => <View key={stock.symbol} style={styles.resultCard}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: expanded === stock.symbol }} onPress={() => setExpanded(expanded === stock.symbol ? null : stock.symbol)} style={styles.titleRow}>
          <Text style={styles.section}>{stock.symbol}</Text><Text style={{ color: stock.status === "MATCH" ? colors.primary : colors.warning }}>{t(statuses[stock.status])}</Text><Ionicons name={expanded === stock.symbol ? "chevron-up" : "chevron-down"} color={colors.subtle} size={18} />
        </Pressable>
        {expanded === stock.symbol ? <>
          {stock.conditions.map((condition, index) => {
            const rule = result.request.rules.children[index];
            return <View key={index} style={styles.resultCondition}><Text style={styles.label}>{t(metricLabels[rule.metric])} {operatorLabels[rule.operator]} {rule.compare_to ? t(metricLabels[rule.compare_to]) : formatMetric(rule.value ?? null)}</Text><Text style={styles.caption}>{t("Gerçekleşen: ")}{formatMetric(condition.actual)}{t(" · Beklenen: ")}{formatMetric(condition.expected)}</Text><Text style={styles.caption}>{t(statuses[condition.status])}</Text></View>;
          })}
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/stocks/[symbol]/technical", params: { symbol: stock.symbol } })} style={styles.secondary}><Text style={styles.secondaryText}>{t("Teknik analizi aç")}</Text><Ionicons name="chevron-forward" color={colors.primary} size={18} /></Pressable>
        </> : null}
      </View>)}
    </View> : null}
  </ScrollView>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  grow: { flex: 1, gap: 4 },
  title: { color: colors.text, fontSize: 25, fontWeight: "800" },
  section: { color: colors.text, fontSize: 17, fontWeight: "700" },
  caption: { color: colors.subtle, fontSize: 12, lineHeight: 18 },
  panel: { padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, gap: spacing.sm },
  label: { color: colors.muted, fontWeight: "600", fontSize: 14, lineHeight: 20 },
  field: { gap: spacing.sm },
  input: { color: colors.text, backgroundColor: colors.background, borderRadius: radius.md, borderColor: colors.border, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 12, minHeight: 46, fontSize: 15 },
  inputText: { color: colors.text, fontSize: 15, flex: 1 },
  select: { minHeight: 46, borderRadius: radius.md, borderColor: colors.border, borderWidth: 1, backgroundColor: colors.background, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderRadius: radius.md, paddingHorizontal: 12, minHeight: 44, justifyContent: "center", backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1 },
  selected: { borderColor: colors.primary, backgroundColor: colors.surfaceRaised },
  chipText: { color: colors.muted, fontSize: 13, fontWeight: "600" },
  selectedText: { color: colors.primary },
  iconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceRaised, borderRadius: radius.md },
  disabled: { opacity: 0.55 },
  secondary: { minHeight: 46, padding: 12, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border, justifyContent: "center", alignItems: "center", flexDirection: "row", gap: spacing.sm },
  secondaryText: { color: colors.primary, fontWeight: "700", fontSize: 14 },
  primary: { minHeight: 50, padding: 12, backgroundColor: colors.action, borderRadius: radius.md, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: spacing.sm },
  primaryText: { color: colors.text, fontWeight: "700", fontSize: 15 },
  preview: { color: colors.text, fontSize: 14, lineHeight: 21 },
  message: { fontSize: 14, lineHeight: 21 },
  resultCard: { backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: 12, gap: spacing.sm },
  resultCondition: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: spacing.sm, gap: 3 },
});
