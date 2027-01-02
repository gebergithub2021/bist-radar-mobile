import test from "node:test";
import assert from "node:assert/strict";
import { isNewsEnabled, newsEnabled } from "../src/config/features.ts";

test("general news is disabled unless explicitly enabled at build time", () => {
  for (const value of [undefined, "", "false", "TRUE", " true ", "1", "yes"]) {
    assert.equal(isNewsEnabled(value), false);
  }
  assert.equal(isNewsEnabled("true"), true);
  assert.equal(newsEnabled, process.env.EXPO_PUBLIC_NEWS_ENABLED === "true");
});
