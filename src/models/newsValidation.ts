import type { NewsResponse } from "./news";

const hosts: Record<string, readonly string[]> = {
  fed: ["www.federalreserve.gov", "federalreserve.gov"],
  ecb: ["www.ecb.europa.eu", "ecb.europa.eu"],
  sec: ["www.sec.gov", "sec.gov"],
  bls_cpi: ["www.bls.gov", "bls.gov"],
  bls_employment: ["www.bls.gov", "bls.gov"],
  eurostat: ["ec.europa.eu"],
};

export function isSafeNewsLink(source: string, value: string): boolean {
  if (!Object.hasOwn(hosts, source) || !/^https:\/\//.test(value) || /[\s\\\x00-\x1f\x7f]/.test(value)) return false;
  try {
    const authority = /^https:\/\/([a-zA-Z0-9.-]+)(?::443)?(?:[/?#]|$)/.exec(value);
    if (!authority || !hosts[source].includes(authority[1].toLowerCase())) return false;
    const url = new URL(value);
    return url.protocol === "https:" && hosts[source].includes(url.hostname)
      && !url.username && !url.password && (!url.port || url.port === "443");
  } catch {
    return false;
  }
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseNewsResponse(value: unknown): NewsResponse {
  if (!record(value) || !["ok", "partial", "unavailable", "disabled", "no_sources"].includes(String(value.status))
    || !Array.isArray(value.items) || value.items.length > 100 || !Array.isArray(value.sources) || value.sources.length > 20) {
    throw new Error("Invalid news response");
  }
  for (const source of value.sources) {
    if (!record(source) || typeof source.source_id !== "string" || !Object.hasOwn(hosts, source.source_id)
      || !["fresh", "stale", "unavailable"].includes(String(source.status))) throw new Error("Invalid source");
  }
  for (const item of value.items) {
    if (!record(item) || typeof item.title !== "string" || !item.title.trim() || item.title.length > 500
      || typeof item.source !== "string" || typeof item.source_id !== "string" || typeof item.url !== "string"
      || !isSafeNewsLink(item.source_id, item.url) || typeof item.attribution !== "string"
      || typeof item.timestamp !== "string" || !/(Z|[+-][0-9]{2}:[0-9]{2})$/.test(item.timestamp)
      || !Number.isFinite(Date.parse(item.timestamp))
      || !["published", "updated"].includes(String(item.date_kind))
      || !["world", "turkey", "bist"].includes(String(item.category))
      || !value.sources.some((s) => s.source_id === item.source_id && s.status !== "unavailable")) {
      throw new Error("Invalid news item");
    }
  }
  return value as unknown as NewsResponse;
}
