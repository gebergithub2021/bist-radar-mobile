import test from "node:test";
import assert from "node:assert/strict";
import { isHealthy, parseRadarSummary } from "../src/models/dashboard.ts";
import { beginRadarScan, finishRadarScan, getRadarSnapshot, subscribeRadar } from "../src/state/radarSnapshot.ts";

const now = 1800000000000;
const candidate = (symbol, score) => ({ technical: { symbol, score }, fundamental: null });
const payload = (...results) => ({ minimum_score: 85, count: results.length, results });

test("dashboard summarizes only returned candidates and orders the top three", () => {
  const result = parseRadarSummary(payload(candidate("THYAO", 85), candidate("ASELS", 95), candidate("EREGL", 90), candidate("TUPRS", 90)), now);
  assert.equal(result.count, 4);
  assert.equal(result.minimumScore, 85);
  assert.equal(result.receivedAt, now);
  assert.deepEqual(result.leaders.map((item) => item.symbol), ["ASELS", "EREGL", "TUPRS"]);
});

test("a valid empty scan is distinct from a missing scan", () => {
  assert.deepEqual(parseRadarSummary(payload(), now), { count: 0, minimumScore: 85, receivedAt: now, leaders: [] });
});

test("dashboard refuses malformed or inconsistent scan summary", () => {
  for (const value of [
    null, { ...payload(), count: 1 }, { ...payload(), count: 101 },
    { ...payload(), minimum_score: NaN }, payload(candidate("THYAO", Infinity)),
    payload(candidate("THYAO", 84)), payload(candidate("THYAO", 100.5)),
    payload(candidate("THYAO", "90")), payload(candidate("THYAO\nFORGED", 90)),
    payload(candidate("THYAO", 90), candidate("THYAO", 95)),
  ]) assert.throws(() => parseRadarSummary(value, now));
  assert.throws(() => parseRadarSummary(payload(), NaN));
});

test("health only indicates connected for the expected successful payload", () => {
  assert.equal(isHealthy({ status: "ok", service: "BistRadarAI" }), true);
  for (const value of [null, {}, { status: "ok" }, { status: "error", service: "BistRadarAI" }, { status: "ok", service: "other" }]) {
    assert.equal(isHealthy(value), false);
  }
});

test("session snapshot preserves prior data on failure and ignores obsolete responses", () => {
  let updates = 0;
  const unsubscribe = subscribeRadar(() => updates++);
  const first = beginRadarScan();
  assert.equal(getRadarSnapshot().status, "loading");
  const summary = parseRadarSummary(payload(candidate("THYAO", 90)), now);
  finishRadarScan(first, summary);
  assert.equal(getRadarSnapshot().status, "ready");
  const previous = beginRadarScan();
  const current = beginRadarScan();
  finishRadarScan(previous, parseRadarSummary(payload(), now));
  assert.equal(getRadarSnapshot().status, "loading");
  finishRadarScan(current, null);
  assert.equal(getRadarSnapshot().status, "failed");
  assert.equal(getRadarSnapshot().summary, summary);
  assert.equal(updates, 5);
  unsubscribe();
  beginRadarScan();
  assert.equal(updates, 5);
});
