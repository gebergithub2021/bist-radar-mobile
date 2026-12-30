/** Bounded, UI-only projections of the API's radar results. */
export type RadarCandidate = {
  symbol: string;
  score: number;
  rating: "STRONG" | "PASS" | "WATCH" | "FAIL" | null;
  close: number | null;
  rsi: number | null;
  adx: number | null;
  momentum5: number | null;
  fundamentalScore: number | null;
  kap: "news" | "none" | "unavailable" | "unknown";
};
export type RadarFilter = "all" | "kap" | "fundamental";
export type RadarSort = "score" | "symbol" | "fundamental";

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function numeric(value: unknown, min = -Infinity, max = Infinity): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : null;
}

/** Identities and scores are required; absent optional metrics stay unavailable. */
export function projectRadarCandidates(value: unknown): RadarCandidate[] {
  if (!Array.isArray(value) || value.length > 100) throw new Error("Invalid radar candidates");
  const seen = new Set<string>();
  return value.map((item: unknown) => {
    if (!record(item) || !record(item.technical)) throw new Error("Invalid candidate");
    const technical = item.technical;
    const { symbol, score, rating } = technical;
    if (typeof symbol !== "string" || !/^[A-Z0-9]{1,12}$/.test(symbol) || seen.has(symbol)
      || typeof score !== "number" || !Number.isInteger(score) || score < 0 || score > 100) {
      throw new Error("Invalid candidate identity");
    }
    seen.add(symbol);
    const data = record(technical.technical) ? technical.technical : {};
    const fundamental = record(item.fundamental) && item.fundamental.symbol === symbol ? item.fundamental : {};
    const kap = record(technical.kap) ? technical.kap : {};
    return {
      symbol, score,
      rating: rating === "STRONG" || rating === "PASS" || rating === "WATCH" || rating === "FAIL" ? rating : null,
      close: numeric(data.close, Number.MIN_VALUE),
      rsi: numeric(data.rsi14, 0, 100),
      adx: numeric(data.adx14, 0, 100),
      momentum5: numeric(data.momentum5),
      fundamentalScore: numeric(fundamental.fundamental_score, 0, 100),
      kap: kap.importance === "UNAVAILABLE" ? "unavailable" : kap.has_news === true ? "news"
        : kap.has_news === false && kap.importance === "NONE" ? "none" : "unknown",
    };
  });
}

export function selectRadarCandidates(
  candidates: readonly RadarCandidate[], query: string, filter: RadarFilter, sort: RadarSort,
): RadarCandidate[] {
  const needle = query.trim().toUpperCase();
  return candidates.filter((item) => item.symbol.includes(needle)
    && (filter !== "kap" || item.kap === "news")
    && (filter !== "fundamental" || item.fundamentalScore !== null))
    .sort((a, b) => {
      if (sort === "symbol") return a.symbol.localeCompare(b.symbol);
      if (sort === "fundamental") {
        if (a.fundamentalScore === null && b.fundamentalScore !== null) return 1;
        if (b.fundamentalScore === null && a.fundamentalScore !== null) return -1;
        if (a.fundamentalScore !== null && b.fundamentalScore !== null && a.fundamentalScore !== b.fundamentalScore) {
          return b.fundamentalScore - a.fundamentalScore;
        }
      }
      return b.score - a.score || a.symbol.localeCompare(b.symbol);
    });
}
