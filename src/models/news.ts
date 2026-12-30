export type NewsStatus = "ok" | "partial" | "unavailable" | "disabled" | "no_sources";

export interface NewsItem {
  title: string;
  source: string;
  source_id: string;
  timestamp: string;
  date_kind: "published" | "updated";
  url: string;
  category: "world" | "turkey" | "bist";
  attribution: string;
}

export interface NewsResponse {
  status: NewsStatus;
  items: NewsItem[];
  sources: { source_id: string; status: "fresh" | "stale" | "unavailable" }[];
}
