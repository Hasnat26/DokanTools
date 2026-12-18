# Branch consolidation

The integration combines the histories of all nine branches present at the
start of consolidation. Delivery and browser-first branches were already
ancestors of the development branch. The remaining branches were merged with
the current local-first implementation preferred for conflicting files.

The shop-level currency migration, public profile currency and account-backed
currency formatting are retained alongside local-first workspace currency.
The existing root governance files remain authoritative. The current English
landing page and design package are retained.

The older slip branch predates the current IndexedDB schema and draft-only
invoice boundary. Its standalone PDF, logo and native-sharing helpers and
Android project remain in the tree. Its older invoice-numbering, billing and
browser integration tests are preserved under `qa/historical-slip` for
reference. They are not evidence that those workflows are enabled in the
current application. The original implementation is available at
`d33a5cce207e72addff4fd1e79a20f84022baf95`.
