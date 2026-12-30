# BistRadarAI Mobile

Expo SDK 57 / React Native / TypeScript. Development branch contains the
first mobile foundation package: Expo Router, shared dark theme, five tabs,
centralized API requests, preserved radar and analysis screens, and an initial
read-only news screen. The strategy screen currently **validates** rules only;
executing scans and richer dashboard/analysis designs are later packages.

## Local development

From the mobile repository with Node.js 24:

```powershell
npm ci
npm test
npm run typecheck
npm run lint
npx expo start
```

Run the backend separately on port 8000, with the approved sources configured
for development tests only:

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
Source rights still need review before public distribution. The backend remains
opt-in; a disabled news service is shown as such.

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
- The remaining 3 high findings are one dependency chain:
  Expo Router 57 → query-string 7 → decode-uri-component 0.2.2.
  See GHSA-vcc3-ghjq-m6fr and GHSA-qr28-fpjm-wq7f. The fixed decoder is ESM,
  while the installed query-string expects a callable CommonJS export.
  The newer query-string major also has a different export interface than
  the SDK 57 Router uses. Do not force an isolated Router upgrade or an Expo
  downgrade. Resolve with a compatible upstream fix or a coordinated Expo
  SDK upgrade; verify deep links and routes on Android/iOS before release.

Run `npm audit` and `npm audit --omit=dev` again before release. The three
remaining high findings are an open release blocker, not an accepted waiver.
