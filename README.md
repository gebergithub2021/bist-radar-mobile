# BistRadarAI Mobile

Expo SDK 58 / React Native 0.88 / TypeScript. Development branch contains the
mobile redesign: Expo Router, shared dark theme, four default tabs,
centralized API requests, preserved radar and analysis screens, and an initial
read-only news screen. The strategy screen now validates and executes a user-defined BIST 100 scan.

## Dashboard (package 2)

The home screen shows the last successful BIST 100 radar scan from this
app session, including the returned candidate count, minimum score and up to
three highest technical scores. It does not trigger another expensive scan,
claim live index quotes, or persist results across restarts. The timestamp is
the time the client received the scan response, not an exchange quote time.
The lightweight health request and optional news request are independent and refreshable.
Previous results are explicitly marked when a reload fails. News previews use
the existing publisher allowlist and attribution, with external article links.

## Radar (package 3)

Local symbol search, reported KAP/available fundamental-score filters, and
technical-score, fundamental-score, or symbol sorting operate only on the
last returned candidates. They do not change backend scoring, thresholds,
or trigger a scan. The manual refresh button and pull-to-refresh request a
new scan; overlapping requests are prevented. A failed refresh retains the
prior candidates (including an empty result) and marks them as previous.
Card prices are closing prices, not live quotes. Invalid or absent optional
metrics render as unavailable rather than zero. The KAP NONE status does not
imply a verified absence of disclosures: the service may be disabled.
A returned fundamental score alone does not establish complete financial data.

## Stock details (package 4)

Technical and fundamental tabs share a common header, manual retry and
pull-to-refresh. A response must match the requested stock symbol; invalid
optional metrics remain unavailable. A failed refresh keeps the last successful
response for that symbol and labels it as previous. Technical charts visualize
the returned 52-week position, signed 5/20-session momentum, and validated
weighted-score components. Fundamental charts display the returned growth
rates and compare revenue/net profit only for matching annual period dates and
nonmissing values, with signed bars sharing one zero baseline per chart.
The backend does not currently expose historical OHLC price series or their
timestamps: no candlestick, line chart, or fabricated time series is included.
Period labels do not guarantee accounting or inflation-adjustment comparability.

## Strategy builder (package 5)

The strategy tab queries `GET /strategies/metrics` and offers only supported
technical metrics. Users can combine 1–30 conditions in a single AND/OR group,
compare a metric with a finite decimal number or another available metric,
validate (`POST /strategies/validate`) and scan (`POST /strategies/scans`).
The returned matching and UNKNOWN groups are separate and each condition
shows actual, expected and outcome. Responses are checked against the
submitted rules; invalid results are not rendered. Editing the strategy clears
previous results; overlapping requests are blocked. Missing scan coverage and
NO_MATCH are not inferred from unreported symbols. No nested rule groups,
fundamental metric scanning, persistent saved strategies or backtesting are
included in this package. The scan runs only when explicitly requested.

## Local development

From the mobile repository with Node.js 24.3 or newer in the 24.x line (recommended; React Native 0.88 also supports Node.js 22.13+ in the 22.x line or Node.js 26+):

```powershell
npm ci
npm test
npm run typecheck
npm run lint
npx expo start
```

Run the backend separately on port 8000. To test the existing general
news module during development, separately configure the permitted sources:

```powershell
$env:BIST_RADAR_NEWS_SOURCES = "fed,ecb,sec,bls_cpi,bls_employment"
python -m uvicorn bist_radar.api.app:app --host 127.0.0.1 --port 8000
```

The Android emulator defaults to `http://10.0.2.2:8000`; iOS simulator/web
default to localhost. For a real device, use a trusted local network and set
`EXPO_PUBLIC_API_BASE_URL` to the computer's LAN IPv4 address and port. The
backend must listen on that LAN interface, and the local firewall must permit
the connection. Do not expose an unauthenticated development server publicly.
Copy `.env.example` to `.env` if a custom address is needed. Expo public
variables are visible in the app: never put credentials or API keys there.
Production must set an HTTPS origin (no path, credentials, query or fragment).

