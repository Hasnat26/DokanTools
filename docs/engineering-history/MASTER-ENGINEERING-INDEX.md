# DT-HIST-01 — Historical Engineering Intelligence

**Status: historical branch audit complete**
**Audit date:** 2026-12-17
**Repository:** `Hasnat26/DokanTools`
**Snapshot bundle:** `DokanTools-All-Branches-20261217-131918.bundle`
**Bundle SHA-256:** `b08184b925cb48821b9ce802c49f9de815a9bc22a389d54870bfb98481597114`

## Audit closure

The full Git bundle was re-hashed and verified. Its object database passed `git bundle verify` and `git fsck --full --no-reflogs`; 468 reachable commits were inventoried. The bundle captures the 18 pre-cleanup remote branch tips. The complete historical tip, commit-subject and changed-path inventory remains in [BRANCH-SOURCE-INVENTORY.md](BRANCH-SOURCE-INVENTORY.md).

On 2026-12-17, the owner completed the reviewed cleanup: exactly eight redundant remote branch refs were deleted after confirming there were no open-PR head/base dependencies. The repository now has 10 remote branches. The full bundle remains the offline archive for the deleted refs and their history; its SHA-256 is recorded above.

At the start of cleanup, the active branch `fix/dt-batch-01-backup-integrity` was at `992a1605bdf035278e8fe28298212d18ee2bf1e5`. Only this engineering-history documentation is being extended to record the cleanup and handoff. No application source files were changed.

The two governance files at the approved audit baseline have these blob identities:

- `WORKER_SINGLE_SOURCE_OF_TRUTH.md`: `5714e127aad7a81d3e26da2ac2d77fe875927fdc`
- `PROJECT_SOURCE_OF_TRUTH.md`: `0a2534fd67ebf5d1c3094faf147cdfa4b2cb73a5`

The historical source-review scope is closed. Historical-backup fixtures, current-head CI, external device acceptance and release gates remain separate work.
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
| Batch 01 backup-integrity QA | The preserved synthetic run reported 17/17 targeted unit tests, 5/5 readiness checks and 13/13 R3 browser regression checks. User-provided loopback IndexedDB R4 browser evidence reports 6/6 PASS. On checkpoint `49cee3b5ca9582753544bc191d25f524c735f062`, disposable PostgreSQL 16.16 IF-QA-007/008 concurrency/numbering and IF-QA-009 rollback passed. | R4 is user-provided browser evidence, not a Codex-executed or independently reproduced run. PostgreSQL results are local disposable-database runtime evidence. Exact-checkpoint local M0 checks are recorded separately; hosted preview and DEMO acceptance remain pending. |

Historical PWA test failures and the Batch 01 synthetic results are evidence about their recorded commits only. No claim is made that the current project is release-ready.

## Architecture compatibility finding

The Batch 01/current local-first store uses IndexedDB database version 1 and applies backup ownership preflight before mutation. The slip/logo branch uses database version 3, adds a `meta` store and invoice counters, and keeps `schemaVersion: 1` while adding workspace, invoice, billing and payment fields. Its restore implementation does not include the current cross-workspace ID-collision preflight. Its invoice `total_minor` is the billing-adjusted grand total, while the current validator recomputes the base line total. A version-3 database also cannot be opened by the current version-1 client without a `VersionError`.

Therefore, do not merge or copy the slip branch store or restore function wholesale. The PDF layout and logo validation modules are selective adaptation candidates only after a versioned migration, backup compatibility fixtures, counter semantics and downgrade policy are approved and tested. Historical backup compatibility R4 has a user-provided loopback run recorded as 6/6 PASS; independent reproduction remains **pending**.

## Branch cleanup execution

The cleanup was executed from the clean local clone on 2026-12-17 after fast-forwarding it to checkpoint `992a1605bdf035278e8fe28298212d18ee2bf1e5`. The operator verified the full bundle at `DokanTools-All-Branches-20261217-131918.bundle`; SHA-256: `B08184B925CB48821B9CE802C49F9DE815A9BC22A389D54870BFB98481597114`. GitHub confirmed 18 remote branches before deletion and 10 after. The working tree was clean and the active branch tracked its GitHub counterpart after cleanup.

Exactly these eight branch refs were deleted:

