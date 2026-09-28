import { ScanItem } from "./scan";

export interface FundamentalAnalysis {
  symbol: string;

  roe: number | null;
  roe_ttm: number | null;
  net_margin: number | null;

  revenue_growth: number | null;
  net_income_growth: number | null;
  interest_income_growth: number | null;

  debt_to_equity: number | null;
  net_debt: number | null;

  fundamental_score: number;
}

export interface CandidateAnalysis {
  technical: ScanItem;
  fundamental: FundamentalAnalysis | null;
}

export interface Bist100AnalysisResponse {
  minimum_score: number;
  count: number;
  results: CandidateAnalysis[];
}