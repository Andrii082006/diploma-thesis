# Security and residual risk

## Threat model and safeguards

Assets are synthetic account state, credentials, JWTs, session records and model/tool integrity. Threats include unauthorized account access, token misuse, repeated writes, partial failures, invalid input, malicious prompts, dependency exploitation and accidental service exposure.

| Threat | Control |
|---|---|
| Credential theft | Argon2 password hashing; keep secrets out of source control; local HTTP is not suitable for real credentials |
| Token misuse | HS256 signed JWT, 15-minute access expiry, refresh rotation, 30-day configured refresh lifetime, session logout |
| IDOR | Authenticated ownership filters on reads and writes; foreign resources rejected |
| Duplicate or partial debit | Required scoped UUIDv4 idempotency key and atomic MongoDB transaction |
| Invalid requests | Pydantic validation, integer monetary amounts, bounded assistant inputs |
| Prompt injection | Structured allowlisted read-only tools, account authorization, validated/fallback output |
| Cross-origin misuse | Explicit configured CORS origins; not a replacement for authentication |
| Internal service exposure | Docker private service ports; Nginx loopback publication; no public Expo dev server |

No claim of complete attack resistance is made. Local development backend binds 0.0.0.0; use only a trusted network and host firewall. Docker MongoDB is isolated by its network, not demonstrated to enforce database-user authentication. Keep the host, container network and model artifacts trusted. The gateway has a request-body cap, no public source maps, security headers and unbuffered API proxying; this is not a full WAF, TLS or rate-limiting system.

## Security regression evidence

Initial auth checks: 30/30 reported missing/invalid-token rejection checks. Security evaluation v3: 37 PASS, 4 SKIP, 0 FAIL/ERROR. Transaction evaluation before hardening: 14 PASS, 4 FAIL, 2 SKIP; after hardening: 18 PASS, 0 FAIL, 2 SKIP. Final security evaluation: 23 automated PASS, 3 SKIP, 0 FAIL/ERROR. Three skipped assistant cases were subsequently reviewed manually and reported PASS (26 covered cases total, not 26 automated passes). Tests included actual JWT expiry via controlled clock patching, rollback after an injected post-insert error, retry/replay, CORS and ownership. These are development-stack results, not a full independent penetration test of Docker or native builds.

## Dependency audit snapshot — 10 December 2026

The supplied `security-release-audit-20261210-182219.zip` contains `npm-audit.json`, `dependency-tree.json`, and `browser-modules.txt` (893 unique source paths). The initial audit reported 23 affected package entries (2 critical, 10 high, 11 moderate); final audit reports 15 (0 critical, 5 high, 10 moderate), a 34.78% count reduction. Package entries include transitive dependents, not independent vulnerabilities. Eleven advisory IDs affect six originating packages. This is a dated audit, not a live security feed.

| Package | Installed version(s) | Severity | Web source paths |
|---|---|---|---:|
| `@expo/cli` | 57.0.22 | high | 0 |
| `@expo/config-plugins` | 57.0.9 | moderate | 0 |
| `@expo/fingerprint` | 0.20.12 | moderate | 0 |
| `css-select` | 5.2.2 | moderate | 0 |
| `css-what` | 6.2.2 | moderate | 0 |
| `decode-uri-component` | 0.2.2 | high | 1 |
| `expo` | 57.0.20 | moderate | 34 |
| `expo-router` | 57.0.19 | high | 368 |
| `glob` | 13.0.7 | moderate | 0 |
| `minimatch` | 10.2.6 | moderate | 0 |
| `query-string` | 7.1.3 | high | 1 |
| `react-native-svg` | 15.15.4 | moderate | 21 |
| `uuid` | 7.0.3 | moderate | 0 |
| `xcode` | 3.0.1 | moderate | 0 |
| `zod` | 3.25.76 | high | 0 |

Five package names occur in the supplied web source map. Presence does not prove that the vulnerable function is reachable; absence does not prove safety of other build targets, development tooling, or code transformed outside the map. The map is from the development project static web export, not a separately measured final Docker SPA export.

## Advisory register

- `css-what` — [GHSA-4x64-245j-54h4](https://github.com/advisories/GHSA-4x64-245j-54h4): css-what accepts and re-emits raw CSS structural delimiters in selectors (scope-escape / CSS injection in consumers).
- `css-what` — [GHSA-2xp8-p559-r942](https://github.com/advisories/GHSA-2xp8-p559-r942): css-what: Deeply nested selectors overflow the parser call stack.
- `css-what` — [GHSA-9j36-46c5-8qff](https://github.com/advisories/GHSA-9j36-46c5-8qff): css-what: Serializing deeply nested selector ASTs exhausts the call stack.
- `decode-uri-component` — [GHSA-vcc3-ghjq-m6fr](https://github.com/advisories/GHSA-vcc3-ghjq-m6fr): decode-uri-component: Denial of service via exponential decoding of malformed percent-encoded input.
- `decode-uri-component` — [GHSA-qr28-fpjm-wq7f](https://github.com/advisories/GHSA-qr28-fpjm-wq7f): decode-uri-component vulnerable to denial of service via quadratic replacement of percent-encoded runs.
- `glob` — [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c): Glob : `ignore` patterns lack the braceExpandMax limit applied to `pattern`.
- `glob` — [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g): Glob: Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces.
- `minimatch` — [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249): minimatch has potential denial of service via globparts amplification.
- `minimatch` — [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4): minimatch: minimatch.escape() output matches more or less than the literal input.
- `uuid` — [GHSA-w5hq-g745-h8pq](https://github.com/advisories/GHSA-w5hq-g745-h8pq): uuid: Missing buffer bounds check in v3/v5/v6 when buf is provided.
- `zod` — [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5): Zod can exhaust memory while validating oversized constrained collections.

## Residual risk disposition

- URL decoding: `expo-router` → `query-string` → `decode-uri-component` occurs in the audited web map. Malformed URL input may cause denial of service; keep this open until patched and regression-tested for public use.
- Zod: the reported CLI chain is not present in the web source list. Do not expose the dev server, and do not force a breaking Zod 3→4 upgrade without compatibility testing.
- CSS selector chain: react-native-svg is present, css-select/css-what are not; do not process untrusted SVG/CSS. Verify reachability in the actual deployment build.
- Build tooling: glob/minimatch, xcode, uuid and dependent Expo tooling remain restricted to trusted builds. Avoid untrusted configuration, input paths and patterns.

Targeted dependency updates retained a working Expo stack; broad updates caused a web regression and were rolled back. Do not run `npm audit fix --force` as an automatic release step.

## Release gate

**GO**: controlled, local educational demonstration with synthetic data. **NO-GO**: public exposure, real financial data or production banking. Before public release: resolve or formally assess reachable vulnerabilities; update and scan host/container images and Python dependencies; establish TLS, restrictive network access, rate limits, secure sessions and secret management; test abuse, isolation, recovery and load; re-evaluate native targets if distributed. MongoDB authentication and least-privilege container/runtime configuration require separate review. Docker 28.0.4/Desktop 4.40.0 are observed versions, not a claim of current security. Keep raw maps and benchmark fixtures private.

Report a defect privately to the project maintainer with redacted reproduction details. No security certification or compliance guarantee is implied.
