# Invoice PostgreSQL Integration Run — 2026-12-17

The full `npm.cmd run test:invoice:postgres` harness passed with exit code 0 on PostgreSQL 16.16.

- **IF-QA-007/008 — concurrent duplicate and distinct-request numbering:** 20 concurrent distinct requests received contiguous bill numbers 2–21. Two concurrent requests with the same idempotency key returned the same invoice; exactly one result was a replay and exactly one registry row existed.
- **IF-QA-009 — partial-write rollback:** an injected invoice-line insert failure rolled back the invoice header, idempotency claim, line/status/audit writes, and number allocation.
- Migration rollback assertions passed: invoice objects were removed while baseline tables and the memo RPC remained.

Local-run safeguards were exercised before SQL: the harness rejected a non-loopback URL, wrong port, wrong admin database, wrong target database, and PostgreSQL 17 version. The accepted run proved PostgreSQL 16, listener `127.0.0.1:55439`, the server PID, and an exact match between the connected server's data directory and the unique temporary cluster directory. The only database dropped/recreated was `dokantools_invoice_test`.

PostgreSQL 16.16 Windows binaries came from the ZIP linked by the official PostgreSQL Windows download page. The EDB-published SHA-256 matched: `0e826c1a89861d42ebd2cbbb39a98a6ee500e5a4777851b28649351813a9dd96`. The temporary server was stopped after the run, and its temporary cluster and downloaded/extracted files were removed. No installed service, other database, cloud host, or credential was used.