The news list displays server-supplied metadata and attribution, distinguishes
stale/error/disabled states, and opens validated publisher HTTPS links in the
external handler. No article scraping or secondary news provider is added.
Source rights still need review before public distribution. General news is
hidden by default in the mobile app: no tab, home preview, or home news
requests. A direct news route redirects home while disabled. KAP company
disclosures are independent and unchanged.

To enable news in a development or future licensed release, set
`EXPO_PUBLIC_NEWS_ENABLED=true` before starting or rebuilding the app
and configure the backend news sources separately. Only the exact value
`true` enables the mobile feature. This is a public build-time flag,
not an authorization mechanism. Leave it unset or false for the initial
release; leave backend news sources off as well.

The settings page shows the configured application version, safe manual API
health verification with its completion time, and data scope. A healthy API
response does not guarantee fresh market data. No account or credentials
are introduced.

## Verification

The Node tests exercise transport error mapping, time limits, endpoint
validation, and news metadata/link validation. Typecheck and ESLint cover
source code. Device navigation, network behavior and release configurations
must still be verified on Android/iOS before publication.

## Dependency security review (2026-12-30)

The SDK 57 dependency tree was audited after the initial mobile foundation
package. Compatible lockfile updates plus two narrowly scoped npm overrides
reduced `npm audit` from 15 findings (2 critical, 6 high, 7 moderate) to 3 high
findings (0 critical). `npm audit --omit=dev` likewise reports 3 high findings
(previously 11). These counts reflect the registry at the time of review, not
a permanent assurance of security.

- `@expo/fingerprint` uses `minimatch@11.0.31`. Its existing named
  `Minimatch` interface is exercised by a regression test.
- `@expo/ngrok` uses `uuid@11.1.1` to keep the optional tunnel dependency;
  the CommonJS v4 API is tested, but actual tunnel connectivity still needs
  a device check. Revisit both overrides when upstream updates their ranges.
- The SDK 57 Router dependency chain (Expo Router → query-string →
  decode-uri-component; GHSA-vcc3-ghjq-m6fr and GHSA-qr28-fpjm-wq7f) was
  removed by upgrading the entire Expo stack to SDK 58, Router 58.1.2 and
  React Native 0.88.2 instead of forcing an isolated dependency update.
  A regression test checks that the vulnerable decoder is absent.

The SDK 58 lockfile reports zero findings in both `npm audit` and
`npm audit --omit=dev` at the time of this review. Run both again before
release. Verify Android/iOS deep links, navigation, and native device behavior
with a compatible SDK 58 client before publication; an audit and JS export
are not substitutes for device testing or a complete security review.

### Follow-up security review (2027-01-02)

The registry reported GHSA-2xrw-5p2q-h55j for the transitive
`js-yaml@4.3.2` dependency. A compatible, non-forced lockfile-only update
resolved it to 4.4.1; no other dependency changed. Both full and production
npm audits returned zero findings after the update. Recheck before release.

## Radar market overview

The radar keeps its header visible while the BIST 100 request runs. The
optional index panel requests /market/indices independently and can refresh
without restarting the scan. While an initial scan is pending no empty result
or invented candidate count is shown. Existing results remain visible on
subsequent scans.

For private local development only, the backend can opt in using
BIST_RADAR_DEV_INDICES=true. The panel displays dated daily observations
excluding today's Istanbul date, not live quotes. The backend defaults to
disabled; when disabled the panel is hidden. Do not enable Yahoo-sourced
index redistribution for public/commercial releases without appropriate rights.

### Interface languages and risk information

The mobile app supports Turkish (default) and English through a language selector on the startup notice and Settings. Only the language preference is stored locally. Every cold launch requires an explicit acknowledgement before normal routes can be opened. Returning from an external browser during the same app session does not require a new acknowledgement. Settings → About contains the same bilingual risk notice, purpose, data sources and planned licensed news portal. Original KAP/news titles and source attribution are not machine-translated. Financial scores and API contracts are unchanged. News remains disabled by default. The risk notice is informational and does not replace a review of the app and applicable capital-market obligations by qualified legal counsel before release.
