/** Client strategy contract mirrors the backend's flat rule-group API. */
export const metricLabels = {
  close: "Kapanış", sma20: "SMA 20", rsi14: "RSI 14", macd: "MACD", signal: "MACD sinyal",
  histogram: "MACD histogram", volume_ratio: "Hacim oranı", momentum5: "Momentum 5 (%)",
  momentum20: "Momentum 20 (%)", atr_percent: "ATR (%)", adx14: "ADX 14",
  position_52w: "52H konum (%)", high_52w_distance: "52H zirve uzaklığı (%)", weighted_score: "Teknik skor",
} as const;
export type Metric = keyof typeof metricLabels;
export const operatorLabels = { GT: ">", GTE: "≥", LT: "<", LTE: "≤", EQ: "=", NE: "≠" } as const;
export type Operator = keyof typeof operatorLabels;
export type Logic = "AND" | "OR";
export type DraftCondition = { id: number; metric: Metric; operator: Operator; mode: "value" | "metric"; target: string; compareTo: Metric };
type Condition = { metric: Metric; operator: Operator } & ({ value: number; compare_to?: never } | { compare_to: Metric; value?: never });
export type StrategyPayload = { name: string; universe: "BIST100"; rules: { operator: Logic; children: Condition[] } };
export type ConditionStatus = "MATCH" | "NO_MATCH" | "UNKNOWN";
export type ScanCondition = { actual: number | null; expected: number | null; status: ConditionStatus };
export type StrategyStock = { symbol: string; status: "MATCH" | "UNKNOWN"; conditions: ScanCondition[] };
export type StrategyReport = { matches: StrategyStock[]; unknown: StrategyStock[] };
export const MAX_CONDITIONS = 30;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isMetric(value: unknown): value is Metric {
  return typeof value === "string" && Object.hasOwn(metricLabels, value);
}

/** Never offer a metric unless the backend also advertises it as scannable. */
export function parseStrategyMetrics(value: unknown): Metric[] {
  if (!record(value) || !Array.isArray(value.technical) || value.technical.length > 100
    || value.technical.some((metric) => typeof metric !== "string")) throw new Error("Invalid metric catalog");
  const result = [...new Set(value.technical.filter(isMetric))];
  if (!result.length) throw new Error("No supported technical metrics");
  return result;
}
export function newCondition(id: number, available: readonly Metric[]): DraftCondition {
  const metric = available.includes("rsi14") ? "rsi14" : available[0];
  if (!metric) throw new Error("No supported metrics");
  return { id, metric, operator: "GT", mode: "value", target: "", compareTo: available[0] };
}
export function buildStrategy(name: string, logic: Logic, conditions: readonly DraftCondition[], available: readonly Metric[]): StrategyPayload {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 100 || /[\x00-\x1f\x7f]/.test(trimmed)) throw new Error("Strateji adı 1–100 karakter olmalıdır.");
  if ((logic !== "AND" && logic !== "OR") || !conditions.length || conditions.length > MAX_CONDITIONS) throw new Error("1–30 koşul ekle.");
  const children = conditions.map((condition, index): Condition => {
    if (!isMetric(condition.metric) || !available.includes(condition.metric) || !Object.hasOwn(operatorLabels, condition.operator)) throw new Error(`${index + 1}. koşulda geçerli bir gösterge ve operatör seç.`);
    const base = { metric: condition.metric, operator: condition.operator };
    if (condition.mode === "metric") {
      if (!isMetric(condition.compareTo) || !available.includes(condition.compareTo)) throw new Error(`${index + 1}. koşulda karşılaştırılacak göstergeyi seç.`);
      return { ...base, compare_to: condition.compareTo };
    }
    const raw = condition.target.trim();
    if (condition.mode !== "value" || raw.length > 32 || !/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(raw)) throw new Error(`${index + 1}. koşulda geçerli bir sayı gir.`);
    const value = Number(raw.replace(",", "."));
    if (!Number.isFinite(value)) throw new Error(`${index + 1}. koşulda sonlu bir sayı gir.`);
    return { ...base, value };
  });
  return { name: trimmed, universe: "BIST100", rules: { operator: logic, children } };
}
export function validateAcknowledgement(value: unknown, request: StrategyPayload): void {
  if (!record(value) || value.valid !== true || value.name !== request.name || value.universe !== request.universe) throw new Error("Invalid validation response");
}
function nullableNumber(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}
function compare(a: number, op: Operator, b: number): boolean {
  switch (op) {
    case "GT": return a > b; case "GTE": return a >= b; case "LT": return a < b; case "LTE": return a <= b; case "EQ": return a === b; case "NE": return a !== b;
  }
}
function groupStatus(conditions: ScanCondition[], logic: Logic): ConditionStatus {
  if (logic === "AND") {
    if (conditions.some((c) => c.status === "NO_MATCH")) return "NO_MATCH";
    return conditions.some((c) => c.status === "UNKNOWN") ? "UNKNOWN" : "MATCH";
  }
  if (conditions.some((c) => c.status === "MATCH")) return "MATCH";
  return conditions.some((c) => c.status === "UNKNOWN") ? "UNKNOWN" : "NO_MATCH";
}
export function parseStrategyReport(value: unknown, request: StrategyPayload): StrategyReport {
  if (!record(value) || value.strategy !== request.name || value.universe !== request.universe
    || !Array.isArray(value.results) || !Array.isArray(value.unknown_results)
    || value.count !== value.results.length || value.unknown_count !== value.unknown_results.length
    || value.results.length + value.unknown_results.length > 100) throw new Error("Invalid strategy report");
  const seen = new Set<string>();
  function parseRows(rows: unknown[], status: "MATCH" | "UNKNOWN"): StrategyStock[] {
    return rows.map((row) => {
      if (!record(row) || typeof row.symbol !== "string" || !/^[A-Z0-9]{1,12}$/.test(row.symbol)
        || seen.has(row.symbol) || row.status !== status || !Array.isArray(row.conditions)
        || row.conditions.length !== request.rules.children.length) throw new Error("Invalid strategy result");
      seen.add(row.symbol);
      const conditions = row.conditions.map((condition: unknown, index: number): ScanCondition => {
        const expectedRule = request.rules.children[index];
        if (!record(condition) || condition.metric !== expectedRule.metric || condition.operator !== expectedRule.operator
          || condition.value !== (expectedRule.value ?? null) || condition.compare_to !== (expectedRule.compare_to ?? null)
          || !nullableNumber(condition.actual) || !nullableNumber(condition.expected)) throw new Error("Invalid condition result");
        if (expectedRule.value !== undefined && condition.expected !== expectedRule.value) throw new Error("Invalid numeric threshold");
        const calculatedStatus: ConditionStatus = condition.actual === null || condition.expected === null ? "UNKNOWN"
          : compare(condition.actual, expectedRule.operator, condition.expected) ? "MATCH" : "NO_MATCH";
        if (condition.status !== calculatedStatus) throw new Error("Inconsistent condition status");
        return { actual: condition.actual, expected: condition.expected, status: calculatedStatus };
      });
      if (groupStatus(conditions, request.rules.operator) !== status) throw new Error("Inconsistent group status");
      return { symbol: row.symbol, status, conditions };
    });
  }
  return { matches: parseRows(value.results, "MATCH"), unknown: parseRows(value.unknown_results, "UNKNOWN") };
}
