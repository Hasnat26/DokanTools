# Historical slip workflow tests

These tests belong to the older slip-format-and-logo implementation at commit
`d33a5cce207e72addff4fd1e79a20f84022baf95`. They are retained as reference.
Run them from a checkout of that commit with its own dependencies. They assert
the older invoice-numbering and IndexedDB contracts, which conflict with the
current draft-only, currency-aware workflow. The standalone slip and logo
helpers remain available for a future reviewed integration.
