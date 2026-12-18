# DokanTools — Getting Started (Windows)

This ZIP contains the **complete project**, not a patch ZIP. You do not need to merge a separate patch or old files.

## 1. Extract

1. Right-click the ZIP, choose **Extract All...**, then select **Extract**.
2. Open the `dokantools` folder inside the extracted directory.
3. It should contain `package.json`, `README.md`, `src`, `supabase`, `tests`, and `scripts`.
4. Click the `dokantools` folder's address bar, type `powershell`, and press Enter to open PowerShell there. Alternatively, right-click an empty area in that folder and choose **Open in Terminal**.

## 2. Check versions

```powershell
node --version
npm.cmd --version
```

Node.js 20 or later is required. If PowerShell blocks `npm.ps1`, use **`npm.cmd`** instead of `npm`. There is no need to change the execution policy.

## 3. Install packages

```powershell
npm.cmd install
```

Internet access is required for the first package installation. Note any vulnerability summary; do not run `npm audit fix --force`. `package-lock.json` will be created during installation.

## 4. Run checks one at a time

Start with lint:

```powershell
npm.cmd run lint
```

Then TypeScript:

```powershell
npm.cmd run typecheck
```

Then domain tests and static SQL checks:

```powershell
npm.cmd run test
npm.cmd run verify:sql
npm.cmd run perf
```

If each succeeds individually, run the production build:

```powershell
npm.cmd run build
```

`npm.cmd run verify` runs all checks together. Running them step by step the first time makes it easier to identify which stage fails. Save the complete output from the first failing command.

## 5. Before running the app

- Copy `.env.local.example` to `.env.local` and provide the Supabase URL and **public anon key**. Database-backed features will not work if the placeholders remain.
- Run Supabase SQL only in a **new/test staging project**, after checking migration history. Do not blindly rerun `schema.sql` on an existing database.
- Never put the `service_role` key in a `NEXT_PUBLIC_...` variable or browser code.
- Before recording real financial data for the same shop, use two separate test shops to check RLS, duplicate retries, insufficient-stock rollback, due/payment, and backup/restore.

## Pilot status

This is a reliability-foundation/pilot-preparation build; it is not production-ready. There is no evidence yet that the full offline transaction queue and sync conflict resolution, complete purchase/cash/payment ledger, live PostgreSQL/Supabase integration, browser end-to-end tests, or staging load/concurrency tests are complete. Do not treat a local microbenchmark as production throughput.
