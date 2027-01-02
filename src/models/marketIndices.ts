export const indexSymbols = ["XU100", "XU030", "XBANK"] as const;
export type IndexSymbol = typeof indexSymbols[number];
export type IndexQuote = {
  symbol: IndexSymbol; date: string | null; close: number | null; change_percent: number | null;
};
export type IndexSnapshot = { status: "ok" | "partial" | "unavailable" | "disabled"; items: IndexQuote[] };

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
export function parseMarketIndices(value: unknown): IndexSnapshot {
  if (!object(value) || !Array.isArray(value.items)) throw new Error("Invalid index snapshot");
  if (value.status === "disabled" && value.items.length === 0) return { status: "disabled", items: [] };
  if (value.items.length !== indexSymbols.length) throw new Error("Invalid index count");
  const rawItems: unknown[] = value.items;
  const items = indexSymbols.map((symbol): IndexQuote => {
    const matches = rawItems.filter((item): item is Record<string, unknown> => object(item) && item.symbol === symbol);
    if (matches.length !== 1) throw new Error("Invalid index identity");
    const { date, close, change_percent } = matches[0];
    if (date === null && close === null && change_percent === null) return { symbol, date, close, change_percent };
    if (!validDate(date) || typeof close !== "number" || !Number.isFinite(close) || close <= 0
      || typeof change_percent !== "number" || !Number.isFinite(change_percent) || change_percent < -100) throw new Error("Invalid index value");
    return { symbol, date, close, change_percent };
  });
  const available = items.filter(item => item.date !== null).length;
  const status = available === items.length ? "ok" : available ? "partial" : "unavailable";
  if (value.status !== status) throw new Error("Invalid index status");
  return { status, items };
}
