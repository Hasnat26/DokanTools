# Security and release readiness

Reviewed against the npm advisory database on 2026-12-18. Baseline: `main` at `1e95aaed22242c44200b50513458060f12fe5fcc`.

## Audit summary

| Audit | Before updates | After updates |
|---|---:|---:|
| Full dependency tree | 12 findings: 2 critical, 2 high, 7 moderate, 1 low | 5 moderate; 0 critical/high/low |
| Production dependencies (`npm audit --omit=dev`) | 4 findings: 1 critical, 1 high, 2 moderate | 0 findings |

The full audit remaining findings are confined to development tooling. The production audit is clear. `npm audit` groups related dependency nodes as separate package findings; the five remaining entries below share the ESLint cache/glob dependency path.

## Remediated advisories

| Package / path | Before → after | Treatment |
|---|---|---|
| `@capacitor/android` and `@capacitor/core` (production) | 8.3.8 → 8.7.1 | Aligned Capacitor 8 packages. Android 8.7.1 requires core `^8.7.0`; the critical affected Android range ends before 8.4.3. The advisory concerns WebView navigation to the internal HTTP interceptor path. The repository config/source did not show the vulnerable proxy configuration, but the native wrapper contains the package, so the patched Android binary should be used before distribution. [GHSA-rvm3-566m-v7fv](https://github.com/advisories/GHSA-rvm3-566m-v7fv). |
| `@capacitor/cli` (development) | 8.3.8 → 8.7.1 | Same Capacitor 8 line; resolves `tar@8.0.2` and patched subprocess dependencies without adding them as direct app dependencies. |
| `dompurify` (optional production transitive dependency of `jspdf`) | 3.4.17 → 3.5.1 | The high advisory affects `SAFE_FOR_TEMPLATES` output later reparsed by a template engine. The current source uses jsPDF text/local snapshot workflows and does not call its HTML rendering API. [GHSA-hrxw-jjj6-2g2j](https://github.com/advisories/GHSA-hrxw-jjj6-2g2j). |
| `cross-spawn` (development, via ESLint and Capacitor CLI) | 7.0.6 → 7.1.2 | Same major, clears Windows batch command/argument injection advisories. Reachability is limited to developer/build subprocess use when untrusted arguments reach a batch file. [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m). |
| `tar` (development, via Capacitor CLI) | 7.5.24 → 8.0.2 | Resolved through Capacitor CLI 8.7.1; clears the reported archive extraction, parsing, and resource exhaustion advisories. Risk arises when CLI tooling processes a malicious archive, not in the hosted browser application. |
| `next` and `eslint-config-next` | 15.5.28 → 15.5.31 | Patch-level update on Next 15 clears three moderate Next advisories without a major upgrade. Static export does not use the affected image optimizer, Edge route, or response-forwarding patterns identified by the advisories. |
| `semver` 7.x / 6.x; `minimatch` 11.x (development and optional tooling) | 7.8.5 → 7.8.6; 6.3.1 → 6.3.2; 11.0.9 → patched 11.0.18 | Narrow same-major lockfile overrides clear the production semver moderate, development semver moderate, and minimatch low findings. |

## Remaining findings and reachability

All remaining entries are moderate and under the development-only ESLint 8 cache/glob chain:

| Audit package entry | Dependency path and reachability | Recommended treatment |
|---|---|---|
| `eslint@8.57.1` | Direct development tool; reaches `file-entry-cache` when linting. Not shipped in the application. | Keep ESLint 8 while the compatible Next config supports it; schedule a tested ESLint 9/config migration when the toolchain path is patched. npm's suggested automatic fix is ESLint 10, a major upgrade, so it was not applied. |
| `file-entry-cache@6.0.1` | `eslint` → `file-entry-cache` → `flat-cache`. Used for lint result caching. | Same as above; avoid forcing newer cache/rimraf majors into ESLint 8. |
| `flat-cache@3.2.0` | `eslint` → `file-entry-cache` → `flat-cache` → `rimraf`. Local lint cache maintenance only. | Update through a compatible ESLint/toolchain release; no forced major override. |
| `rimraf@3.0.2` | ESLint cache path → `rimraf` → `glob@7.2.3`. | Update with its parent cache/tooling chain; do not inject a newer incompatible glob major. |
| `glob@7.2.3` | ESLint cache cleanup path. Its moderate advisory concerns absolute ignore patterns being bypassed when `root`/`cwd` contains braces. It does not affect runtime application path handling. [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g). | Avoid running lint against untrusted workspaces/configuration. Replace the legacy ESLint cache chain when a compatible patched toolchain is adopted. |

These five npm package entries correspond to development tooling and do not introduce an advisory in the production-only dependency audit. Recheck `npm audit` when updating ESLint and `eslint-config-next` together.

## Release boundaries

- Re-run native Android build and device validation before distributing the patched Capacitor wrapper.
- Hosted static web preview evidence remains separate from native Android validation; this review did not deploy or alter Cloudflare.
- Browser-local data, backup schema, existing currency meanings, and invoice issuance behavior were not modified.
- Physical printing, advanced billing, and formal invoice issuance remain deferred; invoice issuance stays OFF.
