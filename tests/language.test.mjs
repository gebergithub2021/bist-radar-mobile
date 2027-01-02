import assert from "node:assert/strict";
import { test } from "node:test";
import { english, translate, normalizeLanguage, languageLocale } from "../src/i18n/messages.ts";
import { legal } from "../src/i18n/legal.ts";
import { formatMetric, formatMoney } from "../src/models/stockDetailView.ts";
import { readFileSync } from "node:fs";

test("language preference accepts only supported values and defaults to Turkish", () => {
  for (const value of [undefined, null, "", "fr", "EN", {}, "__proto__"]) assert.equal(normalizeLanguage(value), "tr");
  assert.equal(normalizeLanguage("en"), "en");
  assert.equal(languageLocale("en"), "en-GB");
  assert.equal(languageLocale("tr"), "tr-TR");
});
test("navigation and risk-related labels have English translations", () => {
  for (const [tr, en] of Object.entries({ "Ana Sayfa":"Home", "Ayarlar":"Settings", "Hakkında":"About", "Teknik analiz":"Technical analysis", "Temel analiz":"Fundamental analysis", "KAP bildirimini aç":"Open KAP disclosure" })) {
    assert.equal(translate("tr",tr), tr);
    assert.equal(translate("en",tr), en);
  }
  assert.equal(translate("en", "2. koşulda geçerli bir sayı gir."), "Condition 2: enter a valid number.");
  assert.equal(translate("en", "THYAO"), "THYAO");
  assert.equal(translate("en", "__proto__"), "__proto__");
  assert.ok(Object.keys(english).length > 150);
});
test("both disclosures explain investment risk, errors and the future licensed news portal", () => {
  assert.equal(legal.tr.acknowledge, "Anladım");
  assert.equal(legal.en.acknowledge, "I understand");
  assert.match(legal.tr.noticeLead, /Yatırım tavsiyesi değildir/);
  assert.match(legal.en.noticeLead, /Not investment advice/);
  assert.match(legal.tr.notice.join(" "), /yazılım.*hata/);
  assert.match(legal.en.notice.join(" "), /software.*errors/);
  assert.match(legal.tr.future, /izinleri ve lisanslar/);
  assert.match(legal.en.future, /permissions and licences/);
  assert.equal(legal.tr.notice.length, legal.en.notice.length);
});
test("session acknowledgement gates normal routes; only language is persisted", () => {
  const root = readFileSync(new URL("../src/app/_layout.tsx", import.meta.url), "utf8");
  const provider = readFileSync(new URL("../src/i18n/LanguageProvider.tsx", import.meta.url), "utf8");
  assert.match(root, /guard=\{!acknowledged\}/);
  assert.match(root, /guard=\{acknowledged\}[\s\S]*name="\(tabs\)"[\s\S]*name="about"/);
  assert.match(provider, /\[acknowledged, setAcknowledged\] = useState\(false\)/);
  assert.match(provider, /persistLanguage\(safe\)/);
});
test("financial formatting respects language without changing the numeric value", () => {
  assert.equal(formatMetric(1234.56, "", 2, "tr-TR"), "1.234,56");
  assert.equal(formatMetric(1234.56, "", 2, "en-GB"), "1,234.56");
  assert.equal(formatMoney(1234567, "en-GB"), "1.23 m TRY");
  assert.equal(formatMoney(null, "en-GB"), "—");
});

test("About ends with a bilingual Yahoo Finance source note", () => {
  assert.equal(legal.tr.yahooAttribution, "Teknik analizlerde ve piyasa endekslerinde Yahoo Finance kaynaklı veriler kullanılabilir.");
  assert.equal(legal.en.yahooAttribution, "Technical analyses and market indices may use data sourced from Yahoo Finance.");
  const about = readFileSync(new URL("../src/app/about.tsx", import.meta.url), "utf8");
  assert.match(about, /copy\.yahooAttribution\}<\/Text>\s*<\/ScrollView>/);
});
