import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
const packages = Object.entries(lock.packages)
  .filter(([location]) => location.startsWith("node_modules/"))
  .map(([location, entry]) => ({
    location,
    name: location.slice(location.lastIndexOf("node_modules/") + "node_modules/".length),
    version: entry.version ?? "unknown",
    license: typeof entry.license === "string" ? entry.license : "UNKNOWN — no expression in lockfile",
    scope: entry.dev ? "Development" : entry.optional ? "Optional" : "Production/runtime",
  }))
  .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));

const expressionCounts = new Map();
for (const pkg of packages) expressionCounts.set(pkg.license, (expressionCounts.get(pkg.license) ?? 0) + 1);

const lines = [
  "# Third-party license inventory",
  "",
  `Generated from \`package-lock.json\` (lockfile v${lock.lockfileVersion}) on ${new Date().toISOString().slice(0, 10)} by \`scripts/generate-third-party-licenses.mjs\`. It lists ${packages.length} locked npm package entries, including nested and optional packages. Re-run the generator after dependency changes.`,
  "",
  "> This inventory records license expressions declared in npm lockfile package metadata. It is an attribution aid, not legal advice. Review package-distributed LICENSE/NOTICE files when redistributing bundles, especially for the LGPL, MPL, Creative Commons, Blue Oak, and compound-license entries. Do not remove applicable notices.",
  "",
  "## First-party bundled assets",
  "",
  "The repository's `public/` icons, offline page, and DokanTools screenshots/design assets are project-authored interface assets. No separately licensed third-party font or image bundle was identified in those asset directories or the application stylesheet. The product source is covered by the root [MIT License](../LICENSE). If a future build adds externally sourced fonts, images, or copied code, record its origin and license here before bundling.",
  "",
  "## License expressions found in the lockfile",
  "",
  "| SPDX expression / lockfile value | Package entries |",
  "|---|---:|",
];

for (const [license, count] of [...expressionCounts].sort(([a], [b]) => a.localeCompare(b))) {
  lines.push(`| \`${license.replaceAll("|", "\\|")}\` | ${count} |`);
}

const unknownCount = packages.filter((pkg) => pkg.license.startsWith("UNKNOWN")).length;
lines.push(
  "",
  `**Unknown lockfile license expressions:** ${unknownCount}. ${unknownCount === 0 ? "Every locked package entry declares a license value in the lockfile; this does not replace checking the package's actual license and notices." : "Resolve each UNKNOWN entry before redistribution."}`,
  "",
  "## Locked packages",
  "",
  "Scope is based on lockfile installation flags: development-only, optional, or production/runtime. Optional packages may also be development tooling. Package links open the corresponding npm metadata page; use each package's distributed license and notice files for the complete terms.",
  "",
  "| Package | Version | Lockfile license expression | Scope |",
  "|---|---:|---|---|",
);

for (const pkg of packages) {
  const urlName = encodeURIComponent(pkg.name).replaceAll("%2F", "%2f");
  const url = `https://www.npmjs.com/package/${urlName}`;
  lines.push(`| [\`${pkg.name}\`](${url}) | ${pkg.version} | \`${pkg.license.replaceAll("|", "\\|")}\` | ${pkg.scope} |`);
}

lines.push("");
const output = path.join(root, "docs", "THIRD_PARTY_LICENSES.md");
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, lines.join("\n"), "utf8");
console.log(`Wrote ${path.relative(root, output)} for ${packages.length} package entries (${unknownCount} unknown license expressions).`);
