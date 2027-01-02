import test from "node:test";
import assert from "node:assert/strict";
import { buildStrategy, newCondition, parseStrategyMetrics, parseStrategyReport, validateAcknowledgement } from "../src/models/strategyBuilder.ts";

const catalog = ["rsi14", "close", "sma20"];
const draft = (changes = {}) => ({ ...newCondition(1, catalog), target: "50", ...changes });
const request = () => buildStrategy("Test", "AND", [draft()], catalog);
const condition = (overrides = {}) => ({ metric: "rsi14", operator: "GT", value: 50, compare_to: null, actual: 60, expected: 50, status: "MATCH", ...overrides });
const stock = (symbol, status, conditions) => ({ symbol, status, conditions });
const report = (results = [], unknown = []) => ({ strategy: "Test", universe: "BIST100", count: results.length, results, unknown_count: unknown.length, unknown_results: unknown });

test("metric catalog intersects server capabilities with safe known technical fields", () => {
  assert.deepEqual(parseStrategyMetrics({ technical: ["rsi14", "unknown", "ema20", "rsi14", "close"], fundamental: ["roe"] }), ["rsi14", "close"]);
  assert.throws(() => parseStrategyMetrics({ technical: ["ema20"] }));
  assert.throws(() => parseStrategyMetrics({ technical: [1, "close"] }));
});
test("strategy builds multiple typed conditions with decimal comma and metric comparison", () => {
  const payload = buildStrategy("  Test  ", "OR", [draft({ target: "-12,5", operator: "LTE" }), draft({ id: 2, metric: "close", mode: "metric", compareTo: "sma20", operator: "GTE" })], catalog);
  assert.deepEqual(payload, { name: "Test", universe: "BIST100", rules: { operator: "OR", children: [{ metric: "rsi14", operator: "LTE", value: -12.5 }, { metric: "close", operator: "GTE", compare_to: "sma20" }] } });
});
test("strategy respects name and condition count constraints", () => {
  for (const name of ["", " ", "a".repeat(101), "a\nb"]) assert.throws(() => buildStrategy(name, "AND", [draft()], catalog));
  assert.throws(() => buildStrategy("Test", "AND", [], catalog));
  assert.throws(() => buildStrategy("Test", "AND", Array.from({ length: 31 }, () => draft()), catalog));
  assert.equal(buildStrategy("Test", "AND", Array.from({ length: 30 }, () => draft()), catalog).rules.children.length, 30);
});
test("strategy rejects unsupported operators, metrics, invalid numbers and ambiguous values", () => {
  for (const target of ["", "NaN", "Infinity", "0x32", "1e3", "2,3.4", "1 000"]) assert.throws(() => buildStrategy("Test", "AND", [draft({ target })], catalog));
  assert.throws(() => buildStrategy("Test", "AND", [draft({ metric: "ema20" })], catalog));
  assert.throws(() => buildStrategy("Test", "AND", [draft({ operator: "INVALID" })], catalog));
  assert.throws(() => buildStrategy("Test", "AND", [draft({ mode: "metric", compareTo: "roe" })], catalog));
  assert.equal(buildStrategy("Test", "AND", [draft({ target: "0" })], catalog).rules.children[0].value, 0);
});
test("validation acknowledgement must refer to the actual strategy", () => {
  validateAcknowledgement({ valid: true, name: "Test", universe: "BIST100" }, request());
  for (const value of [{ valid: false, name: "Test", universe: "BIST100" }, { valid: true, name: "Other", universe: "BIST100" }, {}]) assert.throws(() => validateAcknowledgement(value, request()));
});
test("strategy response preserves matching and separately unknown results", () => {
  const value = report([stock("THYAO", "MATCH", [condition()])], [stock("ASELS", "UNKNOWN", [condition({ actual: null, status: "UNKNOWN" })])]);
  const parsed = parseStrategyReport(value, request());
  assert.deepEqual(parsed.matches[0], { symbol: "THYAO", status: "MATCH", conditions: [{ actual: 60, expected: 50, status: "MATCH" }] });
  assert.equal(parsed.unknown[0].conditions[0].actual, null);
  assert.deepEqual(parseStrategyReport(report(), request()), { matches: [], unknown: [] });
});
test("inconsistent response metadata, thresholds, statuses and duplicate symbols are rejected", () => {
  const match = stock("THYAO", "MATCH", [condition()]);
  for (const value of [
    { ...report([match]), count: 2 }, { ...report([match]), strategy: "Other" }, report([match, match]),
    report([match], [stock("THYAO", "UNKNOWN", [condition({ actual: null, status: "UNKNOWN" })])]),
    report([stock("THYAO/../", "MATCH", [condition()])]), report([stock("THYAO", "MATCH", [])]),
    report([stock("THYAO", "MATCH", [condition({ actual: 20 })])]),
    report([stock("THYAO", "MATCH", [condition({ expected: 40 })])]),
    report([stock("THYAO", "MATCH", [condition({ actual: Infinity })])]),
  ]) assert.throws(() => parseStrategyReport(value, request()));
});
test("OR reports a match even if another condition is unknown; AND remains unknown", () => {
  const both = [draft(), draft({ id: 2, metric: "close", mode: "metric", compareTo: "sma20", operator: "GT" })];
  const second = condition({ metric: "close", value: null, compare_to: "sma20", actual: null, expected: 100, status: "UNKNOWN" });
  const value = report([stock("THYAO", "MATCH", [condition(), second])]);
  assert.equal(parseStrategyReport(value, buildStrategy("Test", "OR", both, catalog)).matches.length, 1);
  assert.throws(() => parseStrategyReport(value, buildStrategy("Test", "AND", both, catalog)));
  assert.equal(parseStrategyReport(report([], [stock("THYAO", "UNKNOWN", [condition(), second])]), buildStrategy("Test", "AND", both, catalog)).unknown.length, 1);
});
