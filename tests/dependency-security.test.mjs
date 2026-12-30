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

test("Expo Router no longer depends on the vulnerable query-string decoder chain", () => {
  const router = require("expo-router/package.json");
  const lock = require("../package-lock.json");
  assert.equal(router.version.split(".")[0], "58");
  assert.equal(Object.hasOwn(router.dependencies, "query-string"), false);
  const packages = Object.keys(lock.packages);
  assert.equal(packages.some((path) => path.endsWith("/decode-uri-component")), false);
});
