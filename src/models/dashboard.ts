/** Dashboard summaries contain only validated, bounded API data. */
export interface RadarSummary {
  readonly minimumScore: number;
  readonly count: number;
  readonly receivedAt: number;
  readonly leaders: readonly { symbol: string; score: number }[];
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function score(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 100;
}

export function parseRadarSummary(value: unknown, receivedAt: number): RadarSummary {
  if (!record(value) || !score(value.minimum_score) || !score(value.count)
    || !Array.isArray(value.results) || value.results.length !== value.count
    || !Number.isFinite(receivedAt) || receivedAt <= 0) {
    throw new Error("Invalid radar summary");
  }
  const minimumScore = value.minimum_score;
  const seen = new Set<string>();
  const leaders = value.results.map((candidate: unknown) => {
    if (!record(candidate) || !record(candidate.technical)) throw new Error("Invalid candidate");
    const { symbol, score: candidateScore } = candidate.technical;
    if (typeof symbol !== "string" || !/^[A-Z0-9]{1,12}$/.test(symbol)
      || seen.has(symbol) || !score(candidateScore) || candidateScore < minimumScore) {
      throw new Error("Invalid candidate summary");
    }
    seen.add(symbol);
    return { symbol, score: candidateScore };
  }).sort((a, b) => b.score - a.score || a.symbol.localeCompare(b.symbol));
  return { minimumScore, count: value.count, receivedAt, leaders: leaders.slice(0, 3) };
}

export function isHealthy(value: unknown): boolean {
  return record(value) && value.status === "ok" && value.service === "BistRadarAI";
}
