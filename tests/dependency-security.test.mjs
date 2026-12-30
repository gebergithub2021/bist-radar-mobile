import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

test("Expo fingerprint can still use the patched minimatch API", () => {
  const fingerprintRequire = createRequire(require.resolve("@expo/fingerprint"));
  const { Minimatch } = fingerprintRequire("minimatch");
  const matcher = new Minimatch("**/*.ts", { dot: true });
  assert.equal(matcher.match("src/api/client.ts"), true);
  assert.equal(matcher.match("src/assets/logo.png"), false);
});

test("Expo ngrok retains the CommonJS UUID API with the patched dependency", () => {
  const ngrokRequire = createRequire(require.resolve("@expo/ngrok"));
  const uuid = ngrokRequire("uuid");
  const generated = uuid.v4();
  assert.equal(uuid.version(generated), 4);
  assert.equal(uuid.validate(generated), true);
});

test("Expo Router keeps its CommonJS query-string interface", () => {
  const routerRequire = createRequire(require.resolve("expo-router/package.json"));
  const query = routerRequire("query-string");
  assert.equal(query.stringify({ symbol: "THYAO", tab: "technical" }), "symbol=THYAO&tab=technical");
  assert.equal(query.parse("symbol=THYAO").symbol, "THYAO");
});
