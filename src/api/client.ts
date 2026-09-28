import { Bist100AnalysisResponse } from "../models/analysis";
import { ScanItem } from "../models/scan";
import { FundamentalResponse } from "../models/fundamentals";

const API_BASE_URL = "http://10.0.2.2:8000";

async function request<T>(endpoint: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`);

  if (!response.ok) {
    throw new Error(
      `API request failed: ${response.status} ${response.statusText}`
    );
  }

  return response.json() as Promise<T>;
}

export function getBist100Analysis(): Promise<Bist100AnalysisResponse> {
  return request<Bist100AnalysisResponse>("/bist100/analysis");
}

export function getStockDetail(symbol: string): Promise<ScanItem> {
  return request<ScanItem>(
    `/stocks/${encodeURIComponent(symbol)}`
  );
}

export function getFundamentals(
  symbol: string
): Promise<FundamentalResponse> {
  return request<FundamentalResponse>(
    `/fundamentals/${encodeURIComponent(symbol)}`
  );
}

export function getHealth(): Promise<{
  status: string;
  service: string;
}> {
  return request("/health");
}