# DokanTools — TypeScript Check Fixes

This package fixes three TypeScript errors observed on Windows.

1. `dashboard/baki/page.tsx`: `items_json` may be null/undefined; an `Array.isArray` guard checks it before rendering.
2. `dashboard/stock/page.tsx`: the Supabase RPC result `data` is narrowed to the expected result shape; the nullable result is checked before using `result_stock_id`.

## Verification

Source code was changed in this package. Before the ZIP was created, domain tests (`npm run test`) and the SQL source check (`npm run verify:sql`) were run. These checks must not be described as passing until there is evidence for a full `tsc --noEmit`, Next.js build, and live Supabase/PostgreSQL integration test.

## Next steps on Windows

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test
npm.cmd run verify:sql
npm.cmd run build
```
