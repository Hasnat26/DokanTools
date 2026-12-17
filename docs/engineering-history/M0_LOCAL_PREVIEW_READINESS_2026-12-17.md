# M0 Local Preview Readiness — 2026-12-17

**Repository:** `Hasnat26/DokanTools`

**Branch:** `fix/dt-batch-01-backup-integrity`

**Application checkpoint tested:** `49cee3b5ca9582753544bc191d25f524c735f062`

**Environment:** Windows PowerShell, Node.js 26.14.0, Next.js 15.5.28

## Local checks

| Command | Result |
|---|---|
| `npm.cmd run lint` | PASS, exit 0; 3 existing Next.js `<img>` warnings |
| `npm.cmd run typecheck` | PASS, exit 0 |
| `npm.cmd test` | 141 passed, 2 skipped, 1 failed; exit 1 because `pdfinfo` is unavailable in this environment (`spawnSync pdfinfo ENOENT`) |
| `npm.cmd run verify:sql` | PASS, exit 0; static SQL design checks only |
| `npm.cmd run perf` | PASS, exit 0; 20,000 rounds: memo totals 16.6 ms (1,204,522 ops/s), stock simulations 263.28 ms (75,965 ops/s), 160,000 movement rows, 5.7 MB final heap |
| `npm.cmd run build` | PASS, exit 0; static export generated 16 pages, with 3 existing `<img>` warnings |
| `npm.cmd run verify:preview -- http://127.0.0.1:41739` | PASS, exit 0; home, local invoice route, manifest, service worker and offline fallback returned HTTP 200 and passed content checks |
| `node scripts/verify-invoice-issue-disabled.mjs http://127.0.0.1:41739` | PASS, exit 0; static local invoice workspace has no issuance API and issuance remains OFF |

The two skipped Node tests are `IF-QA-007/008 concurrent duplicate and distinct-request numbering` and `IF-QA-009 partial-write rollback`. Their in-memory model oracles are explicitly marked as unable to prove database concurrency or transaction rollback; both actual PostgreSQL integration cases passed separately on the same application checkpoint using a verified disposable PostgreSQL 16.16 cluster. See `INVOICE_POSTGRES_INTEGRATION_RUN_2026-12-17.md`.

The A6 PDF geometry test could not run because this Codex environment has no `pdfinfo` executable in PATH or the checked WinGet locations. No package was installed. The user's prior PowerShell result is separate evidence and is not represented as this environment's test result.

## Readiness limits

The static build and loopback HTTP checks establish local repository/build readiness only. No Cloudflare, Supabase, Google, or hosted database service was contacted. No Cloudflare project connection, preview-branch setting, preview deployment, generated preview URL, or deployed SHA was verified. No interactive DEMO checklist was executed. Therefore hosted preview acceptance and M0 exit remain pending. Invoice issuance is OFF, and this note does not grant release acceptance.

The remaining account-side actions are to confirm the existing Cloudflare Pages project is connected to `Hasnat26/DokanTools`, enable this preview branch without changing the production branch, and provide the resulting preview URL and deployment SHA. Then execute and record the roadmap DEMO checklist with synthetic data.
