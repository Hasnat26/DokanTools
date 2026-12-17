# DT-HIST-01 — Branch source inventory

**Final semantic audit completed:** 2026-12-17. The underlying source snapshot is the verified bundle at `2a1ca9770c65c0f3a3c56b0ba835add0d9272e19`; live GitHub was rechecked after the documentation checkpoint `ef25b1f3d876f656ba32d2fd01a21be39549c487`. All 18 branch names remain present; 17 tips match the bundle, and the active Batch 01 branch has advanced by one docs-only commit. Branch counts below compare each snapshot tip with the open PR #55 head `0bcf14df0081e0722b173540413e07038f1182ec`. They are ancestry facts, not merge or deletion instructions.

| Branch | Snapshot tip | Commits unique vs PR #55 head | Final source disposition |
|---|---|---:|---|
| `corrective/a6-a4-print-controlled-2026-11-17` | `19dffdff` | 27 | Preserve acceptance/security evidence; do not merge its older application tree wholesale. Exact-tip Draft Memo CI and security audit passed; AG-01/02/03/04/08 remained blocked. |
| `delivery/dokantools-v1-2026-11-19` | `357a6969` | 0 | Keep: open PR #55 base. |
| `docs/open-source-landing` | `6c4c84d1` | 6 | Preserve pending owner license decision and root governance placement review. |
| `docs/pr47-post-merge-closeout-2026-11-23` | `70c33ef9` | 0 | Ancestor; deletion candidate after dependency check. |
| `docs/readme-section-order` | `3c6535c3` | 3 | Keep: open PR #57 head. |
| `docs/v1-final-evidence-tracker-2026-11-24` | `c662b664` | 0 | Ancestor; deletion candidate after dependency check. |
| `docs/v1-recovery-drill-procedure-2026-11-24` | `007fe986` | 0 | Ancestor; procedure only; actual recovery drill was not run. Deletion candidate after dependency check. |
| `feat/option-a-pdf-download-whatsapp-share` | `39505144` | 0 | Ancestor; code/tests are in later history. Device/recipient acceptance remains unverified. Deletion candidate after dependency check. |
| `feat/slip-format-and-logo` | `d33a5cce` | 11 | Preserve exact source before cleanup; DB v3, `meta`, counters, billing and restore differ from Batch 01. Selective adaptation only. |
| `feature/browser-first-local-first-pwa-2026-11-24` | `0bcf14df` | 0 | Keep: open draft PR #55 head. Latest exact-head run was cancelled; Run #258 passed on older SHA `2f180659`. |
| `feature/draft-memo-local-mvp-2026-11-19` | `dd76b717` | 0 | Ancestor; A6 draft memo work is in history. Physical print remains unverified. Deletion candidate after dependency check. |
| `fix/ch3-category-tenant-integrity-2026-11-19` | `43c04e22` | 0 | Ancestor; retain as historical category/Unicode test reference, not local-first invoice proof. Deletion candidate after dependency check. |
| `fix/dt-batch-01-backup-integrity` | `2a1ca977` | 3 | Keep active. Live tip is `ef25b1f3`; its one post-bundle commit adds three Markdown files only. |
| `governance/ch4-replacement-manifest-2026-11-11` | `0fb7f813` | 1 | Preserve as one unique historical manifest revision; its freeze did not lock changing refs. |
| `integration/ifmvp-controlled-candidate-2026-11-11` | `6cc0ce85` | 0 | Ancestor; stale-request/session guards are already in history. Deletion candidate after dependency check. |
| `main` | `c37fa048` | 2 | Keep default branch; GitHub reports it protected. It remains a separate baseline from PR #55. |
| `qa/ch4-local-supabase-integration-2026-11-12` | `bb41352e` | 54 | Preserve QA harness. Exact-tip Run [43164072922](https://github.com/Hasnat26/DokanTools/actions/runs/43164072922) passed its disposable local integration workflow. |
| `release/v1-readiness-package-2026-11-24` | `f5bdc1ee` | 0 | Ancestor; readiness package records open external gates, not release GO. Deletion candidate after dependency check. |

### Final branch cleanup recommendation

Keep the five active/default/PR-referenced branches above. Eight ancestor branches are candidates for removal after branch-specific dependency checks. The five unique-history branches (`corrective`, `docs/open-source-landing`, `feat/slip-format-and-logo`, `governance`, `qa`) should be captured by owner-approved remote archive tags or another durable archive before removing their branch names. No deletion or merge was performed. Check rulesets and deployment/automation references before acting; GitHub's branch listing showed `main` protected and the other branch `protected` flags false, which does not independently prove the absence of repository rulesets.

---

## corrective/a6-a4-print-controlled-2026-11-17

Tip: `19dffdff5e5a37c092545f11069c11a10bd7d64f`; merge base: `437e76c1c0261d43c5b419a80aa3bed890331aff`; unique commits: 27

```

2026-11-19 docs(acceptance): add Phase 4B reconciliation and blockers to register

.github/workflows/acceptance-postgres.yml          |  44 ++++
 .github/workflows/acceptance-security-audit.yml    |  48 ++++
 .github/workflows/audit-targeted-postcss-patch.yml |  77 ++++++
 docs/acceptance/ACCEPTANCE_REGISTER_2026-11-19.md  | 191 ++++++++++++++
 docs/acceptance/AG06_SECRET_SCAN_SCOPE.md          |  37 +++
 docs/acceptance/AG07_DEPENDENCY_TRIAGE.md          |  61 +++++
 docs/acceptance/INDEPENDENT_QA_PACKAGE.md          | 175 +++++++++++++
 docs/acceptance/OFFLINE_BEHAVIOR_TEST_PROTOCOL.md  |  38 +++
 .../PHASE4B_AUTH_POSTGREST_ISOLATION_2026-11-19.md | 285 +++++++++++++++++++++
 docs/acceptance/PHYSICAL_A6_PRINTER_PROTOCOL.md    |  71 +++++
 package-lock.json                                  | 236 ++++++-----------
 package.json                                       |  13 +-
 12 files changed, 1119 insertions(+), 157 deletions(-)

```

### Branch-only commits

```

19dffdff5e5a37c092545f11069c11a10bd7d64f docs(acceptance): add Phase 4B reconciliation and blockers to register
d57acabb574ef16d4864c979b50644aa7741d30e docs(acceptance): add Phase 4B source and Auth blocker report
7861c5488bbc37ed38752435d11fa7d669b5ed55 docs(qa): add independent reviewer qualifications and secure onboarding
d5082bf1b30944b8dd235ce4002106a7d3e49230 docs(acceptance): record Phase 4 Supabase provisioning and RLS results
8930060caf69a4bdeefc07faa760ea0bf13e7ae4 docs: finalize Phase 3 register SHA alignment
42d41d2d31df3fcc81e6928a9b00097e6c2223b2 docs: correct Phase 3 register revision alignment
a7bd65e60b5d1eee840d6eb0fb1607399f0b55c9 docs: update Phase 3 runtime acceptance register
b95e8f212b1480da5aeb16120fc6a7a08c2772f2 docs: close AG-07 after post-commit CI and clean audit
cb18e5fbffd241ee8c76b31ce3f0a1bce8b6a240 docs: record latest 123-commit secret scan result
2648304412644ea52f52ece77559e7128d1d5a8b docs: close AG-06 and AG-07 with post-remediation evidence
41f3c6ff78896038f54fee32cb80aee51f86d04a docs: update Phase 2 acceptance execution register
03b73e31965ad1669a6457076fa7d5e8779c32c0 docs: refresh AG-06 scan evidence and scope
b3f1ffc7557271653b2663cbb493d2c2ec8a1522 docs: record validated targeted dependency remediation
01e82e767eca29ccd986e5443fc6c455ae0c4296 fix: patch audited development dependencies
e4c0ad666b44bc35bcda2a97c1bdef3017522962 test: commit only fully validated dependency remediation
9b3612c2c8dfebe073f9c6555b2d1e524f525d8c docs: document package-level dependency vulnerability triage
62265566ad28b55885c19b376bd72e6212ad7ae9 test: target patched TypeScript ESLint toolchain and PostCSS parser
256363c5d4194aaebfb3295b24737c9320381fa9 test: install PDF tools in targeted dependency validation
0808f43ab9e15a8acb44ccfc8903ea50880b0a0b docs: preserve AG-06 secret scan scope and evidence
3af95be3908e2bdc9ab855c7661f841e99c893ef test: validate targeted PostCSS selector parser security patch
47693d8a0f908b83d72ebf2072a970df54a46ef5 docs: add Draft Memo offline test protocol
94146492d5b199f0b25184cc859e2a99b297572b docs: add physical A6 printer validation protocol
a5020ecd779487dac680d6b1e9995d434bdbf9a2 docs: prepare independent Draft Memo QA package
c5516e7c6d02dc86f10ad99765df58534d7b7b76 docs: complete reviewer log and refresh acceptance evidence
c08df7982d0bb0fa7e64f56c1d2c483dd38bf5d5 docs: record DokanTools acceptance gate execution evidence
2da98c738173492d6011555373e6aadeb1fd2163 test: add full-history secret and dependency audit workflow
5afd8c81ab549e77ede9615cb471ac3d51818272 test: add disposable PostgreSQL concurrency and rollback acceptance workflow

```

### Source tree delta against current checkpoint

```

M	.env.local.example
D	.github/actions/verify-commit-identity/action.yml
A	.github/workflows/acceptance-postgres.yml
A	.github/workflows/acceptance-security-audit.yml
A	.github/workflows/audit-targeted-postcss-patch.yml
M	.github/workflows/draft-memo-ci.yml
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
M	docs/CURRENT_STAGE_BN.md
M	docs/DRAFT_MEMO_INTEGRATION_BOUNDARY.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/PR47-POST-MERGE-CLOSEOUT.md
D	docs/PR47-SCOPE-AND-DECISIONS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
A	docs/acceptance/ACCEPTANCE_REGISTER_2026-11-19.md
A	docs/acceptance/AG06_SECRET_SCAN_SCOPE.md
A	docs/acceptance/AG07_DEPENDENCY_TRIAGE.md
A	docs/acceptance/INDEPENDENT_QA_PACKAGE.md
A	docs/acceptance/OFFLINE_BEHAVIOR_TEST_PROTOCOL.md
A	docs/acceptance/PHASE4B_AUTH_POSTGREST_ISOLATION_2026-11-19.md
A	docs/acceptance/PHYSICAL_A6_PRINTER_PROTOCOL.md
M	next.config.mjs
M	package-lock.json
M	package.json
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
D	qa/browser/README.md
D	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	qa/supabase-runner/supabase/config.toml
D	qa/supabase-runner/supabase/migrations/20261119000000_v1_qa_baseline.sql
D	qa/supabase-runner/supabase/migrations/20261119000100_item_categories.sql
D	qa/supabase-runner/supabase/migrations/20261119000200_invoice_first_foundation.sql
D	qa/supabase-runner/supabase/migrations/20261122000100_category_integrity_and_shop_map_validation.sql
D	qa/supabase/config.toml
D	qa/supabase/migrations
D	scripts/normalize-generated-a6-pdf.py
M	scripts/verify-a6-pdf.mjs
D	scripts/verify-cloudflare-preview.mjs
D	scripts/verify-forward-migrations.mjs
D	scripts/verify-generated-a6-pdf.mjs
D	scripts/verify-invoice-issue-disabled.mjs
D	scripts/verify-qa-migration-parity.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
D	src/app/dashboard/catalog/page.tsx
D	src/app/dashboard/draft-memo/layout.tsx
M	src/app/dashboard/draft-memo/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/dashboard/stock/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R087	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/catalog-stock-guard.mjs
M	src/lib/draft-memo-domain.d.mts
M	src/lib/draft-memo-domain.mjs
D	src/lib/draft-memo-pdf.d.mts
D	src/lib/draft-memo-pdf.mjs
M	src/lib/draft-memo-store.d.mts
M	src/lib/draft-memo-store.mjs
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/invoice-request-validation.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
D	src/lib/pdf-sharing.d.mts
D	src/lib/pdf-sharing.mjs
M	src/lib/reliability-core.mjs
D	src/lib/shop-branding.d.mts
D	src/lib/shop-branding.mjs
R100	supabase/rollbacks/202611110001_invoice_first_foundation.down.sql	supabase/migrations/202611110001_invoice_first_foundation.down.sql
D	supabase/migrations/202611180001_item_categories.sql
D	supabase/migrations/202611220001_category_integrity_and_shop_map_validation.sql
D	supabase/rollbacks/202611180001_item_categories.down.sql
M	supabase/schema.sql
D	supabase/tests/20261119_item_categories_tenant_integrity.sql
D	supabase/tests/20261122_catalog_stock_identity_guard.sql
D	supabase/tests/20261122_item_categories_authenticated_rls.sql
D	supabase/tests/fixtures/category_integrity_schema.sql
D	supabase/tests/fixtures/v1_browser_qa_schema.sql
D	supabase/tests/verify_v1_migration_parity.sql
D	tests/catalog-stock-guard.test.mjs
M	tests/draft-memo-a6-geometry.test.mjs
M	tests/draft-memo-domain.test.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
D	tests/pdf-sharing-and-generation.test.mjs
D	tests/po10-invoice-scope.test.mjs
M	tests/reliability-core.test.mjs
D	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## delivery/dokantools-v1-2026-11-19

Tip: `357a69690d43f640b2850f900bb871c79e8eda0a`; merge base: `357a69690d43f640b2850f900bb871c79e8eda0a`; unique commits: 0

```

2026-11-24 Merge PR #54 — provider-neutral recovery procedure



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

M	.env.local.example
M	.github/workflows/draft-memo-ci.yml
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
M	docs/V1-RELEASE-READINESS-TRACKER.md
M	next.config.mjs
M	package.json
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
M	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	scripts/verify-cloudflare-preview.mjs
M	scripts/verify-invoice-issue-disabled.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R096	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
M	src/lib/shop-branding.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
M	tests/po10-invoice-scope.test.mjs
M	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## docs/open-source-landing

Tip: `6c4c84d126bbd951faf189bfc76254d5340d9c8b`; merge base: `9edc10e0a5e8f2e8c9e9a043870b13cd7ecb7bc1`; unique commits: 6

```

2026-12-15 Show TypeScript as the main language on GitHub

.gitattributes                                     |  6 +++
 CHANGELOG.md                                       | 17 +++++++
 LICENSE                                            | 21 +++++++++
 README.md                                          | 53 ++++++++++++++++------
 assets/social/cover.svg                            | 27 +++++++++++
 .../internal/PROJECT_SOURCE_OF_TRUTH.md            | 14 +++---
 .../internal/WORKER_SINGLE_SOURCE_OF_TRUTH.md      |  6 ++-
 .../internal/docs_P0_REMEDIATION_SUMMARY.md        |  0
 package.json                                       |  1 +
 .../migrations/202611180001_item_categories.sql    | 26 +++++++++++
 10 files changed, 150 insertions(+), 21 deletions(-)

```

### Branch-only commits

```

6c4c84d126bbd951faf189bfc76254d5340d9c8b Show TypeScript as the main language on GitHub
dcc03cc2eb63388a41f6e94bcdfac32310d9d495 Move internal governance docs to docs/internal/ and fix the private label
50e6b088ca44e5ea2d91ad6a442a94b868d006cb Turn the README into a landing page; move revision notes to CHANGELOG.md
9a117f169bd7ca88d2dad6a584ae96a51a2fa514 Add MIT license
c37fa0489619853e1e8abc722364256f4ed6788e Polish repository landing page
b07d47bef332d641ec10ce7a96a9ab30a1ea5eab feat: add shop-owned catalogue categories

```

### Source tree delta against current checkpoint

```

D	.env.example
M	.env.local.example
A	.gitattributes
D	.github/actions/verify-commit-identity/action.yml
D	.github/workflows/draft-memo-ci.yml
D	.github/workflows/invoice-postgres.yml
M	.gitignore
A	CHANGELOG.md
D	CONTRIBUTING.md
M	LICENSE
M	README.md
A	assets/social/cover.svg
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
M	docs/CURRENT_STAGE_BN.md
D	docs/DRAFT_MEMO_INTEGRATION_BOUNDARY.md
D	docs/DRAFT_MEMO_MVP_DEMO.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/PR47-POST-MERGE-CLOSEOUT.md
D	docs/PR47-SCOPE-AND-DECISIONS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
D	docs/evidence/DRAFT_MEMO_A6_DEMO_2026-11-19.txt
D	docs/evidence/DRAFT_MEMO_A6_GEOMETRY_2026-11-19.txt
D	docs/evidence/draft-memo-a6-demo.pdf
D	docs/implementation/IFMVP_CH3_BACKEND_CONTRACT.md
D	docs/implementation/IFMVP_DRAFT_PRIVACY_LIFECYCLE.md
R096	PROJECT_SOURCE_OF_TRUTH.md	docs/internal/PROJECT_SOURCE_OF_TRUTH.md
R094	WORKER_SINGLE_SOURCE_OF_TRUTH.md	docs/internal/WORKER_SINGLE_SOURCE_OF_TRUTH.md
R100	docs_P0_REMEDIATION_SUMMARY.md	docs/internal/docs_P0_REMEDIATION_SUMMARY.md
D	docs/qa/IFMVP_INVOICE_ACCEPTANCE_TEST_PLAN.md
M	next.config.mjs
M	package.json
D	public/draft-memo-demo.html
D	public/fonts/NotoSansBengali.woff2
D	public/fonts/OFL.txt
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
D	qa/browser/README.md
D	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	qa/supabase-runner/supabase/config.toml
D	qa/supabase-runner/supabase/migrations/20261119000000_v1_qa_baseline.sql
D	qa/supabase-runner/supabase/migrations/20261119000100_item_categories.sql
D	qa/supabase-runner/supabase/migrations/20261119000200_invoice_first_foundation.sql
D	qa/supabase-runner/supabase/migrations/20261122000100_category_integrity_and_shop_map_validation.sql
D	qa/supabase/config.toml
D	qa/supabase/migrations
D	scripts/finalize-a6-pdf.mjs
D	scripts/normalize-generated-a6-pdf.py
D	scripts/serve-draft-memo-demo.mjs
D	scripts/test-invoice-postgres.sh
D	scripts/verify-a6-pdf.mjs
D	scripts/verify-cloudflare-preview.mjs
D	scripts/verify-forward-migrations.mjs
D	scripts/verify-generated-a6-pdf.mjs
D	scripts/verify-invoice-issue-disabled.mjs
D	scripts/verify-invoice-sql.mjs
D	scripts/verify-qa-migration-parity.mjs
M	src/app/dashboard/baki/page.tsx
D	src/app/dashboard/catalog/page.tsx
D	src/app/dashboard/draft-memo/layout.tsx
D	src/app/dashboard/draft-memo/page.tsx
D	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/dashboard/stock/page.tsx
M	src/app/globals.css
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R087	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/components/invoice/InvoiceDocument.tsx
D	src/lib/catalog-stock-guard.mjs
D	src/lib/draft-memo-domain.d.mts
D	src/lib/draft-memo-domain.mjs
D	src/lib/draft-memo-pdf.d.mts
D	src/lib/draft-memo-pdf.mjs
D	src/lib/draft-memo-store.d.mts
D	src/lib/draft-memo-store.mjs
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-contract.ts
D	src/lib/invoice-domain.d.mts
D	src/lib/invoice-domain.mjs
D	src/lib/invoice-draft-session.d.mts
D	src/lib/invoice-draft-session.mjs
D	src/lib/invoice-draft-store.d.mts
D	src/lib/invoice-draft-store.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/invoice-request-validation.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
D	src/lib/pdf-sharing.d.mts
D	src/lib/pdf-sharing.mjs
M	src/lib/reliability-core.mjs
D	src/lib/shop-branding.d.mts
D	src/lib/shop-branding.mjs
M	src/lib/supabase.ts
D	supabase/migrations/202611110001_invoice_first_foundation.sql
D	supabase/migrations/202611220001_category_integrity_and_shop_map_validation.sql
D	supabase/rollbacks/202611110001_invoice_first_foundation.down.sql
D	supabase/rollbacks/202611180001_item_categories.down.sql
M	supabase/schema.sql
D	supabase/tests/20261119_item_categories_tenant_integrity.sql
D	supabase/tests/20261122_catalog_stock_identity_guard.sql
D	supabase/tests/20261122_item_categories_authenticated_rls.sql
D	supabase/tests/fixtures/category_integrity_schema.sql
D	supabase/tests/fixtures/v1_browser_qa_schema.sql
D	supabase/tests/verify_v1_migration_parity.sql
D	tests/catalog-stock-guard.test.mjs
D	tests/draft-memo-a6-geometry.test.mjs
D	tests/draft-memo-domain.test.mjs
D	tests/fixtures/invoice-fixtures.mjs
D	tests/google-drive-backup.test.mjs
D	tests/invoice-acceptance-contract.test.mjs
D	tests/invoice-contract.test.mjs
D	tests/invoice-domain.test.mjs
D	tests/invoice-draft-session.test.mjs
D	tests/invoice-draft-store.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
D	tests/pdf-sharing-and-generation.test.mjs
D	tests/po10-invoice-scope.test.mjs
D	tests/postgres/00_auth_bootstrap.sql
D	tests/postgres/00_fixture_and_seed.sql
D	tests/postgres/05_baseline_assertions.sql
D	tests/postgres/10_security_rls_assertions.sql
D	tests/postgres/20_concurrency.py
D	tests/postgres/30_fault_injection.sql
D	tests/postgres/40_rollback_assertions.sql
M	tests/reliability-core.test.mjs
D	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## docs/pr47-post-merge-closeout-2026-11-23

Tip: `70c33ef98360db90486225b6b729621185f0d4f2`; merge base: `70c33ef98360db90486225b6b729621185f0d4f2`; unique commits: 0

```

2026-11-23 docs: record PR47 merge and verified closeout reference



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

M	.env.local.example
M	.github/workflows/draft-memo-ci.yml
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
M	next.config.mjs
M	package.json
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
M	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	scripts/verify-cloudflare-preview.mjs
M	scripts/verify-invoice-issue-disabled.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R096	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
M	src/lib/shop-branding.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
M	tests/po10-invoice-scope.test.mjs
M	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## docs/readme-section-order

Tip: `3c6535c30e2aa315595026f3601486efe79488b2`; merge base: `9edc10e0a5e8f2e8c9e9a043870b13cd7ecb7bc1`; unique commits: 3

```

2026-12-15 docs: put setup before the change list in the README

README.md                                          | 44 +++++++++++++++-------
 assets/social/cover.svg                            | 27 +++++++++++++
 .../migrations/202611180001_item_categories.sql    | 26 +++++++++++++
 3 files changed, 84 insertions(+), 13 deletions(-)

```

### Branch-only commits

```

3c6535c30e2aa315595026f3601486efe79488b2 docs: put setup before the change list in the README
c37fa0489619853e1e8abc722364256f4ed6788e Polish repository landing page
b07d47bef332d641ec10ce7a96a9ab30a1ea5eab feat: add shop-owned catalogue categories

```

### Source tree delta against current checkpoint

```

D	.env.example
M	.env.local.example
D	.github/actions/verify-commit-identity/action.yml
D	.github/workflows/draft-memo-ci.yml
D	.github/workflows/invoice-postgres.yml
M	.gitignore
D	CONTRIBUTING.md
D	LICENSE
M	README.md
A	assets/social/cover.svg
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
M	docs/CURRENT_STAGE_BN.md
D	docs/DRAFT_MEMO_INTEGRATION_BOUNDARY.md
D	docs/DRAFT_MEMO_MVP_DEMO.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/PR47-POST-MERGE-CLOSEOUT.md
D	docs/PR47-SCOPE-AND-DECISIONS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
D	docs/evidence/DRAFT_MEMO_A6_DEMO_2026-11-19.txt
D	docs/evidence/DRAFT_MEMO_A6_GEOMETRY_2026-11-19.txt
D	docs/evidence/draft-memo-a6-demo.pdf
D	docs/implementation/IFMVP_CH3_BACKEND_CONTRACT.md
D	docs/implementation/IFMVP_DRAFT_PRIVACY_LIFECYCLE.md
D	docs/qa/IFMVP_INVOICE_ACCEPTANCE_TEST_PLAN.md
M	next.config.mjs
M	package.json
D	public/draft-memo-demo.html
D	public/fonts/NotoSansBengali.woff2
D	public/fonts/OFL.txt
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
D	qa/browser/README.md
D	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	qa/supabase-runner/supabase/config.toml
D	qa/supabase-runner/supabase/migrations/20261119000000_v1_qa_baseline.sql
D	qa/supabase-runner/supabase/migrations/20261119000100_item_categories.sql
D	qa/supabase-runner/supabase/migrations/20261119000200_invoice_first_foundation.sql
D	qa/supabase-runner/supabase/migrations/20261122000100_category_integrity_and_shop_map_validation.sql
D	qa/supabase/config.toml
D	qa/supabase/migrations
D	scripts/finalize-a6-pdf.mjs
D	scripts/normalize-generated-a6-pdf.py
D	scripts/serve-draft-memo-demo.mjs
D	scripts/test-invoice-postgres.sh
D	scripts/verify-a6-pdf.mjs
D	scripts/verify-cloudflare-preview.mjs
D	scripts/verify-forward-migrations.mjs
D	scripts/verify-generated-a6-pdf.mjs
D	scripts/verify-invoice-issue-disabled.mjs
D	scripts/verify-invoice-sql.mjs
D	scripts/verify-qa-migration-parity.mjs
M	src/app/dashboard/baki/page.tsx
D	src/app/dashboard/catalog/page.tsx
D	src/app/dashboard/draft-memo/layout.tsx
D	src/app/dashboard/draft-memo/page.tsx
D	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/dashboard/stock/page.tsx
M	src/app/globals.css
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R087	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/components/invoice/InvoiceDocument.tsx
D	src/lib/catalog-stock-guard.mjs
D	src/lib/draft-memo-domain.d.mts
D	src/lib/draft-memo-domain.mjs
D	src/lib/draft-memo-pdf.d.mts
D	src/lib/draft-memo-pdf.mjs
D	src/lib/draft-memo-store.d.mts
D	src/lib/draft-memo-store.mjs
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-contract.ts
D	src/lib/invoice-domain.d.mts
D	src/lib/invoice-domain.mjs
D	src/lib/invoice-draft-session.d.mts
D	src/lib/invoice-draft-session.mjs
D	src/lib/invoice-draft-store.d.mts
D	src/lib/invoice-draft-store.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/invoice-request-validation.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
D	src/lib/pdf-sharing.d.mts
D	src/lib/pdf-sharing.mjs
M	src/lib/reliability-core.mjs
D	src/lib/shop-branding.d.mts
D	src/lib/shop-branding.mjs
M	src/lib/supabase.ts
D	supabase/migrations/202611110001_invoice_first_foundation.sql
D	supabase/migrations/202611220001_category_integrity_and_shop_map_validation.sql
D	supabase/rollbacks/202611110001_invoice_first_foundation.down.sql
D	supabase/rollbacks/202611180001_item_categories.down.sql
M	supabase/schema.sql
D	supabase/tests/20261119_item_categories_tenant_integrity.sql
D	supabase/tests/20261122_catalog_stock_identity_guard.sql
D	supabase/tests/20261122_item_categories_authenticated_rls.sql
D	supabase/tests/fixtures/category_integrity_schema.sql
D	supabase/tests/fixtures/v1_browser_qa_schema.sql
D	supabase/tests/verify_v1_migration_parity.sql
D	tests/catalog-stock-guard.test.mjs
D	tests/draft-memo-a6-geometry.test.mjs
D	tests/draft-memo-domain.test.mjs
D	tests/fixtures/invoice-fixtures.mjs
D	tests/google-drive-backup.test.mjs
D	tests/invoice-acceptance-contract.test.mjs
D	tests/invoice-contract.test.mjs
D	tests/invoice-domain.test.mjs
D	tests/invoice-draft-session.test.mjs
D	tests/invoice-draft-store.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
D	tests/pdf-sharing-and-generation.test.mjs
D	tests/po10-invoice-scope.test.mjs
D	tests/postgres/00_auth_bootstrap.sql
D	tests/postgres/00_fixture_and_seed.sql
D	tests/postgres/05_baseline_assertions.sql
D	tests/postgres/10_security_rls_assertions.sql
D	tests/postgres/20_concurrency.py
D	tests/postgres/30_fault_injection.sql
D	tests/postgres/40_rollback_assertions.sql
M	tests/reliability-core.test.mjs
D	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## docs/v1-final-evidence-tracker-2026-11-24

Tip: `c662b664fe74d6beadfb13c3eae462515a51d989`; merge base: `c662b664fe74d6beadfb13c3eae462515a51d989`; unique commits: 0

```

2026-11-24 docs: clarify V1 candidate SHA reference



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

M	.env.local.example
M	.github/workflows/draft-memo-ci.yml
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
M	docs/V1-RELEASE-READINESS-RUNBOOK.md
M	docs/V1-RELEASE-READINESS-TRACKER.md
M	next.config.mjs
M	package.json
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
M	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	scripts/verify-cloudflare-preview.mjs
M	scripts/verify-invoice-issue-disabled.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R096	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
M	src/lib/shop-branding.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
M	tests/po10-invoice-scope.test.mjs
M	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## docs/v1-recovery-drill-procedure-2026-11-24

Tip: `007fe986c31328f1e8e271c7837ed846fb5e2538`; merge base: `007fe986c31328f1e8e271c7837ed846fb5e2538`; unique commits: 0

```

2026-11-24 docs: record recovery drill procedure and execution blocker



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

M	.env.local.example
M	.github/workflows/draft-memo-ci.yml
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
M	docs/V1-RELEASE-READINESS-TRACKER.md
M	next.config.mjs
M	package.json
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
M	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	scripts/verify-cloudflare-preview.mjs
M	scripts/verify-invoice-issue-disabled.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R096	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
M	src/lib/shop-branding.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
M	tests/po10-invoice-scope.test.mjs
M	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## feat/option-a-pdf-download-whatsapp-share

Tip: `39505144228e7933bed8e433e45a20ee8f4983ff`; merge base: `39505144228e7933bed8e433e45a20ee8f4983ff`; unique commits: 0

```

2026-11-23 test(pdf): fix print selector and verify downloaded PDF bytes



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

M	.env.local.example
M	.github/workflows/draft-memo-ci.yml
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
M	docs/CURRENT_STAGE_BN.md
M	docs/DRAFT_MEMO_INTEGRATION_BOUNDARY.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/PR47-POST-MERGE-CLOSEOUT.md
M	docs/PR47-SCOPE-AND-DECISIONS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
M	next.config.mjs
M	package.json
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
M	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
M	qa/supabase-runner/supabase/migrations/20261122000100_category_integrity_and_shop_map_validation.sql
D	scripts/verify-cloudflare-preview.mjs
M	scripts/verify-invoice-issue-disabled.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
M	src/app/dashboard/draft-memo/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/dashboard/stock/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R096	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
M	src/lib/reliability-core.mjs
M	src/lib/shop-branding.mjs
M	supabase/migrations/202611220001_category_integrity_and_shop_map_validation.sql
M	supabase/tests/20261122_catalog_stock_identity_guard.sql
M	tests/catalog-stock-guard.test.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
M	tests/po10-invoice-scope.test.mjs
M	tests/reliability-core.test.mjs
M	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## feat/slip-format-and-logo

Tip: `d33a5cce207e72addff4fd1e79a20f84022baf95`; merge base: `0bcf14df0081e0722b173540413e07038f1182ec`; unique commits: 11

```

2026-12-11 feat(ui): Bangla logo upload + paper-size selector, local path uses slip generator; tests and INVOICE-LAYOUT docs

.github/workflows/android-debug-apk.yml            |   40 +
 .gitignore                                         |   15 +
 android/.gitignore                                 |  101 ++
 android/app/.gitignore                             |    2 +
 android/app/build.gradle                           |   54 +
 android/app/capacitor.build.gradle                 |   20 +
 android/app/proguard-rules.pro                     |   21 +
 .../myapp/ExampleInstrumentedTest.java             |   26 +
 android/app/src/main/AndroidManifest.xml           |   41 +
 .../main/java/org/dokantools/app/MainActivity.java |    5 +
 .../app/src/main/res/drawable-land-hdpi/splash.png |  Bin 0 -> 7705 bytes
 .../app/src/main/res/drawable-land-mdpi/splash.png |  Bin 0 -> 4040 bytes
 .../src/main/res/drawable-land-xhdpi/splash.png    |  Bin 0 -> 9251 bytes
 .../src/main/res/drawable-land-xxhdpi/splash.png   |  Bin 0 -> 13984 bytes
 .../src/main/res/drawable-land-xxxhdpi/splash.png  |  Bin 0 -> 17683 bytes
 .../app/src/main/res/drawable-port-hdpi/splash.png |  Bin 0 -> 7934 bytes
 .../app/src/main/res/drawable-port-mdpi/splash.png |  Bin 0 -> 4096 bytes
 .../src/main/res/drawable-port-xhdpi/splash.png    |  Bin 0 -> 9875 bytes
 .../src/main/res/drawable-port-xxhdpi/splash.png   |  Bin 0 -> 13346 bytes
 .../src/main/res/drawable-port-xxxhdpi/splash.png  |  Bin 0 -> 17489 bytes
 .../res/drawable-v24/ic_launcher_foreground.xml    |   34 +
 .../main/res/drawable/ic_launcher_background.xml   |  170 ++++
 android/app/src/main/res/drawable/splash.png       |  Bin 0 -> 4040 bytes
 android/app/src/main/res/layout/activity_main.xml  |   12 +
 .../src/main/res/mipmap-anydpi-v26/ic_launcher.xml |    5 +
 .../res/mipmap-anydpi-v26/ic_launcher_round.xml    |    5 +
 .../app/src/main/res/mipmap-hdpi/ic_launcher.png   |  Bin 0 -> 2786 bytes
 .../res/mipmap-hdpi/ic_launcher_foreground.png     |  Bin 0 -> 3450 bytes
 .../src/main/res/mipmap-hdpi/ic_launcher_round.png |  Bin 0 -> 4341 bytes
 .../app/src/main/res/mipmap-mdpi/ic_launcher.png   |  Bin 0 -> 1869 bytes
 .../res/mipmap-mdpi/ic_launcher_foreground.png     |  Bin 0 -> 2110 bytes
 .../src/main/res/mipmap-mdpi/ic_launcher_round.png |  Bin 0 -> 2725 bytes
 .../app/src/main/res/mipmap-xhdpi/ic_launcher.png  |  Bin 0 -> 3981 bytes
 .../res/mipmap-xhdpi/ic_launcher_foreground.png    |  Bin 0 -> 5036 bytes
 .../main/res/mipmap-xhdpi/ic_launcher_round.png    |  Bin 0 -> 6593 bytes
 .../app/src/main/res/mipmap-xxhdpi/ic_launcher.png |  Bin 0 -> 6644 bytes
 .../res/mipmap-xxhdpi/ic_launcher_foreground.png   |  Bin 0 -> 9793 bytes
 .../main/res/mipmap-xxhdpi/ic_launcher_round.png   |  Bin 0 -> 10455 bytes
 .../src/main/res/mipmap-xxxhdpi/ic_launcher.png    |  Bin 0 -> 9441 bytes
 .../res/mipmap-xxxhdpi/ic_launcher_foreground.png  |  Bin 0 -> 15529 bytes
 .../main/res/mipmap-xxxhdpi/ic_launcher_round.png  |  Bin 0 -> 15916 bytes
 .../src/main/res/values/ic_launcher_background.xml |    4 +
 android/app/src/main/res/values/strings.xml        |    7 +
 android/app/src/main/res/values/styles.xml         |   22 +
 android/app/src/main/res/xml/file_paths.xml        |    5 +
 .../com/getcapacitor/myapp/ExampleUnitTest.java    |   18 +
 android/build.gradle                               |   29 +
 android/capacitor.settings.gradle                  |    9 +
 android/gradle.properties                          |   22 +
 android/gradle/wrapper/gradle-wrapper.jar          |  Bin 0 -> 43764 bytes
 android/gradle/wrapper/gradle-wrapper.properties   |    7 +
 android/gradlew                                    |  251 +++++
 android/gradlew.bat                                |   94 ++
 android/settings.gradle                            |    5 +
 android/variables.gradle                           |   16 +
 capacitor.config.ts                                |    9 +
 docs/ANDROID-BUILD.md                              |   41 +
 docs/BILLING-RULES.md                              |   53 +
 docs/INVOICE-LAYOUT.md                             |   58 ++
 docs/decisions/ADR-0001-product-direction.md       |   73 ++
 package-lock.json                                  | 1052 ++++++++++++++++++--
 package.json                                       |    6 +
 qa/browser/v1-functional.spec.mjs                  |  223 +++--
 scripts/billing-samples.mjs                        |   32 +
 scripts/sample-invoice.mjs                         |   25 +
 scripts/slip-samples.mjs                           |   33 +
 src/app/dashboard/draft-memo/page.tsx              |   23 +-
 src/app/local-invoice/page.tsx                     |  773 ++++++++------
 src/components/RatePicker.tsx                      |   31 +
 src/lib/billing.mjs                                |  120 +++
 src/lib/draft-memo-domain.d.mts                    |    4 +-
 src/lib/draft-memo-domain.mjs                      |   29 +-
 src/lib/draft-memo-pdf.d.mts                       |   20 +-
 src/lib/draft-memo-pdf.mjs                         |  206 +++-
 src/lib/invoice-slip-pdf.d.mts                     |   14 +
 src/lib/invoice-slip-pdf.mjs                       |  190 ++++
 src/lib/local-first-store.mjs                      |  122 ++-
 src/lib/menu.mjs                                   |   58 ++
 src/lib/native-pdf.d.mts                           |    9 +
 src/lib/native-pdf.mjs                             |   45 +
 src/lib/product-presets.ts                         |  115 ++-
 src/lib/shop-logo-canvas.ts                        |   37 +
 src/lib/shop-logo.d.mts                            |   15 +
 src/lib/shop-logo.mjs                              |  100 ++
 src/lib/workspace-settings.mjs                     |   30 +
 tests/billing-options.test.mjs                     |  146 +++
 tests/english-hotel-invoice.test.mjs               |  140 +++
 tests/fixtures/synthetic-logo.mjs                  |   19 +
 tests/invoice-slip.test.mjs                        |  180 ++++
 tests/local-store-counters.test.mjs                |   75 ++
 tests/native-pdf.test.mjs                          |   46 +
 tests/static-pwa-contract.test.mjs                 |    2 +-
 92 files changed, 4627 insertions(+), 567 deletions(-)

```

### Branch-only commits

```

d33a5cce207e72addff4fd1e79a20f84022baf95 feat(ui): Bangla logo upload + paper-size selector, local path uses slip generator; tests and INVOICE-LAYOUT docs
0a3000b338a64b46a58a4539d3b79f81e3b981dc feat(pdf): one-page dynamic-height 80/58 mm slip and single-page A6 generator; logo no longer stretched
0db5d82b3be0bd929001d018fc614f550b35bc4e feat(logo): canvas-normalised shop logo stored in workspace record, DB v3 migration, backup/restore
d56883aa2f44ec726ccedc0d92aa8b52830214e0 feat(ui): Bangla local-invoice page with billing options, editable menu, optional customer
c8bcab204dc83c11e9e12189d2a4a56ae2b44af4 feat(store): atomic per-shop invoice counter, one-time menu seeding, menu helpers
87160ed35fb5c7c0dfd51930f1acda297daa4ccc feat(pdf): Payment Method/Txn ID lines, Page x/y on continuation pages, legibility floor when continuing
5cd55fe3956c7ce046f77bb26e050de5e56714b6 feat(billing): service charge, VAT-with-BIN gate, payment method, English pre-flight check
197cd9bcbf1c58040eddf41f7791e4e58c061828 docs: add ADR-0001 product direction and integration QA findings (proposed)
c39bdd752bd6e4f8af6b4872cf8d0b4b29ab2856 Merge branch 'feat/english-hotel-style-invoice' into integration/v1-android-invoice
4c9913fac4c3972c8fc79a288041447af7373549 Rebuild A6 invoice as English-only hotel-style bill; add english_name presets, service charge, pagination opt-in
0a96068d33a329cf7dd6021c9df0e19161b30f32 Add Capacitor Android wrapper, native PDF save/share adapter, debug APK CI, build docs

```

### Source tree delta against current checkpoint

```

A	.github/workflows/android-debug-apk.yml
M	.gitignore
A	android/.gitignore
A	android/app/.gitignore
A	android/app/build.gradle
A	android/app/capacitor.build.gradle
A	android/app/proguard-rules.pro
A	android/app/src/androidTest/java/com/getcapacitor/myapp/ExampleInstrumentedTest.java
A	android/app/src/main/AndroidManifest.xml
A	android/app/src/main/java/org/dokantools/app/MainActivity.java
A	android/app/src/main/res/drawable-land-hdpi/splash.png
A	android/app/src/main/res/drawable-land-mdpi/splash.png
A	android/app/src/main/res/drawable-land-xhdpi/splash.png
A	android/app/src/main/res/drawable-land-xxhdpi/splash.png
A	android/app/src/main/res/drawable-land-xxxhdpi/splash.png
A	android/app/src/main/res/drawable-port-hdpi/splash.png
A	android/app/src/main/res/drawable-port-mdpi/splash.png
A	android/app/src/main/res/drawable-port-xhdpi/splash.png
A	android/app/src/main/res/drawable-port-xxhdpi/splash.png
A	android/app/src/main/res/drawable-port-xxxhdpi/splash.png
A	android/app/src/main/res/drawable-v24/ic_launcher_foreground.xml
A	android/app/src/main/res/drawable/ic_launcher_background.xml
A	android/app/src/main/res/drawable/splash.png
A	android/app/src/main/res/layout/activity_main.xml
A	android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml
A	android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml
A	android/app/src/main/res/mipmap-hdpi/ic_launcher.png
A	android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png
A	android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png
A	android/app/src/main/res/mipmap-mdpi/ic_launcher.png
A	android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png
A	android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png
A	android/app/src/main/res/mipmap-xhdpi/ic_launcher.png
A	android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png
A	android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png
A	android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png
A	android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png
A	android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png
A	android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png
A	android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png
A	android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png
A	android/app/src/main/res/values/ic_launcher_background.xml
A	android/app/src/main/res/values/strings.xml
A	android/app/src/main/res/values/styles.xml
A	android/app/src/main/res/xml/file_paths.xml
A	android/app/src/test/java/com/getcapacitor/myapp/ExampleUnitTest.java
A	android/build.gradle
A	android/capacitor.settings.gradle
A	android/gradle.properties
A	android/gradle/wrapper/gradle-wrapper.jar
A	android/gradle/wrapper/gradle-wrapper.properties
A	android/gradlew
A	android/gradlew.bat
A	android/settings.gradle
A	android/variables.gradle
A	capacitor.config.ts
A	docs/ANDROID-BUILD.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
A	docs/BILLING-RULES.md
A	docs/INVOICE-LAYOUT.md
A	docs/decisions/ADR-0001-product-direction.md
M	package-lock.json
M	package.json
M	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
A	scripts/billing-samples.mjs
A	scripts/sample-invoice.mjs
A	scripts/slip-samples.mjs
M	src/app/dashboard/draft-memo/page.tsx
M	src/app/local-invoice/page.tsx
A	src/components/RatePicker.tsx
A	src/lib/billing.mjs
M	src/lib/draft-memo-domain.d.mts
M	src/lib/draft-memo-domain.mjs
M	src/lib/draft-memo-pdf.d.mts
M	src/lib/draft-memo-pdf.mjs
A	src/lib/invoice-slip-pdf.d.mts
A	src/lib/invoice-slip-pdf.mjs
M	src/lib/local-first-invoice.mjs
M	src/lib/local-first-store.mjs
A	src/lib/menu.mjs
A	src/lib/native-pdf.d.mts
A	src/lib/native-pdf.mjs
M	src/lib/product-presets.ts
A	src/lib/shop-logo-canvas.ts
A	src/lib/shop-logo.d.mts
A	src/lib/shop-logo.mjs
A	src/lib/workspace-settings.mjs
A	tests/billing-options.test.mjs
A	tests/english-hotel-invoice.test.mjs
A	tests/fixtures/synthetic-logo.mjs
A	tests/invoice-slip.test.mjs
M	tests/local-first-invoice.test.mjs
A	tests/local-store-counters.test.mjs
A	tests/native-pdf.test.mjs
M	tests/static-pwa-contract.test.mjs

```

## feature/browser-first-local-first-pwa-2026-11-24

Tip: `0bcf14df0081e0722b173540413e07038f1182ec`; merge base: `0bcf14df0081e0722b173540413e07038f1182ec`; unique commits: 0

```

2026-11-24 Cover explicit duplicate-phone Customer creation



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
M	src/lib/local-first-invoice.mjs
M	src/lib/local-first-store.mjs
M	tests/local-first-invoice.test.mjs

```

## feature/draft-memo-local-mvp-2026-11-19

Tip: `dd76b71786cd96f7ab15caca505998b1877b9f4f`; merge base: `dd76b71786cd96f7ab15caca505998b1877b9f4f`; unique commits: 0

```

2026-11-19 docs: disclose A6 PDF geometry acceptance gap



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

M	.env.local.example
D	.github/actions/verify-commit-identity/action.yml
M	.github/workflows/draft-memo-ci.yml
D	CONTRIBUTING.md
D	LICENSE
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
M	docs/CURRENT_STAGE_BN.md
D	docs/DRAFT_MEMO_INTEGRATION_BOUNDARY.md
M	docs/DRAFT_MEMO_MVP_DEMO.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/PR47-POST-MERGE-CLOSEOUT.md
D	docs/PR47-SCOPE-AND-DECISIONS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
D	docs/evidence/DRAFT_MEMO_A6_GEOMETRY_2026-11-19.txt
M	docs/evidence/draft-memo-a6-demo.pdf
M	next.config.mjs
M	package.json
M	public/fonts/NotoSansBengali.woff2
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
D	qa/browser/README.md
D	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	qa/supabase-runner/supabase/config.toml
D	qa/supabase-runner/supabase/migrations/20261119000000_v1_qa_baseline.sql
D	qa/supabase-runner/supabase/migrations/20261119000100_item_categories.sql
D	qa/supabase-runner/supabase/migrations/20261119000200_invoice_first_foundation.sql
D	qa/supabase-runner/supabase/migrations/20261122000100_category_integrity_and_shop_map_validation.sql
D	qa/supabase/config.toml
D	qa/supabase/migrations
D	scripts/finalize-a6-pdf.mjs
D	scripts/normalize-generated-a6-pdf.py
D	scripts/verify-a6-pdf.mjs
D	scripts/verify-cloudflare-preview.mjs
D	scripts/verify-forward-migrations.mjs
D	scripts/verify-generated-a6-pdf.mjs
D	scripts/verify-invoice-issue-disabled.mjs
D	scripts/verify-qa-migration-parity.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
D	src/app/dashboard/catalog/page.tsx
D	src/app/dashboard/draft-memo/layout.tsx
M	src/app/dashboard/draft-memo/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/dashboard/stock/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R087	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/catalog-stock-guard.mjs
M	src/lib/draft-memo-domain.d.mts
M	src/lib/draft-memo-domain.mjs
D	src/lib/draft-memo-pdf.d.mts
D	src/lib/draft-memo-pdf.mjs
M	src/lib/draft-memo-store.d.mts
M	src/lib/draft-memo-store.mjs
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/invoice-request-validation.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
D	src/lib/pdf-sharing.d.mts
D	src/lib/pdf-sharing.mjs
M	src/lib/reliability-core.mjs
D	src/lib/shop-branding.d.mts
D	src/lib/shop-branding.mjs
R100	supabase/rollbacks/202611110001_invoice_first_foundation.down.sql	supabase/migrations/202611110001_invoice_first_foundation.down.sql
D	supabase/migrations/202611180001_item_categories.sql
D	supabase/migrations/202611220001_category_integrity_and_shop_map_validation.sql
D	supabase/rollbacks/202611180001_item_categories.down.sql
M	supabase/schema.sql
D	supabase/tests/20261119_item_categories_tenant_integrity.sql
D	supabase/tests/20261122_catalog_stock_identity_guard.sql
D	supabase/tests/20261122_item_categories_authenticated_rls.sql
D	supabase/tests/fixtures/category_integrity_schema.sql
D	supabase/tests/fixtures/v1_browser_qa_schema.sql
D	supabase/tests/verify_v1_migration_parity.sql
D	tests/catalog-stock-guard.test.mjs
D	tests/draft-memo-a6-geometry.test.mjs
M	tests/draft-memo-domain.test.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
D	tests/pdf-sharing-and-generation.test.mjs
D	tests/po10-invoice-scope.test.mjs
M	tests/reliability-core.test.mjs
D	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## fix/ch3-category-tenant-integrity-2026-11-19

Tip: `43c04e220f8e7fd3589b1038db230f73aea9812a`; merge base: `43c04e220f8e7fd3589b1038db230f73aea9812a`; unique commits: 0

```

2026-11-23 test(draft-memo): select restored catalogue item by option label



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

M	.env.local.example
M	.github/workflows/draft-memo-ci.yml
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
M	docs/CURRENT_STAGE_BN.md
M	docs/DRAFT_MEMO_INTEGRATION_BOUNDARY.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/PR47-POST-MERGE-CLOSEOUT.md
M	docs/PR47-SCOPE-AND-DECISIONS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
M	next.config.mjs
M	package.json
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
M	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	scripts/verify-cloudflare-preview.mjs
M	scripts/verify-invoice-issue-disabled.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R096	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
M	src/lib/shop-branding.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
M	tests/po10-invoice-scope.test.mjs
M	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## fix/dt-batch-01-backup-integrity

Tip: `2a1ca9770c65c0f3a3c56b0ba835add0d9272e19`; merge base: `2a1ca9770c65c0f3a3c56b0ba835add0d9272e19`; unique commits: 0

```

2026-12-17 test: preserve Batch 01 rollback QA R3 evidence



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

(none)

```

## governance/ch4-replacement-manifest-2026-11-11

Tip: `0fb7f8130edbeb04813b33da4e01fc179be093fb`; merge base: `9edc10e0a5e8f2e8c9e9a043870b13cd7ecb7bc1`; unique commits: 1

```

2026-11-11 docs(governance): add immutable CH4 replacement manifest freeze

.../CH4_REPLACEMENT_MANIFEST_2026-11-11.md         | 75 ++++++++++++++++++++++
 1 file changed, 75 insertions(+)

```

### Branch-only commits

```

0fb7f8130edbeb04813b33da4e01fc179be093fb docs(governance): add immutable CH4 replacement manifest freeze

```

### Source tree delta against current checkpoint

```

D	.env.example
M	.env.local.example
D	.github/actions/verify-commit-identity/action.yml
D	.github/workflows/draft-memo-ci.yml
D	.github/workflows/invoice-postgres.yml
M	.gitignore
D	CONTRIBUTING.md
D	LICENSE
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
M	docs/CURRENT_STAGE_BN.md
D	docs/DRAFT_MEMO_INTEGRATION_BOUNDARY.md
D	docs/DRAFT_MEMO_MVP_DEMO.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/PR47-POST-MERGE-CLOSEOUT.md
D	docs/PR47-SCOPE-AND-DECISIONS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
D	docs/evidence/DRAFT_MEMO_A6_DEMO_2026-11-19.txt
D	docs/evidence/DRAFT_MEMO_A6_GEOMETRY_2026-11-19.txt
D	docs/evidence/draft-memo-a6-demo.pdf
A	docs/governance/CH4_REPLACEMENT_MANIFEST_2026-11-11.md
D	docs/implementation/IFMVP_CH3_BACKEND_CONTRACT.md
D	docs/implementation/IFMVP_DRAFT_PRIVACY_LIFECYCLE.md
D	docs/qa/IFMVP_INVOICE_ACCEPTANCE_TEST_PLAN.md
M	next.config.mjs
M	package.json
D	public/draft-memo-demo.html
D	public/fonts/NotoSansBengali.woff2
D	public/fonts/OFL.txt
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
D	qa/browser/README.md
D	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	qa/supabase-runner/supabase/config.toml
D	qa/supabase-runner/supabase/migrations/20261119000000_v1_qa_baseline.sql
D	qa/supabase-runner/supabase/migrations/20261119000100_item_categories.sql
D	qa/supabase-runner/supabase/migrations/20261119000200_invoice_first_foundation.sql
D	qa/supabase-runner/supabase/migrations/20261122000100_category_integrity_and_shop_map_validation.sql
D	qa/supabase/config.toml
D	qa/supabase/migrations
D	scripts/finalize-a6-pdf.mjs
D	scripts/normalize-generated-a6-pdf.py
D	scripts/serve-draft-memo-demo.mjs
D	scripts/test-invoice-postgres.sh
D	scripts/verify-a6-pdf.mjs
D	scripts/verify-cloudflare-preview.mjs
D	scripts/verify-forward-migrations.mjs
D	scripts/verify-generated-a6-pdf.mjs
D	scripts/verify-invoice-issue-disabled.mjs
D	scripts/verify-invoice-sql.mjs
D	scripts/verify-qa-migration-parity.mjs
M	src/app/dashboard/baki/page.tsx
D	src/app/dashboard/catalog/page.tsx
D	src/app/dashboard/draft-memo/layout.tsx
D	src/app/dashboard/draft-memo/page.tsx
D	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/dashboard/stock/page.tsx
M	src/app/globals.css
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R087	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/components/invoice/InvoiceDocument.tsx
D	src/lib/catalog-stock-guard.mjs
D	src/lib/draft-memo-domain.d.mts
D	src/lib/draft-memo-domain.mjs
D	src/lib/draft-memo-pdf.d.mts
D	src/lib/draft-memo-pdf.mjs
D	src/lib/draft-memo-store.d.mts
D	src/lib/draft-memo-store.mjs
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-contract.ts
D	src/lib/invoice-domain.d.mts
D	src/lib/invoice-domain.mjs
D	src/lib/invoice-draft-session.d.mts
D	src/lib/invoice-draft-session.mjs
D	src/lib/invoice-draft-store.d.mts
D	src/lib/invoice-draft-store.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/invoice-request-validation.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
D	src/lib/pdf-sharing.d.mts
D	src/lib/pdf-sharing.mjs
M	src/lib/reliability-core.mjs
D	src/lib/shop-branding.d.mts
D	src/lib/shop-branding.mjs
M	src/lib/supabase.ts
D	supabase/migrations/202611110001_invoice_first_foundation.sql
D	supabase/migrations/202611180001_item_categories.sql
D	supabase/migrations/202611220001_category_integrity_and_shop_map_validation.sql
D	supabase/rollbacks/202611110001_invoice_first_foundation.down.sql
D	supabase/rollbacks/202611180001_item_categories.down.sql
M	supabase/schema.sql
D	supabase/tests/20261119_item_categories_tenant_integrity.sql
D	supabase/tests/20261122_catalog_stock_identity_guard.sql
D	supabase/tests/20261122_item_categories_authenticated_rls.sql
D	supabase/tests/fixtures/category_integrity_schema.sql
D	supabase/tests/fixtures/v1_browser_qa_schema.sql
D	supabase/tests/verify_v1_migration_parity.sql
D	tests/catalog-stock-guard.test.mjs
D	tests/draft-memo-a6-geometry.test.mjs
D	tests/draft-memo-domain.test.mjs
D	tests/fixtures/invoice-fixtures.mjs
D	tests/google-drive-backup.test.mjs
D	tests/invoice-acceptance-contract.test.mjs
D	tests/invoice-contract.test.mjs
D	tests/invoice-domain.test.mjs
D	tests/invoice-draft-session.test.mjs
D	tests/invoice-draft-store.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
D	tests/pdf-sharing-and-generation.test.mjs
D	tests/po10-invoice-scope.test.mjs
D	tests/postgres/00_auth_bootstrap.sql
D	tests/postgres/00_fixture_and_seed.sql
D	tests/postgres/05_baseline_assertions.sql
D	tests/postgres/10_security_rls_assertions.sql
D	tests/postgres/20_concurrency.py
D	tests/postgres/30_fault_injection.sql
D	tests/postgres/40_rollback_assertions.sql
M	tests/reliability-core.test.mjs
D	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## integration/ifmvp-controlled-candidate-2026-11-11

Tip: `6cc0ce8535423a9367ed05f17ecf15e5e1d34c20`; merge base: `6cc0ce8535423a9367ed05f17ecf15e5e1d34c20`; unique commits: 0

```

2026-11-11 docs(invoice): record P1 stale request protection



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

D	.env.example
M	.env.local.example
D	.github/actions/verify-commit-identity/action.yml
D	.github/workflows/draft-memo-ci.yml
M	.gitignore
D	CONTRIBUTING.md
D	LICENSE
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
M	docs/CURRENT_STAGE_BN.md
D	docs/DRAFT_MEMO_INTEGRATION_BOUNDARY.md
D	docs/DRAFT_MEMO_MVP_DEMO.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/PR47-POST-MERGE-CLOSEOUT.md
D	docs/PR47-SCOPE-AND-DECISIONS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
D	docs/evidence/DRAFT_MEMO_A6_DEMO_2026-11-19.txt
D	docs/evidence/DRAFT_MEMO_A6_GEOMETRY_2026-11-19.txt
D	docs/evidence/draft-memo-a6-demo.pdf
M	next.config.mjs
M	package.json
D	public/draft-memo-demo.html
D	public/fonts/NotoSansBengali.woff2
D	public/fonts/OFL.txt
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
D	qa/browser/README.md
D	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	qa/supabase-runner/supabase/config.toml
D	qa/supabase-runner/supabase/migrations/20261119000000_v1_qa_baseline.sql
D	qa/supabase-runner/supabase/migrations/20261119000100_item_categories.sql
D	qa/supabase-runner/supabase/migrations/20261119000200_invoice_first_foundation.sql
D	qa/supabase-runner/supabase/migrations/20261122000100_category_integrity_and_shop_map_validation.sql
D	qa/supabase/config.toml
D	qa/supabase/migrations
D	scripts/finalize-a6-pdf.mjs
D	scripts/normalize-generated-a6-pdf.py
D	scripts/serve-draft-memo-demo.mjs
D	scripts/verify-a6-pdf.mjs
D	scripts/verify-cloudflare-preview.mjs
D	scripts/verify-forward-migrations.mjs
D	scripts/verify-generated-a6-pdf.mjs
D	scripts/verify-invoice-issue-disabled.mjs
D	scripts/verify-qa-migration-parity.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
D	src/app/dashboard/catalog/page.tsx
D	src/app/dashboard/draft-memo/layout.tsx
D	src/app/dashboard/draft-memo/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/dashboard/stock/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R087	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/catalog-stock-guard.mjs
D	src/lib/draft-memo-domain.d.mts
D	src/lib/draft-memo-domain.mjs
D	src/lib/draft-memo-pdf.d.mts
D	src/lib/draft-memo-pdf.mjs
D	src/lib/draft-memo-store.d.mts
D	src/lib/draft-memo-store.mjs
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/invoice-request-validation.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
D	src/lib/pdf-sharing.d.mts
D	src/lib/pdf-sharing.mjs
M	src/lib/reliability-core.mjs
D	src/lib/shop-branding.d.mts
D	src/lib/shop-branding.mjs
R100	supabase/rollbacks/202611110001_invoice_first_foundation.down.sql	supabase/migrations/202611110001_invoice_first_foundation.down.sql
D	supabase/migrations/202611180001_item_categories.sql
D	supabase/migrations/202611220001_category_integrity_and_shop_map_validation.sql
D	supabase/rollbacks/202611180001_item_categories.down.sql
M	supabase/schema.sql
D	supabase/tests/20261119_item_categories_tenant_integrity.sql
D	supabase/tests/20261122_catalog_stock_identity_guard.sql
D	supabase/tests/20261122_item_categories_authenticated_rls.sql
D	supabase/tests/fixtures/category_integrity_schema.sql
D	supabase/tests/fixtures/v1_browser_qa_schema.sql
D	supabase/tests/verify_v1_migration_parity.sql
D	tests/catalog-stock-guard.test.mjs
D	tests/draft-memo-a6-geometry.test.mjs
D	tests/draft-memo-domain.test.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
D	tests/pdf-sharing-and-generation.test.mjs
D	tests/po10-invoice-scope.test.mjs
M	tests/reliability-core.test.mjs
D	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## main

Tip: `c37fa0489619853e1e8abc722364256f4ed6788e`; merge base: `9edc10e0a5e8f2e8c9e9a043870b13cd7ecb7bc1`; unique commits: 2

```

2026-12-15 Polish repository landing page

README.md                                          | 20 +++++++++++++++-
 assets/social/cover.svg                            | 27 ++++++++++++++++++++++
 .../migrations/202611180001_item_categories.sql    | 26 +++++++++++++++++++++
 3 files changed, 72 insertions(+), 1 deletion(-)

```

### Branch-only commits

```

c37fa0489619853e1e8abc722364256f4ed6788e Polish repository landing page
b07d47bef332d641ec10ce7a96a9ab30a1ea5eab feat: add shop-owned catalogue categories

```

### Source tree delta against current checkpoint

```

D	.env.example
M	.env.local.example
D	.github/actions/verify-commit-identity/action.yml
D	.github/workflows/draft-memo-ci.yml
D	.github/workflows/invoice-postgres.yml
M	.gitignore
D	CONTRIBUTING.md
D	LICENSE
M	README.md
A	assets/social/cover.svg
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
M	docs/CURRENT_STAGE_BN.md
D	docs/DRAFT_MEMO_INTEGRATION_BOUNDARY.md
D	docs/DRAFT_MEMO_MVP_DEMO.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/PR47-POST-MERGE-CLOSEOUT.md
D	docs/PR47-SCOPE-AND-DECISIONS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
D	docs/evidence/DRAFT_MEMO_A6_DEMO_2026-11-19.txt
D	docs/evidence/DRAFT_MEMO_A6_GEOMETRY_2026-11-19.txt
D	docs/evidence/draft-memo-a6-demo.pdf
D	docs/implementation/IFMVP_CH3_BACKEND_CONTRACT.md
D	docs/implementation/IFMVP_DRAFT_PRIVACY_LIFECYCLE.md
D	docs/qa/IFMVP_INVOICE_ACCEPTANCE_TEST_PLAN.md
M	next.config.mjs
M	package.json
D	public/draft-memo-demo.html
D	public/fonts/NotoSansBengali.woff2
D	public/fonts/OFL.txt
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
D	qa/browser/README.md
D	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	qa/supabase-runner/supabase/config.toml
D	qa/supabase-runner/supabase/migrations/20261119000000_v1_qa_baseline.sql
D	qa/supabase-runner/supabase/migrations/20261119000100_item_categories.sql
D	qa/supabase-runner/supabase/migrations/20261119000200_invoice_first_foundation.sql
D	qa/supabase-runner/supabase/migrations/20261122000100_category_integrity_and_shop_map_validation.sql
D	qa/supabase/config.toml
D	qa/supabase/migrations
D	scripts/finalize-a6-pdf.mjs
D	scripts/normalize-generated-a6-pdf.py
D	scripts/serve-draft-memo-demo.mjs
D	scripts/test-invoice-postgres.sh
D	scripts/verify-a6-pdf.mjs
D	scripts/verify-cloudflare-preview.mjs
D	scripts/verify-forward-migrations.mjs
D	scripts/verify-generated-a6-pdf.mjs
D	scripts/verify-invoice-issue-disabled.mjs
D	scripts/verify-invoice-sql.mjs
D	scripts/verify-qa-migration-parity.mjs
M	src/app/dashboard/baki/page.tsx
D	src/app/dashboard/catalog/page.tsx
D	src/app/dashboard/draft-memo/layout.tsx
D	src/app/dashboard/draft-memo/page.tsx
D	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/dashboard/stock/page.tsx
M	src/app/globals.css
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R087	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/components/invoice/InvoiceDocument.tsx
D	src/lib/catalog-stock-guard.mjs
D	src/lib/draft-memo-domain.d.mts
D	src/lib/draft-memo-domain.mjs
D	src/lib/draft-memo-pdf.d.mts
D	src/lib/draft-memo-pdf.mjs
D	src/lib/draft-memo-store.d.mts
D	src/lib/draft-memo-store.mjs
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-contract.ts
D	src/lib/invoice-domain.d.mts
D	src/lib/invoice-domain.mjs
D	src/lib/invoice-draft-session.d.mts
D	src/lib/invoice-draft-session.mjs
D	src/lib/invoice-draft-store.d.mts
D	src/lib/invoice-draft-store.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/invoice-request-validation.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
D	src/lib/pdf-sharing.d.mts
D	src/lib/pdf-sharing.mjs
M	src/lib/reliability-core.mjs
D	src/lib/shop-branding.d.mts
D	src/lib/shop-branding.mjs
M	src/lib/supabase.ts
D	supabase/migrations/202611110001_invoice_first_foundation.sql
D	supabase/migrations/202611220001_category_integrity_and_shop_map_validation.sql
D	supabase/rollbacks/202611110001_invoice_first_foundation.down.sql
D	supabase/rollbacks/202611180001_item_categories.down.sql
M	supabase/schema.sql
D	supabase/tests/20261119_item_categories_tenant_integrity.sql
D	supabase/tests/20261122_catalog_stock_identity_guard.sql
D	supabase/tests/20261122_item_categories_authenticated_rls.sql
D	supabase/tests/fixtures/category_integrity_schema.sql
D	supabase/tests/fixtures/v1_browser_qa_schema.sql
D	supabase/tests/verify_v1_migration_parity.sql
D	tests/catalog-stock-guard.test.mjs
D	tests/draft-memo-a6-geometry.test.mjs
D	tests/draft-memo-domain.test.mjs
D	tests/fixtures/invoice-fixtures.mjs
D	tests/google-drive-backup.test.mjs
D	tests/invoice-acceptance-contract.test.mjs
D	tests/invoice-contract.test.mjs
D	tests/invoice-domain.test.mjs
D	tests/invoice-draft-session.test.mjs
D	tests/invoice-draft-store.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
D	tests/pdf-sharing-and-generation.test.mjs
D	tests/po10-invoice-scope.test.mjs
D	tests/postgres/00_auth_bootstrap.sql
D	tests/postgres/00_fixture_and_seed.sql
D	tests/postgres/05_baseline_assertions.sql
D	tests/postgres/10_security_rls_assertions.sql
D	tests/postgres/20_concurrency.py
D	tests/postgres/30_fault_injection.sql
D	tests/postgres/40_rollback_assertions.sql
M	tests/reliability-core.test.mjs
D	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## qa/ch4-local-supabase-integration-2026-11-12

Tip: `bb41352e044f3bea562963cc374aa521efa5e146`; merge base: `6cc0ce8535423a9367ed05f17ecf15e5e1d34c20`; unique commits: 54

```

2026-11-12 ch4: fix route side-effect path assertion syntax

.github/workflows/ch4-local-supabase-smoke.yml | 250 +++++++++++++++++++++++++
 docs/implementation/LS01_CH4_HANDOVER.md       |  98 ++++++++++
 docs/implementation/LS01_EXPECTED_STATE.json   |  72 +++++++
 scripts/assert-local-supabase.sql              |  70 +++++++
 scripts/guard-local-supabase.mjs               |  20 ++
 scripts/test-local-supabase.sh                 |  45 +++++
 supabase/config.toml                           |  37 ++++
 tests/ch4/api-routes.test.mjs                  |  61 ++++++
 tests/ch4/auth-postgrest.test.mjs              |  45 +++++
 tests/ch4/supabase-fault-proxy.mjs             |  18 ++
 tests/ch4/tenant-isolation.test.mjs            | 111 +++++++++++
 tests/local-supabase-guard.test.mjs            |  25 +++
 12 files changed, 852 insertions(+)

```

### Branch-only commits

```

bb41352e044f3bea562963cc374aa521efa5e146 ch4: fix route side-effect path assertion syntax
db818bc30ac49cef8df1c135f8a0461517f93538 ch4: prove unconditional teardown after intentional failure
522fc01675eb346688359b0fcab51b1dd6e9b371 ch4: report individual user cleanup verification separately from stack teardown
9941d0c553fda4346cf93223b640754a2b37bb65 ch4: pair upstream 500s with exact Next.js response evidence
3e1265a2092586e1ccb776661deedcfe87b3d396 ch4: assert no non-GET or issuance side-effect traffic in route suite
51fc9387e48a42b1559999ddbe8ac3e4067fc4c1 ch4: verify invalid and expired JWTs at PostgREST and record each mutation state
c6faf45ede5a07ec6fe21c35b3ad73061f8ecdf5 ch4: run acceptance summary after disposable stack cleanup
8daa4d4b925fc84c592d13e7570c9d91a145ca1a ch4: remove duplicate malformed JUnit counter
cf52e0a6692da616c3b5ece8bb7192047993b081 ch4: persist signout evidence separately
426749621be8f800273476a325bdc3afde964112 ch4: assert no-store cache headers on detail routes
f4dab48fbe83e53427d910ddbd65df4c6d3a51d6 ch4: expand anonymous and private-table denial matrix
db1c3dce1c9a9265267faf66ec1a241340e7e024 ch4: compute exact JUnit test counts and evidence completeness
0bfc772b7b3c024e4d11a44e61ca0ee937d3eb83 ch4: correct sensitive-field redaction regex
a6071d6d670b4ce6dfe12354eecf55193774e0ce ch4: parse auth uid result rows and persist RPC ACL evidence
288f24453382365a1704ffcb06e47eff92b1312d ch4: redact refresh tokens and credential fields from transcripts
87af9986da5c2dd165808bc2c81b0f5a13839d95 ch4: correct auth uid probe and assert RPC ACL without invocation
631c443812b36434327b399eeb06ed47fabf420e ch4: wire local failure proxy, fixture-safe audit and final evidence counts
ae9f6fbea26eb3ec325a6406d4145438f26a7d53 ch4: inject PostgREST failures and verify Next route mappings
6896859f451cd39e8be58eb65816eb535ee285f1 ch4: record upstream failure injection and local proxy traffic
65b0118140ac4ba2643d01ae7df8278bec9fec7d ch4: add local PostgREST failure injection proxy
5df5db1c337f1ba7f2e4cc58953fb3ee18dcb22f ch4: fix fixture safety inventory and capture security evidence
16daba799037d534436c1d7b96cd33d9fb9b3d70 ch4: finalize route evidence recording
d6c38ac36952a5d721d09346890e0d96edb7f68b ch4: capture route and cleanup evidence while preserving suite outcome
7e751e3d58cfd3505c24218035fae92ae840b533 ch4: capture auth cleanup and JWT evidence without hiding outcomes
24f658c5eef7dd94387b489ddf8d97b7aefaea17 ch4: record RLS and cleanup evidence without masking primary test
d94fe9093bc76f198619ac85e960f95a439c9e4b ch4: verify sign-out refresh-token revocation semantics
fd015405cb609d3bd7b319f7f24b73fc9031cf9a ch4: avoid issuance RPC and verify auth uid for both tenants
d921026dcbcacccb35f515cb1c495a3aa38740de ch4: verify Next.js invoice routes with Owner A and B fixtures
4c84e41c5e344df6cc4b3bee56ec22c6e6a6ca88 ch4: source local JWT secret only inside ephemeral CI runner
3a8b6664ddd78ffc554f0c9e7bedfb837ebd67b7 ch4: add genuine locally signed expired JWT coverage
92ea6cd47fa9d43bd9c72943cc5d0e15eb23b526 ch4: execute independent QA suites and preserve JUnit evidence
9be32ea675b135eedac6145302d61d460dd9d666 ch4: capture cleanup responses and expand RLS mutation matrix
d448ad1ae459184355b9a5c6bc36e84aeaa6343f test(ch4): emit tenant and mutation evidence with DB comparison
80d76ab7fe0a477003a32c1d8873a9f63db40878 fix(ch4): make stack cleanup exit status authoritative
1ce9fba1440eaae048144ba762e69c37262ddc7b fix(ch4): remove stale tenant cleanup list hook
bd70edd9aa5a9bc557a3aae17eefac0179f5f4b2 fix(ch4): normalize tenant test source and immediate cleanup
bfa1e344b27db4e3866cd0ee45ae001325d54116 fix(ch4): register fixture owner cleanup immediately after creation
a66da65642182908cf36bd481ff1b39dd2fb35e7 fix(ch4): repair route test source newlines
c0f856420cdf4ec063d622e5f7b15c50a55af9ef fix(ch4): repair auth test source newlines
f19496a9da960e23ac4dffb829f5aa46d9602b31 fix(ch4): document fixture disposal and hard-fail stack cleanup
85cb34fb1a5e0c7afced6ad1f0847d9699489fa5 fix(ch4): make route user cleanup explicit
74cfe46af8f5165dde0dd7af6a9f413133a2aacd fix(ch4): register GoTrue cleanup immediately
017ae664c506a86508c9cd9f727620c5b556eb8f test(ch4): require explicit 403 for each denied mutation
128e0060df1a9f0fad5a2ea6b6f699ac6f37a418 fix(ch4): preserve immutable fixtures until disposable database teardown
b68f71979d9062c3cb926898d631cc3037a52c5e test(ch4): add genuine GoTrue, RLS and route probes
7ea4a2925476cabe3e3838bb25844e1a07855b76 test(ch4): add genuine GoTrue, RLS and route probes
55f89a717a15eaf695419b5ed4173fb6d163ce9b test(ch4): add genuine GoTrue, RLS and route probes
14325eb61d1790f686d6e2eae3cb3722cc9b356c ci(ch4): extend real local Supabase integration stages
a126bccc8983b0ccf9d44b469a2208e520ded159 fix(ch4): normalize issue flag smoke evidence
0decb5d37d17bd8869f2f4dcb7f9189617925ef1 ci(ch4): add isolated local Supabase smoke workflow
cc87220bbe4ffa7f953f4207e25786993a794825 fix(ch4): adapt local smoke runner to candidate tree
c861793c6c2661dfd51ed6c9c87abc36d283d302 fix(ch4): adapt local smoke runner to candidate tree
2bd1635a3ed1049acdb39e63257212a7e6311b11 fix(ch4): adapt local smoke runner to candidate tree
47a683b173357662efda472db1848dd3edff76e6 test(ch4): selectively port LS-01 local environment

```

### Source tree delta against current checkpoint

```

D	.env.example
M	.env.local.example
D	.github/actions/verify-commit-identity/action.yml
A	.github/workflows/ch4-local-supabase-smoke.yml
D	.github/workflows/draft-memo-ci.yml
M	.gitignore
D	CONTRIBUTING.md
D	LICENSE
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
M	docs/CURRENT_STAGE_BN.md
D	docs/DRAFT_MEMO_INTEGRATION_BOUNDARY.md
D	docs/DRAFT_MEMO_MVP_DEMO.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
D	docs/PR47-POST-MERGE-CLOSEOUT.md
D	docs/PR47-SCOPE-AND-DECISIONS.md
D	docs/V1-EXTERNAL-ACCEPTANCE-RECORD.md
D	docs/V1-RELEASE-READINESS-RUNBOOK.md
D	docs/V1-RELEASE-READINESS-TRACKER.md
D	docs/evidence/DRAFT_MEMO_A6_DEMO_2026-11-19.txt
D	docs/evidence/DRAFT_MEMO_A6_GEOMETRY_2026-11-19.txt
D	docs/evidence/draft-memo-a6-demo.pdf
A	docs/implementation/LS01_CH4_HANDOVER.md
A	docs/implementation/LS01_EXPECTED_STATE.json
M	next.config.mjs
M	package.json
D	public/draft-memo-demo.html
D	public/fonts/NotoSansBengali.woff2
D	public/fonts/OFL.txt
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
D	qa/browser/README.md
D	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	qa/supabase-runner/supabase/config.toml
D	qa/supabase-runner/supabase/migrations/20261119000000_v1_qa_baseline.sql
D	qa/supabase-runner/supabase/migrations/20261119000100_item_categories.sql
D	qa/supabase-runner/supabase/migrations/20261119000200_invoice_first_foundation.sql
D	qa/supabase-runner/supabase/migrations/20261122000100_category_integrity_and_shop_map_validation.sql
D	qa/supabase/migrations
A	scripts/assert-local-supabase.sql
D	scripts/finalize-a6-pdf.mjs
A	scripts/guard-local-supabase.mjs
D	scripts/normalize-generated-a6-pdf.py
D	scripts/serve-draft-memo-demo.mjs
A	scripts/test-local-supabase.sh
D	scripts/verify-a6-pdf.mjs
D	scripts/verify-cloudflare-preview.mjs
D	scripts/verify-forward-migrations.mjs
D	scripts/verify-generated-a6-pdf.mjs
D	scripts/verify-invoice-issue-disabled.mjs
D	scripts/verify-qa-migration-parity.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
D	src/app/dashboard/catalog/page.tsx
D	src/app/dashboard/draft-memo/layout.tsx
D	src/app/dashboard/draft-memo/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/dashboard/stock/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R087	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/catalog-stock-guard.mjs
D	src/lib/draft-memo-domain.d.mts
D	src/lib/draft-memo-domain.mjs
D	src/lib/draft-memo-pdf.d.mts
D	src/lib/draft-memo-pdf.mjs
D	src/lib/draft-memo-store.d.mts
D	src/lib/draft-memo-store.mjs
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/invoice-request-validation.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
D	src/lib/pdf-sharing.d.mts
D	src/lib/pdf-sharing.mjs
M	src/lib/reliability-core.mjs
D	src/lib/shop-branding.d.mts
D	src/lib/shop-branding.mjs
R090	qa/supabase/config.toml	supabase/config.toml
R100	supabase/rollbacks/202611110001_invoice_first_foundation.down.sql	supabase/migrations/202611110001_invoice_first_foundation.down.sql
D	supabase/migrations/202611180001_item_categories.sql
D	supabase/migrations/202611220001_category_integrity_and_shop_map_validation.sql
D	supabase/rollbacks/202611180001_item_categories.down.sql
M	supabase/schema.sql
D	supabase/tests/20261119_item_categories_tenant_integrity.sql
D	supabase/tests/20261122_catalog_stock_identity_guard.sql
D	supabase/tests/20261122_item_categories_authenticated_rls.sql
D	supabase/tests/fixtures/category_integrity_schema.sql
D	supabase/tests/fixtures/v1_browser_qa_schema.sql
D	supabase/tests/verify_v1_migration_parity.sql
D	tests/catalog-stock-guard.test.mjs
A	tests/ch4/api-routes.test.mjs
A	tests/ch4/auth-postgrest.test.mjs
A	tests/ch4/supabase-fault-proxy.mjs
A	tests/ch4/tenant-isolation.test.mjs
D	tests/draft-memo-a6-geometry.test.mjs
D	tests/draft-memo-domain.test.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
A	tests/local-supabase-guard.test.mjs
D	tests/pdf-sharing-and-generation.test.mjs
D	tests/po10-invoice-scope.test.mjs
M	tests/reliability-core.test.mjs
D	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```

## release/v1-readiness-package-2026-11-24

Tip: `f5bdc1ee3c4012605b0ef7982beca09e8e17477b`; merge base: `f5bdc1ee3c4012605b0ef7982beca09e8e17477b`; unique commits: 0

```

2026-11-24 docs: update release tracker with verified CI and provider findings



```

### Branch-only commits

```

(none)

```

### Source tree delta against current checkpoint

```

M	.env.local.example
M	.github/workflows/draft-memo-ci.yml
M	README.md
D	docs/ARCHITECTURE-AUDIT-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/ARCHITECTURE-BROWSER-FIRST-LOCAL-FIRST.md
D	docs/BATCH-01-DEVELOPMENT-HANDOVER.md
D	docs/CLOUDFLARE-PAGES-STATIC-DEPLOYMENT.md
D	docs/CONTROLLED-PREVIEW-DEMO-AND-M1-M5-ROADMAP.md
D	docs/GOOGLE-DRIVE-BACKUP-SETUP.md
D	docs/LEGACY-SUPABASE-MIGRATION-SEQUENCE.md
D	docs/MIGRATION-EXECUTION-STATUS.md
M	docs/V1-RELEASE-READINESS-RUNBOOK.md
M	docs/V1-RELEASE-READINESS-TRACKER.md
M	next.config.mjs
M	package.json
D	public/icon.svg
D	public/manifest.webmanifest
D	public/offline.html
D	public/sw.js
M	qa/browser/v1-functional.spec.mjs
D	qa/local-first-backup/BASELINE-QA-R3.md
D	qa/local-first-backup/EVIDENCE-QA-R3.md
D	qa/local-first-backup/README.md
D	qa/local-first-backup/index.html
D	qa/local-first-backup/readiness.html
D	qa/local-first-backup/rollback-v3.html
D	qa/local-first-backup/server.cjs
D	scripts/verify-cloudflare-preview.mjs
M	scripts/verify-invoice-issue-disabled.mjs
A	src/app/api/invoices/[invoiceId]/route.ts
A	src/app/api/invoices/route.ts
M	src/app/dashboard/baki/page.tsx
M	src/app/dashboard/invoices/page.tsx
M	src/app/dashboard/memo/page.tsx
M	src/app/dashboard/page.tsx
M	src/app/layout.tsx
D	src/app/local-invoice/page.tsx
M	src/app/page.tsx
R096	src/app/shop/page.tsx	src/app/shop/[shopId]/page.tsx
M	src/components/Header.tsx
D	src/components/PwaRegister.tsx
D	src/lib/google-drive-backup.mjs
D	src/lib/google-drive-oauth.mjs
D	src/lib/invoice-issuance-guard.mjs
D	src/lib/local-first-invoice.mjs
D	src/lib/local-first-store.mjs
M	src/lib/shop-branding.mjs
D	tests/google-drive-backup.test.mjs
M	tests/invoice-contract.test.mjs
D	tests/invoice-issuance-guard.test.mjs
D	tests/local-first-invoice.test.mjs
M	tests/po10-invoice-scope.test.mjs
M	tests/shop-branding.test.mjs
D	tests/static-pwa-contract.test.mjs
D	wrangler.toml

```
