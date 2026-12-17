# DokanTools - Batch 01 Development Handover

Date: 2026-12-17
Status: Development checkpoint only
Release acceptance: NOT APPROVED
Verified application/test checkpoint: 49cee3b5ca9582753544bc191d25f524c735f062
Previous English-language checkpoint: f30c2f1ffd7191e105423b37c0ced1559134180f
Current stage: M0 controlled preview readiness — local verification recorded; hosted preview and DEMO acceptance remain pending.

## Repository and authority

Repository: Hasnat26/DokanTools

Original feature branch:
feature/browser-first-local-first-pwa-2026-11-24

Development checkpoint branch:
fix/dt-batch-01-backup-integrity

PM/PO-approved preservation base:
0bcf14df0081e0722b173540413e07038f1182ec

PM/PO authorized checkpoint commit, dedicated branch
push, sanitized handover documentation and remote
verification on 2026-12-17.

This authorization does not approve release,
merge, production deployment or database changes.

## Governance references

Read WORKER_SINGLE_SOURCE_OF_TRUTH.md first.
Then read PROJECT_SOURCE_OF_TRUTH.md.

Both must be read from the approved base.

Worker governance blob:
5714e127aad7a81d3e26da2ac2d77fe875927fdc

Project governance blob:
0a2534fd67ebf5d1c3094faf147cdfa4b2cb73a5

## Implemented changes

### DT-LF-001 - Backup workspace protection

Previously referred to as DT-001.

- Added incoming record ownership checks.
- Added cross-workspace collision protection.
- Applied protection to merge and replace modes.
- Added transaction abort and connection cleanup.
- Actual IndexedDB runtime verification remains pending.

### DT-LF-002 - Backup data validation

Previously referred to as DT-002.

- Added Product and Customer validation.
- Added Invoice draft status and total validation.
- Added duplicate record ID rejection.
- Added reserved workspace ID rejection.
- Added eight targeted regression tests.
- Historical backup compatibility has user-provided loopback browser evidence of 6/6 PASS; Codex did not perform that browser run, and independent reproduction remains pending.

## Verified local test evidence

Original baseline: 9 passed, 0 failed.

Batch 01 targeted unit tests:
17 passed, 0 failed, 0 skipped.

Reported duration: 122.39 ms.

Unit test exit code: 0.
Store syntax check exit code: 0.
Git diff check exit code: 0.

Command:
node --test tests/local-first-invoice.test.mjs

These results are historical local evidence from
the modified working tree before checkpoint creation.

They do not establish full CI or release acceptance.

## Outstanding engineering work

1. Real IndexedDB merge and replace regression tests.
2. Cross-workspace collision rejection verification.
3. Atomic rollback and unchanged-record verification.
4. Independent reproduction/review of the user-provided historical backup compatibility result.
5. DT-LF-003: Backup timestamp validation.
6. DT-LF-004: Shop profile timestamp consistency.
7. Consistent backup snapshot review.
8. Invoice empty placeholder line defect review.
9. Independent QA review.
10. Exact-head full CI acceptance.
11. Controlled Cloudflare preview acceptance.

Items 5 through 8 require appropriate scope approval
before further implementation.

## Architecture and product boundaries

- Browser-first and local-first invoice workflow.
- IndexedDB for local workspace data.
- Manual JSON and optional Google Drive backup.
- Google Drive is not real-time synchronization.
- A6 draft PDF only.
- Invoice issuance remains OFF.
- Legacy dashboard modules still depend on Supabase.
- No production data migration is authorized.

## Historical CI evidence

Run 258:
https://github.com/Hasnat26/DokanTools/actions/runs/45353746199

Historical accepted SHA:
2f180659df106c84f9c15c6dc0bbd8ec6cdace49

Historical result: 5/5 jobs passed.

Approved preservation base CI run:
https://github.com/Hasnat26/DokanTools/actions/runs/45546086324

Reported conclusion: cancelled.

Historical CI results do not establish acceptance
of this development checkpoint.

## Resume development

