/** Safe projections for detail screens; missing measurements never become zero. */
const technicalKeys = ["close", "sma20", "rsi14", "macd", "signal", "histogram", "volume_ratio",
  "momentum5", "momentum20", "position_52w", "high_52w_distance", "atr14", "atr_percent", "adx14"] as const;
const financialKeys = ["revenue", "net_income", "ttm_net_income", "ttm_ebitda", "total_assets",
  "total_equity", "total_debt", "cash", "previous_revenue", "previous_net_income"] as const;
const valuationKeys = ["market_cap", "pe_ratio", "price_to_book", "ev_to_sales", "ev_to_ebitda"] as const;
const analysisKeys = ["roe", "roe_ttm", "net_margin", "revenue_growth", "net_income_growth",
  "interest_income_growth", "debt_to_equity", "net_debt", "fundamental_score"] as const;
type Metrics<K extends string> = Record<K, number | null>;
export type TechnicalDetail = {
  symbol: string; score: number; rating: string | null;
  technical: Metrics<typeof technicalKeys[number]>;
  scores: { sma: number; rsi: number; macd: number; total: number } | null;
  kap: { status: "news" | "none" | "unavailable" | "unknown"; title: string | null; importance: string | null; url: string | null };
};
export type FundamentalDetail = {
  symbol: string; periodEnd: string | null; previousPeriodEnd: string | null;
  financial: Metrics<typeof financialKeys[number]>;
  valuation: Metrics<typeof valuationKeys[number]>;
  analysis: Metrics<typeof analysisKeys[number]>;
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function numberValue(value: unknown, low = -Infinity, high = Infinity): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= low && value <= high ? value : null;
}
function safeScore(value: unknown, max = 100): number | null {
  const n = numberValue(value, 0, max);
  return n !== null && Number.isInteger(n) ? n : null;
}
function project<K extends string>(value: unknown, keys: readonly K[]): Metrics<K> {
  const input = record(value) ? value : {};
  return Object.fromEntries(keys.map((key) => [key, numberValue(input[key])])) as Metrics<K>;
}
function validateIdentity(value: unknown, symbol: string): asserts value is Record<string, unknown> {
  if (!/^[A-Z0-9]{1,12}$/.test(symbol) || !record(value) || value.symbol !== symbol) {
    throw new Error("Unexpected stock identity");
  }
}
function period(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
}
function safeText(value: unknown, limit: number): string | null {
  return typeof value === "string" && value.trim() && value.length <= limit && !/[\x00-\x1f\x7f]/.test(value) ? value : null;
}

/** Accept only exact official HTTPS disclosure URLs with a numeric ID. */
export function isSafeKapDisclosureLink(value: unknown): value is string {
  return typeof value === "string" && value.trim() === value
    && /^https:\/\/(?:www\.)?kap\.org\.tr\/tr\/Bildirim\/[1-9][0-9]{0,19}$/.test(value);
}

export function parseTechnicalDetail(value: unknown, symbol: string): TechnicalDetail {
  validateIdentity(value, symbol);
  const score = safeScore(value.score);
  if (score === null || !record(value.technical)) throw new Error("Invalid technical response");
  const technical = project(value.technical, technicalKeys);
  for (const key of ["rsi14", "adx14", "position_52w"] as const) technical[key] = numberValue(technical[key], 0, 100);
  for (const key of ["close", "sma20"] as const) technical[key] = numberValue(technical[key], Number.MIN_VALUE);
  for (const key of ["volume_ratio", "atr14", "atr_percent"] as const) technical[key] = numberValue(technical[key], 0);
  const raw = record(value.scores) ? value.scores : {};
  const sma = safeScore(raw.sma, 30), rsi = safeScore(raw.rsi, 30), macd = safeScore(raw.macd, 40), total = safeScore(raw.total);
  const scores = sma !== null && rsi !== null && macd !== null && total === score && sma + rsi + macd === total
    ? { sma, rsi, macd, total } : null;
  const kap = record(value.kap) ? value.kap : {};
  const status = kap.importance === "UNAVAILABLE" ? "unavailable" : kap.has_news === true ? "news"
    : kap.has_news === false && kap.importance === "NONE" ? "none" : "unknown";
  const labels: Record<string, string> = { STRONG: "Güçlü", PASS: "Geçti", WATCH: "İzle", FAIL: "Geçemedi" };
  const rating = typeof value.rating === "string" && Object.hasOwn(labels, value.rating) ? labels[value.rating] : null;
  return { symbol, score, rating, technical, scores, kap: { status, title: status === "news" ? safeText(kap.title, 1000) : null,
    importance: status === "news" && ["HIGH", "MEDIUM", "LOW"].includes(String(kap.importance)) ? String(kap.importance) : null,
    url: status === "news" && isSafeKapDisclosureLink(kap.url) ? kap.url : null } };
}

export function parseFundamentalDetail(value: unknown, symbol: string): FundamentalDetail {
  validateIdentity(value, symbol);
  if (!record(value.analysis) || !record(value.valuation)) throw new Error("Invalid fundamental response");
  const analysis = project(value.analysis, analysisKeys);
  analysis.fundamental_score = numberValue(analysis.fundamental_score, 0, 100);
  return { symbol, periodEnd: period(value.period_end), previousPeriodEnd: period(value.previous_period_end),
    financial: project(value, financialKeys), valuation: project(value.valuation, valuationKeys), analysis };
}

export function comparablePeriods(current: string | null, previous: string | null): boolean {
  return Boolean(current && previous && period(current) && period(previous)
    && current.slice(5) === previous.slice(5) && Number(current.slice(0, 4)) === Number(previous.slice(0, 4)) + 1);
}

/** Signed bars share a zero baseline and scale per chart; missing values have no bar. */
export function signedBarFractions(values: readonly (number | null)[]): (number | null)[] {
  const clean = values.map((v) => numberValue(v));
  const scale = Math.max(0, ...clean.map((v) => Math.abs(v ?? 0)));
  return clean.map((v) => v === null ? null : scale === 0 ? 0 : v / scale);
}
export function formatMetric(value: number | null, suffix = "", digits = 2, locale = "tr-TR"): string {
  return value === null || !Number.isFinite(value) ? "—"
    : (Math.abs(value) >= 1e12 ? value.toExponential(digits) : value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })) + suffix;
}
export function formatMoney(value: number | null, locale = "tr-TR"): string {
  if (value === null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  if (abs >= 1e9) return formatMetric(value / 1e9, locale === "tr-TR" ? " Mr ₺" : " bn TRY", 2, locale);
  if (abs >= 1e6) return formatMetric(value / 1e6, locale === "tr-TR" ? " Mn ₺" : " m TRY", 2, locale);
  if (abs >= 1e3) return formatMetric(value / 1e3, locale === "tr-TR" ? " Bin ₺" : " k TRY", 2, locale);
  return formatMetric(value, locale === "tr-TR" ? " ₺" : " TRY", 2, locale);
}
