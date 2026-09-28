export interface TechnicalData {
  close: number;
  sma20: number;
  rsi14: number;
  macd: number;
  signal: number;
  histogram: number;

  volume_ratio: number;
  volume_confirms_trend: boolean;

  momentum5: number;
  momentum20: number;

  above_ema20: boolean;
  ema_above_sma20: boolean;

  position_52w: number;
  high_52w_distance: number;

  atr14: number;
  atr_percent: number;
  adx14: number;
}

export interface ScoreBreakdown {
  sma: number;
  rsi: number;
  macd: number;
  total: number;
}

export interface KapData {
  has_news: boolean;
  importance: string;
  title: string;
  url: string;
}

export interface ScanItem {
  symbol: string;
  score: number;
  rating: string;
  technical: TechnicalData;
  scores: ScoreBreakdown;
  kap: KapData;
}

export interface ScanResponse {
  symbols: string[];
  results: ScanItem[];
}