1. Fetch the checkpoint branch from GitHub.
2. Verify branch, commit identity and clean working tree.
3. Read both governance documents in required order.
4. Read this handover and existing migration roadmap.
5. Obtain authorization for the next engineering scope.
6. Complete outstanding runtime regression and QA gates.

Do not merge or deploy this checkpoint as a release.

## Restrictions

No direct main commits.
No force push.
No production database changes.
No invoice issuance activation.
No production deployment.
No secrets or real customer data in repository.
No paid infrastructure without explicit approval.

## Runtime regression checkpoint - 2026-12-17

Application checkpoint tested:
c5b9e2997cc715f4d90b8e58d047b89db6825995

Latest engineering evidence:

- Targeted unit tests: 17/17 PASS.
- IndexedDB readiness: 5/5 PASS.
- Runtime regression V1: 9/11.
- Corrected runtime regression V2: 11/11 PASS.
- No application source changes during runtime QA.

Reusable QA and evidence:
qa/local-first-backup/README.md

Next task:
Verify forced mid-write transaction rollback and
strengthen expected rejection-code assertions.

At this R2 checkpoint, independent QA, historical backup compatibility,
full CI and hosted acceptance were pending. Later R4 browser evidence is
recorded below with its user-provided provenance; independent reproduction,
full CI and hosted acceptance remain open.

## Portable development workflow

PM/PO requested preservation after each authorized
development batch, without waiting for laptop changes.

Preserve source, tests, sanitized evidence, decisions
and handover updates on the authorized GitHub branch.

Verify remote commit identity after each push.

Do not rely exclusively on local files or chat memory.
Do not treat preservation as release authorization.

## QA Revision 3 checkpoint - 2026-12-17

Task: DT-B01-QA-R3

PM/PO-approved task baseline:
f0eeb6732191ac7a20a1a84b8c361e36cd8aa2e7

Engineering verification:
- Targeted unit tests: 17/17 PASS.
- IndexedDB readiness: 5/5 PASS.
- Runtime regression R3: 13/13 PASS.
- Consolidated latest checks: 35/35 PASS.
- Repository-packaged QA server runtime verified.
- Forced transaction rollback verified in merge and replace.
- Persisted workspace profiles and all record stores preserved.
- Foreign workspace preserved.
- Successful retry verified.

Reusable QA:
qa/local-first-backup/rollback-v3.html

Baseline disposition:
qa/local-first-backup/BASELINE-QA-R3.md

Runtime evidence:
qa/local-first-backup/EVIDENCE-QA-R3.md

Reproduce:
node qa/local-first-backup/server.cjs

Use the displayed Rollback R3 URL.

Application source unchanged.

Outstanding:
- Historical backup compatibility: user-provided loopback browser run passed 6/6; independent reproduction remains pending.
- Independent QA review.
- Full exact-head CI acceptance.
- Hosted preview acceptance.
- Batch 02 scope approval.

Engineering regression passed.
Final release acceptance NOT GRANTED.

## M0 local verification and integration evidence — 2026-12-17

Application/test checkpoint: `49cee3b5ca9582753544bc191d25f524c735f062`.

- Historical backup compatibility R4: user-provided loopback IndexedDB browser run passed 6/6; Codex did not execute that browser run. Evidence: `qa/local-first-backup/EVIDENCE-QA-R4.md`. Independent reproduction remains outstanding.
- PostgreSQL invoice integration: IF-QA-007/008 concurrency/numbering and IF-QA-009 partial-write rollback passed on a verified disposable PostgreSQL 16.16 cluster. Evidence: `docs/engineering-history/INVOICE_POSTGRES_INTEGRATION_RUN_2026-12-17.md`.
- The English-language checkpoint is `f30c2f1ffd7191e105423b37c0ced1559134180f`; the current harness checkpoint is `49cee3b5ca9582753544bc191d25f524c735f062`.
- Local M0 command results and limits: `docs/engineering-history/M0_LOCAL_PREVIEW_READINESS_2026-12-17.md`.

These are local engineering checks only. Cloudflare account/project linkage, preview-branch activation, generated preview URL/deployment SHA, and the interactive DEMO checklist remain unverified. Invoice issuance remains OFF; release acceptance is not granted.