- `docs/pr47-post-merge-closeout-2026-11-23`
- `docs/v1-final-evidence-tracker-2026-11-24`
- `docs/v1-recovery-drill-procedure-2026-11-24`
- `feat/option-a-pdf-download-whatsapp-share`
- `feature/draft-memo-local-mvp-2026-11-19`
- `fix/ch3-category-tenant-integrity-2026-11-19`
- `integration/ifmvp-controlled-candidate-2026-11-11`
- `release/v1-readiness-package-2026-11-24`

The branch API showed these deletion candidates as unprotected. The two open draft PRs were unaffected: PR #55 remains `feature/browser-first-local-first-pwa-2026-11-24` → `delivery/dokantools-v1-2026-11-19`; PR #57 remains `docs/readme-section-order` → `main`. The protected default branch `main` was untouched.

## Current remote branches

| Branch | Verified remote tip |
|---|---|
| `corrective/a6-a4-print-controlled-2026-11-17` | `19dffdff5e5a37c092545f11069c11a10bd7d64f` |
| `delivery/dokantools-v1-2026-11-19` | `357a69690d43f640b2850f900bb871c79e8eda0a` |
| `docs/open-source-landing` | `6c4c84d126bbd951faf189bfc76254d5340d9c8b` |
| `docs/readme-section-order` | `3c6535c30e2aa315595026f3601486efe79488b2` |
| `feat/slip-format-and-logo` | `d33a5cce207e72addff4fd1e79a20f84022baf95` |
| `feature/browser-first-local-first-pwa-2026-11-24` | `0bcf14df0081e0722b173540413e07038f1182ec` |
| `fix/dt-batch-01-backup-integrity` | `992a1605bdf035278e8fe28298212d18ee2bf1e5` before this record commit |
| `governance/ch4-replacement-manifest-2026-11-11` | `0fb7f8130edbeb04813b33da4e01fc179be093fb` |
| `main` | `c37fa0489619853e1e8abc722364256f4ed6788e` |
| `qa/ch4-local-supabase-integration-2026-11-12` | `bb41352e044f3bea562963cc374aa521efa5e146` |

The deleted branch histories remain recoverable from the verified bundle and from their commits where those commits are shared with retained history. The five unique-history branches remain on GitHub.

## Home-laptop handoff

Use the existing DokanTools clone on the other laptop and fast-forward this branch from GitHub:

```powershell
Set-Location "$env:USERPROFILE\DokanTools"
git fetch origin
git switch fix/dt-batch-01-backup-integrity
git pull --ff-only origin fix/dt-batch-01-backup-integrity
git status --short --branch
```

If that laptop does not have a clone yet:

```powershell
Set-Location "$env:USERPROFILE"
git clone --branch fix/dt-batch-01-backup-integrity https://github.com/Hasnat26/DokanTools.git
```

## Recommended next engineering sequence

1. Independently reproduce/review the user-provided `DT-B01-QA-R4` loopback result (6/6 PASS) with synthetic fixtures from historical schema variants. Do not use production data.
2. Decide whether to adapt the logo and slip PDF only after independent R4 review. Do not port billing, VAT/BIN, Android or invoice-number policy without a product decision.
3. Re-run full exact-head CI on the selected current development SHA. Keep external preview, device sharing/printing and release readiness as distinct acceptance gates.
4. Keep the 10 remaining branch refs as listed above while PRs or unique-history work remain open. Revisit cleanup only after the owner reviews those remaining histories and PRs.

## Current Batch 01 checkpoint — M0 local readiness

Verified application/test checkpoint: `49cee3b5ca9582753544bc191d25f524c735f062`. The English-language checkpoint is `f30c2f1ffd7191e105423b37c0ced1559134180f`; the current PostgreSQL harness checkpoint is `49cee3b5ca9582753544bc191d25f524c735f062`.

- User-provided R4 loopback IndexedDB run: 6/6 PASS; not executed by Codex. See `qa/local-first-backup/EVIDENCE-QA-R4.md`.
- Codex-run PostgreSQL 16.16 disposable integration: IF-QA-007/008 and IF-QA-009 PASS. See `docs/engineering-history/INVOICE_POSTGRES_INTEGRATION_RUN_2026-12-17.md`.
- Exact-checkpoint local M0 results and limitations: `docs/engineering-history/M0_LOCAL_PREVIEW_READINESS_2026-12-17.md`.
- Hosted Cloudflare preview and interactive DEMO acceptance are not established by these local results. Invoice issuance remains OFF.
