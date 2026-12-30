import test from "node:test";
import assert from "node:assert/strict";
import { ApiError, requestJson, resolveApiOrigin, userErrorMessage } from "../src/api/transport.ts";
import { isSafeNewsLink, parseNewsResponse } from "../src/models/newsValidation.ts";

test("development defaults and explicit HTTPS production origin", () => {
  assert.equal(resolveApiOrigin(undefined, true, "android"), "http://10.0.2.2:8000");
  assert.equal(resolveApiOrigin(undefined, true, "ios"), "http://localhost:8000");
  assert.equal(resolveApiOrigin("https://api.example.invalid/", false, "android"), "https://api.example.invalid");
});

test("production rejects missing, plaintext and malformed origins", () => {
  for (const value of [undefined, "http://example.invalid", "https://u:p@example.invalid", "https://example.invalid/path", "https://example.invalid?x=1", "https://example.invalid#x", "javascript:alert(1)", "https://example.invalid\\@evil.invalid"]) {
    assert.throws(() => resolveApiOrigin(value, false, "android"), (error) => error.code === "configuration");
  }
});

test("fixed relative endpoint and safe JSON request", async () => {
  const result = await requestJson("https://example.invalid", "/strategies/validate", {
    method: "POST", body: { name: "Test" },
    fetcher: async (url, options) => {
      assert.equal(url, "https://example.invalid/strategies/validate");
      assert.equal(options.method, "POST");
      assert.equal(options.body, '{"name":"Test"}');
      assert.equal(options.headers.Accept, "application/json");
      assert.equal(options.redirect, "error");
      return Response.json({ status: "ok" });
    },
  });
  assert.deepEqual(result, { status: "ok" });
});

test("external endpoints are rejected before fetch", async () => {
  for (const endpoint of ["https://evil.invalid/", "//evil.invalid", "/\\evil.invalid", "/health\n"]) {
    await assert.rejects(requestJson("https://example.invalid", endpoint, { fetcher: () => assert.fail() }), { code: "configuration" });
  }
});

test("raw HTTP errors and response body are not disclosed", async () => {
  await assert.rejects(requestJson("https://example.invalid", "/health", {
    fetcher: async () => new Response("secret-message", { status: 500 }),
  }), (error) => error instanceof ApiError && error.status === 500 && !error.message.includes("secret"));
});

test("malformed JSON and network messages become safe errors", async () => {
  await assert.rejects(requestJson("https://example.invalid", "/health", {
    fetcher: async () => new Response("not-json"),
  }), { code: "invalid_response" });
  await assert.rejects(requestJson("https://example.invalid", "/health", {
    fetcher: async () => { throw new Error("sensitive-host"); },
  }), (error) => error.code === "network" && !error.message.includes("sensitive"));
  assert.equal(userErrorMessage(new Error("secret"), "Fallback"), "Fallback");
});

test("time limit covers even a transport that ignores abort", async () => {
  let signal;
  await assert.rejects(requestJson("https://example.invalid", "/health", {
    timeoutMs: 10, fetcher: (_, options) => { signal = options.signal; return new Promise(() => {}); },
  }), { code: "timeout" });
  assert.equal(signal.aborted, true);
});

test("news disabled response can be handled explicitly", async () => {
  const body = { status: "disabled", items: [], sources: [] };
  const result = await requestJson("https://example.invalid", "/news", {
    allowedStatuses: [503], fetcher: async () => Response.json(body, { status: 503 }),
  });
  assert.deepEqual(parseNewsResponse(result), body);
});

test("news links are HTTPS and match exact publisher", () => {
  assert.equal(isSafeNewsLink("fed", "https://www.federalreserve.gov/newsevents/a.htm"), true);
  for (const url of ["http://www.federalreserve.gov/a", "https://www.federalreserve.gov.evil.invalid/a", "https://www.federalreserve.gov@evil.invalid/a", "https://u@www.federalreserve.gov/a", "https://www.federalreserve.gov:444/a", "javascript:alert(1)", "https://www.federalreserve.gov\\@evil.invalid/a"]) {
    assert.equal(isSafeNewsLink("fed", url), false);
  }
  assert.equal(isSafeNewsLink("unknown", "https://www.federalreserve.gov/a"), false);
});

test("news response validates metadata and cannot render unsafe links", () => {
  const item = { title: "Release", source: "Federal Reserve", source_id: "fed", url: "https://www.federalreserve.gov/a", timestamp: "2026-12-30T10:00:00Z", date_kind: "published", category: "world", attribution: "Federal Reserve Board" };
  const report = { status: "ok", items: [item], sources: [{ source_id: "fed", status: "fresh" }] };
  assert.deepEqual(parseNewsResponse(report), report);
  for (const patch of [{url:"https://evil.invalid"}, {timestamp:"2026-12-30"}, {title:null}, {source_id:"unapproved"}]) {
    assert.throws(() => parseNewsResponse({ ...report, items: [{ ...item, ...patch }] }));
  }
  assert.throws(() => parseNewsResponse({ ...report, sources: [{ source_id: "fed", status: "unavailable" }] }));
});
