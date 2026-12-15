# Changelog

Notable changes to DokanTools. Newest first.

## Reliability foundation (pilot build)

Database migration: `supabase/migrations/20261019_reliability_foundation.sql`.

- Memo creation and stock deduction now use one database RPC transaction. A failed stock check rolls back the memo and stock movements together.
- Memo sales, stock creation, stock-count corrections, and customer ledger entries have stable request IDs to prevent a retry in the same draft/session from posting the same operation twice.
- Stock quantity changes go through an audited adjustment RPC; opening stock and sales create stock-movement records.
- Memo due is written to the customer due ledger in the same database transaction; a due-bearing memo requires a selected or newly identified customer. Customer payments cannot exceed the currently recorded ledger balance, and idempotent retries are resolved before that balance check.
- Audit events record memo creation, customer due/payment entries, inventory creation, stock adjustment and inventory metadata changes. Customer/shop deletion is blocked from the ordinary app so a casual delete cannot cascade away financial history.
- A stock item’s base unit cannot be changed in this pilot build and sale units must match the stock unit; implicit kg/pack/piece conversion is deliberately blocked until explicit conversion rules are implemented.
- Public sharing is opt-in at the shop level. Only explicitly published products appear in a narrow public view. Raw shop profiles, inventory rows, memo summaries, item catalog rows and customer due balances are not exposed anonymously.
- Fixed Free/Pro quotas and an unverified subscription price are removed from user-facing screens pending real infrastructure-cost measurement.
- A dependency-free deterministic domain test suite and CPU-only microbenchmark are included.
