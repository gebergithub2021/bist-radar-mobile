import test from "node:test";
import assert from "node:assert/strict";
import { parseMarketIndices } from "../src/models/marketIndices.ts";

const valid = { symbol: "XU100", date: "2026-12-31", close: 11000, change_percent: -0.7 };
const unavailable = symbol => ({ symbol, date: null, close: null, change_percent: null });
const report = { status: "partial", items: [valid, unavailable("XU030"), unavailable("XBANK")] };

test("index snapshot preserves dated values and explicit unavailable states", () => {
  assert.deepEqual(parseMarketIndices(report), report);
  assert.deepEqual(parseMarketIndices({ status: "disabled", items: [] }), { status: "disabled", items: [] });
});

test("index snapshot rejects invalid values, dates, duplicate symbols and inconsistent status", () => {
  for (const quote of [{...valid, close: NaN}, {...valid, close: 0}, {...valid, change_percent: Infinity}, {...valid, date: "2026-02-30"}, {...valid, symbol: "XU030"}]) {
    assert.throws(() => parseMarketIndices({ ...report, items: [quote, ...report.items.slice(1)] }));
  }
  assert.throws(() => parseMarketIndices({ ...report, status: "ok" }));
});
