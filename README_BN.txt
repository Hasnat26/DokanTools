DokanTools Tailwind Fix

Problem:
The build could not resolve the `focus:ring-brand-100` class because the Tailwind configuration did not define the brand 100 shade.

Application:
1. Extract this ZIP using Extract All.
2. Copy the included `tailwind.config.ts` to your project root:
   C:\Users\BDABHAS\Downloads\DokanTools_Full_Restart_2026-10-19\dokantools\tailwind.config.ts
3. If prompted to replace the file, choose Yes. Do not delete `src`, `package.json`, `package-lock.json`, `.env.local`, or `node_modules`.
4. From the project root, run this in PowerShell:
   `npm.cmd run build`

This patch only adds the brand 100 color to the Tailwind palette. It does not change any live database or other files.
