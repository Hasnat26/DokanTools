# DT-B01-QA-R3 - Task-specific baseline

Date: 2026-12-17

Repository: Hasnat26/DokanTools

Branch: fix/dt-batch-01-backup-integrity

Approved task baseline: f0eeb6732191ac7a20a1a84b8c361e36cd8aa2e7

PM/PO explicitly authorized this checkpoint for remaining
Batch 01 regression testing, forced transaction rollback,
exact rejection-code assertions, synthetic IndexedDB
testing, baseline documentation and checkpoint preservation.

This is a task-specific engineering QA disposition.
It does not establish a general product or release baseline.

## Exact baseline blob identities

WORKER_SINGLE_SOURCE_OF_TRUTH.md : 5714e127aad7a81d3e26da2ac2d77fe875927fdc
PROJECT_SOURCE_OF_TRUTH.md : 0a2534fd67ebf5d1c3094faf147cdfa4b2cb73a5
src/lib/local-first-store.mjs : 6884127bda23f300ab6a371ce2c9b2d7e302dae7
src/lib/local-first-invoice.mjs : 063d75a0e0928d4a8bdd0b4cda37e85b18b8d00c
qa/local-first-backup/index.html : eda9f934ec1b66710f8b39cfeacb48c356e24dce
qa/local-first-backup/server.cjs : 356ceeca1af54a78531e7428222ad733b4f5646a

## Exclusions

No application feature changes.
No production data or production database operations.
No merge, deployment or pilot.
No independent QA acceptance claimed.

## Test method

Use a loopback-only browser QA harness.
Inject a duplicate-key IndexedDB request failure in the
synthetic restore transaction after earlier writes.

Verify ConstraintError, transaction abort, persisted
database equality and successful retry.

Execution evidence: 13/13 PASS. See EVIDENCE-QA-R3.md.
