# DT-HIST-01 — Historical Engineering Intelligence

**Status: historical branch audit complete**
**Audit date:** 2026-12-17
**Repository:** `Hasnat26/DokanTools`
**Snapshot bundle:** `DokanTools-All-Branches-20261217-131918.bundle`
**Bundle SHA-256:** `b08184b925cb48821b9ce802c49f9de815a9bc22a389d54870bfb98481597114`

## Audit closure

The full Git bundle was re-hashed and verified. Its object database passed `git bundle verify` and `git fsck --full --no-reflogs`; 468 reachable commits were inventoried. The manifest contains 18 remote branch tips. A live GitHub check found the same 18 branch names: 17 snapshot tips still match exactly. The active branch `fix/dt-batch-01-backup-integrity` has advanced from snapshot tip `2a1ca9770c65c0f3a3c56b0ba835add0d9272e19` to `ef25b1f3d876f656ba32d2fd01a21be39549c487`; that one intervening commit only added the three preliminary engineering-history Markdown files.

The two governance files are present at the approved task baseline with these blob identities:

- `WORKER_SINGLE_SOURCE_OF_TRUTH.md`: `5714e127aad7a81d3e26da2ac2d77fe875927fdc`
- `PROJECT_SOURCE_OF_TRUTH.md`: `0a2534fd67ebf5d1c3094faf147cdfa4b2cb73a5`

All 18 tips, unique commit counts, exact commit subjects and changed paths are recorded in [BRANCH-SOURCE-INVENTORY.md](BRANCH-SOURCE-INVENTORY.md). Selected reusable source and current-architecture compatibility are recorded in [REUSABLE-CODE-INVENTORY.md](REUSABLE-CODE-INVENTORY.md).

This closes the historical source-review scope. It does not close the separate historical-backup fixture task, current-head CI, external device acceptance, or release gates.

## What the history says

DokanTools has three distinct engineering tracks in its Git history:

1. **Supabase-backed web and draft memo.** The delivery branch and PR #47 history contain the earlier shop, catalogue, draft memo, category-integrity and PDF work. Some of those commits remain useful for legacy Supabase modules and test design.
2. **Browser-first/local-first invoice migration.** Draft PR #55 moves invoice drafts and catalogue/customer CRUD into IndexedDB and ships a static PWA path. Its current head is still a draft. The invoice issuance guard remains OFF; the rest of the legacy dashboard is not fully local-first.
3. **Historical proposals and experiments.** The slip/logo/Android branch adds a different invoice and IndexedDB schema; CH-4 adds a disposable local Supabase test harness; corrective and governance branches add security, acceptance and decision records. These are not one approved implementation line.

The central engineering lesson is to compare exact commit and data-model contracts before reusing work. A branch being in history, or having a green CI run, does not make its product policy or database changes approved.

## Evidence ledger

