import test from "node:test";
import assert from "node:assert/strict";
import { projectRadarCandidates, selectRadarCandidates } from "../src/models/radarView.ts";

function candidate(symbol, score, fundamental = null, kap = { importance: "NONE", has_news: false }) {
  return {
    technical: { symbol, score, rating: "STRONG", technical: { close: 123.45, rsi14: 67, adx14: 32, momentum5: 2.5 }, kap },
    fundamental: fundamental === null ? null : { symbol, fundamental_score: fundamental },
  };
}
const items = () => projectRadarCandidates([
  candidate("THYAO", 95, 0, { importance: "HIGH", has_news: true }),
  candidate("ASELS", 90, 76),
  candidate("TUPRS", 95, null, { importance: "UNAVAILABLE", has_news: false }),
  candidate("EREGL", 85, 90),
]);
const symbols = (rows) => rows.map((row) => row.symbol);

test("radar projects valid data without modifying API scores", () => {
  assert.deepEqual(projectRadarCandidates([candidate("THYAO", 95, 0)])[0], {
    symbol: "THYAO", score: 95, rating: "STRONG", close: 123.45, rsi: 67, adx: 32, momentum5: 2.5, fundamentalScore: 0, kap: "none",
  });
});
test("invalid optional metrics and mismatched fundamental symbols stay unknown", () => {
  const input = candidate("THYAO", 90, 50);
  input.technical.technical = { close: "42", rsi14: 101, adx14: NaN, momentum5: Infinity };
  input.technical.rating = "INVALID";
  input.technical.kap = {};
  input.fundamental.symbol = "ASELS";
  const result = projectRadarCandidates([input])[0];
  for (const key of ["close", "rsi", "adx", "momentum5", "fundamentalScore", "rating"]) assert.equal(result[key], null);
  assert.equal(result.kap, "unknown");
});
test("invalid required identities, scores and duplicate symbols fail safely", () => {
  for (const input of [null, [null], [candidate("THYAO\n", 90)], [candidate("THYAO", NaN)], [candidate("THYAO", 101)], [candidate("THYAO", 91.5)], [candidate("THYAO", 90), candidate("THYAO", 95)]])
    assert.throws(() => projectRadarCandidates(input));
});
test("symbol search trims and ignores case and combines with filters", () => {
  assert.deepEqual(symbols(selectRadarCandidates(items(), " thya ", "kap", "score")), ["THYAO"]);
  assert.deepEqual(selectRadarCandidates(items(), "asels", "kap", "score"), []);
});
test("KAP unavailable and unknown are not treated as actual news", () => {
  const rows = items();
  assert.equal(rows.find((r) => r.symbol === "TUPRS").kap, "unavailable");
  assert.deepEqual(symbols(selectRadarCandidates(rows, "", "kap", "score")), ["THYAO"]);
});
test("fundamental filter includes actual zero score but excludes absent data", () => {
  assert.deepEqual(symbols(selectRadarCandidates(items(), "", "fundamental", "fundamental")), ["EREGL", "ASELS", "THYAO"]);
});
test("sort modes are deterministic and never mutate the source", () => {
  const rows = items();
  const original = symbols(rows);
  assert.deepEqual(symbols(selectRadarCandidates(rows, "", "all", "score")), ["THYAO", "TUPRS", "ASELS", "EREGL"]);
  assert.deepEqual(symbols(selectRadarCandidates(rows, "", "all", "fundamental")), ["EREGL", "ASELS", "THYAO", "TUPRS"]);
  assert.deepEqual(symbols(selectRadarCandidates(rows, "", "all", "symbol")), ["ASELS", "EREGL", "THYAO", "TUPRS"]);
  assert.deepEqual(symbols(rows), original);
});
