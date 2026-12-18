# DT-B01-QA-R3 - Runtime Verification Evidence

Date: 2026-12-17

Repository: Hasnat26/DokanTools

Branch: fix/dt-batch-01-backup-integrity

Approved task baseline:
f0eeb6732191ac7a20a1a84b8c361e36cd8aa2e7

Application source checkpoint:
c5b9e2997cc715f4d90b8e58d047b89db6825995

## Authorization

PM/PO explicitly authorized remaining Batch 01 regression,
forced rollback, exact rejection-code assertions, synthetic
IndexedDB testing and GitHub checkpoint preservation.

See BASELINE-QA-R3.md for exact baseline identities.

## Execution environment

Office laptop desktop browser.
Node.js loopback-only QA server.
Synthetic IndexedDB data only.
No production data or cloud database connection.

Command:

node qa/local-first-backup/server.cjs

Browser action:
Open /rollback-v3.html and click
Run Regression and Rollback.

## Consolidated latest results

- Targeted Node.js unit tests: 17/17 PASS.
- IndexedDB readiness: 5/5 PASS.
- Runtime regression R3: 13/13 PASS.
- Latest consolidated checks: 35/35 PASS.

Repeated executions are not counted as new cases.

Historical V1 regression: 9/11.
Corrected V2 regression: 11/11.
Repository-packaged V2 regression: 11/11.
Repository-packaged readiness: 5/5.

## Runtime regression R3

PASS: RT-02 Valid restore and readback
PASS: RT-03 Merge timestamp protection
PASS: RT-04 Replace isolation

PASS: RT-05 products collision / merge
PASS: RT-05 products collision / replace
PASS: RT-06 customers collision / merge
PASS: RT-06 customers collision / replace
PASS: RT-07 invoices collision / merge
PASS: RT-07 invoices collision / replace

All six collision cases reported WORKSPACE_MISMATCH.

PASS: RT-08 Invalid backup rejection
Expected and reported INVALID_BACKUP_PRODUCT.

PASS: RT-09 Late collision preserves records
Expected and reported WORKSPACE_MISMATCH.

## Forced rollback - Merge

Successful writes before rollback:
workspace, invoices, products, customers

Injected request error: ConstraintError
Application rejection: LOCAL_DB_TRANSACTION_FAILED
Transaction aborted: true
Transaction committed: false
Workspace profiles preserved
All record stores preserved
Foreign workspace preserved
Successful retry verified

PASS: RT-10 Forced transaction rollback / merge

## Forced rollback - Replace

Successful writes before rollback:
workspace, invoices, products, customers

Injected request error: ConstraintError
Application rejection: LOCAL_DB_TRANSACTION_FAILED
Transaction aborted: true
Transaction committed: false
Workspace profiles preserved
All record stores preserved
Foreign workspace preserved
Successful retry verified

PASS: RT-10 Forced transaction rollback / replace

## Summary

Passed: 13
Failed: 0
Total: 13
Result: PASS

## Limitations and non-claims

Evidence is based on PM/PO-provided browser execution output.
Independent QA has not been completed.

Readiness, V2 and R3 were executed on the same loopback
origin. The harness used unique synthetic workspace IDs.
The origin was not proven completely empty before each run.

The injected failure tests a duplicate-key request error.
It does not establish behavior for every possible storage,
quota, browser shutdown or device failure.

The application-level rollback rejection was observed,
but its exact error message is not asserted by RT-10.

Historical backup compatibility remains pending.
Full exact-head CI acceptance remains pending.
Hosted preview acceptance remains pending.

Application source unchanged.
No production release, merge, deployment or pilot authorized.

## Artifact SHA-256 identities

rollback-v3.html: DEC5D02E402A1F58E2877F99E441686DEC303483A858BFB6E3D206148419DE89

server.cjs: CFC7D4F8E085D848ACEE2F90EC9C8C60BE9C14C1A6A43D24B6BE91992DC4232E
