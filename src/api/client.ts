import { Platform } from "react-native";

import type { Bist100AnalysisResponse } from "../models/analysis";
import type { ScanItem } from "../models/scan";
import type { FundamentalResponse } from "../models/fundamentals";
import type { StrategyPayload } from "../models/strategyBuilder";
import type { NewsResponse } from "../models/news";
import { requestJson, resolveApiOrigin } from "./transport";

async function request<T>(endpoint: string, options?: Parameters<typeof requestJson>[2]): Promise<T> {
  return requestJson<T>(
    resolveApiOrigin(process.env.EXPO_PUBLIC_API_BASE_URL, __DEV__, Platform.OS),
    endpoint,
    options,
  );
}

export function getBist100Analysis(): Promise<Bist100AnalysisResponse> {
  return request("/bist100/analysis", { timeoutMs: 180_000 });
}

export function getStockDetail(symbol: string): Promise<ScanItem> {
  return request(`/stocks/${encodeURIComponent(symbol)}`, { timeoutMs: 60_000 });
}

export function getFundamentals(symbol: string): Promise<FundamentalResponse> {
  return request(`/fundamentals/${encodeURIComponent(symbol)}`, { timeoutMs: 120_000 });
}

export function getHealth(): Promise<{ status: string; service: string }> {
  return request("/health", { timeoutMs: 10_000 });
}

export function validateStrategy(strategy: StrategyPayload): Promise<unknown> {
  return request("/strategies/validate", { method: "POST", body: strategy });
}

export function getStrategyMetrics(): Promise<unknown> {
  return request("/strategies/metrics");
}

export function runStrategyScan(strategy: StrategyPayload): Promise<unknown> {
  return request("/strategies/scans", { method: "POST", body: strategy, timeoutMs: 180_000 });
}

export function getNews(): Promise<NewsResponse> {
  return request("/news?limit=100", { allowedStatuses: [503] });
}

/** Independent of the expensive scanner. */
export function getMarketIndices(): Promise<unknown> {
  return request("/market/indices", { timeoutMs: 25_000 });
}
