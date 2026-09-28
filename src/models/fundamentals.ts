export interface FundamentalAnalysisDetail {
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

export interface ValuationData {
  market_cap: number | null;
  pe_ratio: number | null;
  price_to_book: number | null;
  ev_to_sales: number | null;
  ev_to_ebitda: number | null;
}

export interface FundamentalResponse {
  symbol: string;

  revenue: number | null;
  net_income: number | null;
  ttm_net_income: number | null;

  total_assets: number | null;
  total_equity: number | null;
  total_debt: number | null;
  cash: number | null;

  previous_revenue: number | null;
  previous_net_income: number | null;

  period_end: string | null;
  previous_period_end: string | null;

  valuation: ValuationData;

  analysis: FundamentalAnalysisDetail;
}