| Work | Verified outcome | What the evidence supports |
|---|---|---|
| PR #47 / draft memo | Historical Run #199 recorded 5/5 CI jobs, 111 unit tests passed and 2 were skipped. | Code-stage checks for that exact candidate. It does not prove a physical A6 print or customer acceptance. |
| Browser-first migration | Run #258 passed all 5 jobs at `2f180659df106c84f9c15c6dc0bbd8ec6cdace49`. The current PR #55 head is `0bcf14df0081e0722b173540413e07038f1182ec`; its latest exact-head run was cancelled. | Run #258 is historical evidence for an older SHA, not acceptance of current PR #55 head. |
| PWA test corrections | Runs #232/#236 found ambiguous selectors before reaching offline assertions; Run #240 had a stale QR route expectation and an incorrect assumption that a saved draft auto-opens; Run #244 failed while apt mirrors stalled before browser checks. Later exact-head runs, including #247, #248, #249 and #251–#258, passed on their respective SHAs. | Separate application/test defects from test assumptions and runner setup failures. Do not call those failures service-worker defects. |
| Corrective acceptance/security branch | At exact tip `19dffdff5e5a37c092545f11069c11a10bd7d64f`, Draft Memo CI and security/dependency audit both passed. The register recorded AG-05/06/07 as scope-limited PASS; AG-01/02/03/04/08 remained blocked. | A clean exact-tip CI run does not erase outstanding physical, independent-QA, Auth/PostgREST, offline or licensing gates. |
| CH-4 local Supabase QA branch | Exact-tip CI Run [43164072922](https://github.com/Hasnat26/DokanTools/actions/runs/43164072922) passed the disposable local stack, Auth/PostgREST/RLS suites, Next route checks, issue-gate/no-side-effect checks, redacted evidence and cleanup. | Strong integration-test pattern for the legacy Supabase candidate. It is not hosted/production evidence and does not test the current IndexedDB backup code. |
| Batch 01 backup-integrity QA | The preserved synthetic run reported 17/17 targeted unit tests, 5/5 readiness checks and 13/13 R3 browser regression checks. Both forced rollback cases preserved existing data and allowed retry. | Synthetic IndexedDB evidence at its recorded application checkpoint. Independent QA, historical backup fixtures and exact-current full CI remain separate. |

Historical PWA test failures and the Batch 01 synthetic results are evidence about their recorded commits only. No claim is made that the current project is release-ready.

## Architecture compatibility finding

The Batch 01/current local-first store uses IndexedDB database version 1 and applies backup ownership preflight before mutation. The slip/logo branch uses database version 3, adds a `meta` store and invoice counters, and keeps `schemaVersion: 1` while adding workspace, invoice, billing and payment fields. Its restore implementation does not include the current cross-workspace ID-collision preflight. Its invoice `total_minor` is the billing-adjusted grand total, while the current validator recomputes the base line total. A version-3 database also cannot be opened by the current version-1 client without a `VersionError`.

Therefore, do not merge or copy the slip branch store or restore function wholesale. The PDF layout and logo validation modules are selective adaptation candidates only after a versioned migration, backup compatibility fixtures, counter semantics and downgrade policy are approved and tested. The historical backup compatibility test remains **pending**.

## Live branch disposition recommendation

GitHub reported 18 branches at audit time. PR #55 is open/draft with `feature/browser-first-local-first-pwa-2026-11-24` as head and `delivery/dokantools-v1-2026-11-19` as base. PR #57 is open/draft with `docs/readme-section-order` as head and `main` as base. `main` is the default branch and GitHub reported it protected. These five branches should remain while the PRs or active work are open:

- `main`
- `delivery/dokantools-v1-2026-11-19`
- `feature/browser-first-local-first-pwa-2026-11-24`
- `docs/readme-section-order`
- `fix/dt-batch-01-backup-integrity`

Eight other branches contain no commits unique to the PR #55 head in the bundle snapshot and are deletion candidates after confirming there are no outside deployment, automation, or human dependencies:

- `docs/pr47-post-merge-closeout-2026-11-23`
- `docs/v1-final-evidence-tracker-2026-11-24`
- `docs/v1-recovery-drill-procedure-2026-11-24`
- `feat/option-a-pdf-download-whatsapp-share`
- `feature/draft-memo-local-mvp-2026-11-19`
- `fix/ch3-category-tenant-integrity-2026-11-19`
- `integration/ifmvp-controlled-candidate-2026-11-11`
- `release/v1-readiness-package-2026-11-24`

Five branches contain unique history and should first be preserved as remote archive tags or another owner-approved archive before their branch names are removed:

- `corrective/a6-a4-print-controlled-2026-11-17` — useful security/acceptance evidence; incompatible historical application tree.
- `docs/open-source-landing` — contains a proposed MIT license and moves root governance files. Keep it available until the owner decides the license and confirms root governance placement.
- `feat/slip-format-and-logo` — reusable PDF/logo experiments; database and backup compatibility blockers above.
- `governance/ch4-replacement-manifest-2026-11-11` — one unique static manifest revision; freeze is not a live lock.
- `qa/ch4-local-supabase-integration-2026-11-12` — useful local Supabase test infrastructure with an exact-tip passing run.

This is a recommendation list, not a deletion execution. No branch was deleted, merged or rewritten in this audit. The full bundle is the verified offline archive. GitHub branch API protection flags were checked; ruleset and external deployment/automation dependencies were not fully inspected and must be checked before any deletion. The next cleanup action should be an explicit, branch-by-branch disposition after confirming the open PRs are resolved.

## Recommended next engineering sequence

1. Complete `DT-B01-QA-R4` with synthetic fixtures from the historical schema variants. Assert acceptance/rejection codes, preserved state and rollback on the current Batch 01 baseline. Do not use production data.
2. Only after R4, decide whether to adapt the logo and slip PDF. Do not port billing, VAT/BIN, Android or invoice-number policy without a product decision.
3. Re-run full exact-head CI on the selected current development SHA. Keep external preview, device sharing/printing and release readiness as distinct acceptance gates.
4. Perform the branch cleanup using the disposition list above, after remote archive tags or equivalent preservation for unique branches and a final PR/dependency check.
