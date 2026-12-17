# Batch 01 - Runtime Regression Evidence

Date: 2026-12-17

Tested application checkpoint:
c5b9e2997cc715f4d90b8e58d047b89db6825995

## Scope and environment

PM/PO authorized isolated synthetic IndexedDB testing,
regression scripts and GitHub checkpoint preservation.

Tests executed in a desktop browser using a loopback-only
Node.js HTTP server and synthetic data.

No production database or cloud connection.
No new npm dependency installed.

## Test results

- Historical targeted Node.js unit tests: 17/17 PASS.
- Browser IndexedDB readiness: 5/5 PASS.
- Initial runtime regression V1: 9/11.
- Corrected runtime regression V2: 11/11 PASS.

The latest results total 33 passed checks across
three test groups. They are not full CI acceptance.

## Initial failures and correction

V1 failed valid restore readback and replace comparison.

The original comparison used JSON.stringify directly.
V2 recursively sorts object property keys before
comparison, preserving array order and field values.

Both previously failed tests passed after this correction.
No application source code was changed.

This supports a test-comparison defect rather than
an application data mismatch in the tested cases.

## Runtime V2 evidence

PASS: RT-02 Valid restore and readback
PASS: RT-03 Merge timestamp protection
PASS: RT-04 Replace isolation

PASS: RT-05 products collision / merge
PASS: RT-05 products collision / replace
PASS: RT-06 customers collision / merge
PASS: RT-06 customers collision / replace
PASS: RT-07 invoices collision / merge
PASS: RT-07 invoices collision / replace

All six collision attempts reported WORKSPACE_MISMATCH.

PASS: RT-08 Invalid backup rejection
Reported INVALID_BACKUP_PRODUCT.

PASS: RT-09 Late collision preserves records
Reported WORKSPACE_MISMATCH.

Passed: 11
Failed: 0
Total: 11
Result: PASS

## Reproduce

From the repository root:

node qa/local-first-backup/server.cjs

Open the displayed loopback URL in a browser.
Click Run Full Regression.

Restart the server before running a different test
to obtain a fresh test origin.

The packaged server references repository source files
rather than retaining duplicate application modules.

The packaged server itself has not yet been runtime tested.

The displayed checkpoint in the HTML is the historical
tested application checkpoint, not a dynamic HEAD check.
Verify the application revision before reproducing evidence.

## Outstanding gates

- Exact error-code assertions in the reusable harness.
- Forced mid-write transaction failure and rollback.
- Historical backup compatibility acceptance.
- Independent QA.
- Full exact-head CI acceptance.
- Controlled hosted preview acceptance.

Release acceptance: NOT APPROVED.

This report records user-provided execution evidence.
No production release, merge or deployment is authorized.
