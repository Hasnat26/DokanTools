# Lint and Code Quality Fixes — 2026-10-19

The complete source/configuration changes below are already included in this ZIP; do not apply a separate patch.

- Added explicit TypeScript types to the Dashboard, Baki, Memo, Stock, and public shop pages; removed `any`.
- Read `catch` errors after checking them as `unknown`.
- Stabilized `useCallback` and `useEffect` dependencies on Dashboard/Baki/Memo/Stock pages.
- Made Dashboard dynamic form-field access type-safe and removed unused code.
- Replaced `<img>` with `next/image`, retaining `unoptimized` where needed for data URL compatibility.
- The `lint` script uses the ESLint CLI instead of deprecated Next.js `next lint`.
- Added `typecheck` and `verify` scripts.

This document does not claim these changes passed package-backed lint or a Next build. Confirm by running `npm.cmd run lint`, then `npm.cmd run typecheck` and `npm.cmd run build`.
