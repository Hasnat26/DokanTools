# DT-HIST-01 — preliminary engineering intelligence

Source checkpoint `2a1ca9770c65c0f3a3c56b0ba835add0d9272e19`; worker blob `5714e127aad7a81d3e26da2ac2d77fe875927fdc`; project blob `0a2534fd67ebf5d1c3094faf147cdfa4b2cb73a5`.

Scope: historical recovery and documentation only. No source changes, execution tests, merge, deployment or deletion. Uploaded bundle hash verified; all 18 manifest tips matched. Git fsck reported an unborn HEAD and a dangling recovery commit, not corruption. GitHub remains authority. Task-specific documentation base/stack disposition required before remote publication.

## Evidence and lessons
- `docs/MIGRATION-EXECUTION-STATUS.md` at checkpoint: Runs 232/236 locator ambiguity before offline assertions; Run 240 stale QR expectation and offline reopen test correction; Run 244 dependency bootstrap failure; Run 258 5/5 at `2f180659df106c84f9c15c6dc0bbd8ec6cdace49`, not current head. Distinguish test defects from product defects and infrastructure failures.
- `docs/V1-RELEASE-READINESS-TRACKER.md`: Runs 199/205 5/5 historical CI; hosted target, physical acceptance and release remain separate gates.
- `qa/local-first-backup/EVIDENCE-QA-R3.md`: synthetic rollback evidence, not production acceptance.
- `docs/decisions/ADR-0001-product-direction.md` at `d33a5cce207e72addff4fd1e79a20f84022baf95` is PROPOSED, not approved product policy. English-only billing and Android direction require disposition.

## Critical compatibility finding
`src/lib/local-first-store.mjs` at current checkpoint uses DB version 1; slip branch uses version 3 and meta store. Its restore merge/replace writes remapped IDs without current ownership preflight; direct merge risks reintroducing cross-workspace overwrite. Both export schemaVersion 1 despite additional fields. Design explicit migration, counter semantics, backup validation and downgrade policy before adaptation. No runtime compatibility claim.

## Cleanup
Keep main, current fix, feature PWA, delivery and README PR branch. Eight ancestor branches are candidates only after dependency/protection review and explicit deletion disposition. Five other divergent branches require unique-content review and durable archive before deletion. No deletion authorized here.

## Next
Complete semantic source review of divergent branches, historical fixture R4, then integrity stabilization; adapt logo/slip renderer separately; defer Android and billing policy until approval. Inventory is exhaustive for branch tips and path deltas, not a line-by-line review of every historical commit.
