import test from "node:test";
import assert from "node:assert/strict";
import { parseTechnicalDetail, parseFundamentalDetail, isSafeKapDisclosureLink, comparablePeriods, signedBarFractions, formatMetric, formatMoney } from "../src/models/stockDetailView.ts";

const technical = () => ({
  symbol: "TEST", score: 90, rating: "STRONG",
  technical: { close: 100, sma20: 95, rsi14: 68, adx14: 30, momentum5: -2, momentum20: 4, position_52w: 75, atr_percent: 2 },
  scores: { sma: 30, rsi: 20, macd: 40, total: 90 },
  kap: { has_news: true, title: "Disclosure", importance: "HIGH" },
});
const fundamental = () => ({
  symbol: "TEST", period_end: "2026-09-30", previous_period_end: "2025-09-30",
  revenue: 1000, previous_revenue: 900, net_income: -100, previous_net_income: 80,
  valuation: { market_cap: 2000, pe_ratio: null }, analysis: { fundamental_score: 0, roe: -12 },
});

test("technical response preserves actual scores and available indicators", () => {
  const result = parseTechnicalDetail(technical(), "TEST");
  assert.equal(result.score, 90);
  assert.equal(result.technical.close, 100);
  assert.equal(result.technical.momentum5, -2);
  assert.equal(result.technical.macd, null);
  assert.deepEqual(result.scores, { sma: 30, rsi: 20, macd: 40, total: 90 });
  assert.equal(result.kap.title, "Disclosure");
});

test("detail projections reject wrong symbols and structurally invalid results", () => {
  for (const v of [null, {}, { ...technical(), symbol: "OTHER" }, { ...technical(), score: NaN }, { ...technical(), technical: null }]) assert.throws(() => parseTechnicalDetail(v, "TEST"));
  for (const v of [null, {}, { ...fundamental(), symbol: "OTHER" }, { ...fundamental(), analysis: null }, { ...fundamental(), valuation: [] }]) assert.throws(() => parseFundamentalDetail(v, "TEST"));
  assert.throws(() => parseTechnicalDetail({ ...technical(), symbol: "../TEST" }, "../TEST"));
});

test("invalid optional technical values never become numbers or invented scores", () => {
  const result = parseTechnicalDetail({ ...technical(), technical: { close: 0, sma20: "100", rsi14: 101, adx14: Infinity, position_52w: -1, atr14: -1 }, scores: { sma: 30, rsi: 20, macd: 40, total: 80 } }, "TEST");
  for (const key of ["close", "sma20", "rsi14", "adx14", "position_52w", "atr14"]) assert.equal(result.technical[key], null);
  assert.equal(result.scores, null);
});

test("KAP unavailable and unknown states do not imply a disclosure exists", () => {
  for (const [kap, status] of [[{ has_news: true, importance: "UNAVAILABLE", title: "Error" }, "unavailable"], [{ has_news: false, importance: "NONE" }, "none"], [{}, "unknown"]]) {
    const result = parseTechnicalDetail({ ...technical(), kap }, "TEST");
    assert.equal(result.kap.status, status);
    assert.equal(result.kap.title, null);
  }
});

test("fundamental projection preserves negative profit, zero score, and missing ratios", () => {
  const result = parseFundamentalDetail(fundamental(), "TEST");
  assert.equal(result.analysis.fundamental_score, 0);
  assert.equal(result.financial.net_income, -100);
  assert.equal(result.valuation.pe_ratio, null);
  assert.equal(result.financial.ttm_ebitda, null);
  assert.equal(result.periodEnd, "2026-09-30");
});

test("fundamental invalid metrics and dates are unavailable", () => {
  const result = parseFundamentalDetail({ ...fundamental(), period_end: "2026-02-30", revenue: "100", valuation: { market_cap: Infinity }, analysis: { fundamental_score: 101, roe: NaN } }, "TEST");
  assert.equal(result.periodEnd, null);
  assert.equal(result.financial.revenue, null);
  assert.equal(result.valuation.market_cap, null);
  assert.equal(result.analysis.fundamental_score, null);
  assert.equal(result.analysis.roe, null);
});

test("period comparisons require valid corresponding annual dates", () => {
  assert.equal(comparablePeriods("2026-09-30", "2025-09-30"), true);
  for (const [current, previous] of [[null, "2025-09-30"], ["2026-09-30", "2026-06-30"], ["2026-09-30", "2024-09-30"], ["2026-02-30", "2025-02-30"], ["2025-09-30", "2026-09-30"]]) assert.equal(comparablePeriods(current, previous), false);
});

test("signed chart uses shared zero baseline without fabricating missing data", () => {
  assert.deepEqual(signedBarFractions([-10, 20, null, 0]), [-0.5, 1, null, 0]);
  assert.deepEqual(signedBarFractions([0, null, NaN, Infinity]), [0, null, null, null]);
  assert.deepEqual(signedBarFractions([null, null]), [null, null]);
});

test("financial formatting distinguishes missing data from zero and negative amounts", () => {
  assert.equal(formatMoney(null), "—");
  assert.equal(formatMetric(NaN), "—");
  assert.equal(formatMoney(0), "0,00 ₺");
  assert.equal(formatMoney(-1_500_000), "-1,50 Mn ₺");
  assert.equal(formatMetric(0, "%", 1), "0,0%");
});


test("KAP link accepts only exact official HTTPS disclosure addresses", () => {
  for (const url of ["https://www.kap.org.tr/tr/Bildirim/1655510", "https://kap.org.tr/tr/Bildirim/1655510"]) {
    assert.equal(isSafeKapDisclosureLink(url), true);
    assert.equal(parseTechnicalDetail({ ...technical(), kap: { has_news: true, importance: "LOW", url } }, "TEST").kap.url, url);
  }
  for (const url of [null, "", "http://www.kap.org.tr/tr/Bildirim/12", "https://www.kap.org.tr.example.com/tr/Bildirim/12", "https://www.kap.org.tr@evil.example/tr/Bildirim/12", "https://evil.example@www.kap.org.tr/tr/Bildirim/12", "https://www.kap.org.tr:444/tr/Bildirim/12", "https://www.kap.org.tr/tr/Bildirim/12?redirect=https://evil.example", "https://www.kap.org.tr/tr/Bildirim/12#x", "https://www.kap.org.tr/tr/Bildirim/../12", "https://www.kap.org.tr/tr/Bildirim/%31", "https://www.kap.org.tr/tr/Bildirim/12\n", "javascript:alert(1)"]) {
    assert.equal(isSafeKapDisclosureLink(url), false);
    assert.equal(parseTechnicalDetail({ ...technical(), kap: { has_news: true, importance: "LOW", url } }, "TEST").kap.url, null);
  }
});

test("KAP URL is never displayed when no actual disclosure is available", () => {
  const url = "https://www.kap.org.tr/tr/Bildirim/1655510";
  for (const kap of [{ has_news: false, importance: "NONE", url }, { has_news: true, importance: "UNAVAILABLE", url }, { url }]) {
    assert.equal(parseTechnicalDetail({ ...technical(), kap }, "TEST").kap.url, null);
  }
});
