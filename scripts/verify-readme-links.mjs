import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
const references = new Set();
for (const match of readme.matchAll(/\]\(([^)]+)\)/g)) references.add(match[1].trim());
for (const match of readme.matchAll(/<(?:img|a)\b[^>]*\b(?:src|href)="([^"]+)"/gi)) references.add(match[1].trim());

const headings = new Set(
  [...readme.matchAll(/^#{1,6}\s+(.+)$/gm)].map(([, heading]) =>
    heading.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^\p{L}\p{N}_ -]/gu, "").trim().replace(/\s+/g, "-"),
  ),
);
const missing = [];
for (const reference of references) {
  if (/^(?:https?:|mailto:|data:)/i.test(reference)) continue;
  const decoded = decodeURIComponent(reference);
  const [filePart, anchor] = decoded.split("#", 2);
  if (!filePart) {
    if (anchor && !headings.has(anchor)) missing.push(`${reference} (missing heading)`);
    continue;
  }
  if (!fs.existsSync(path.resolve(root, filePart))) missing.push(`${reference} (missing file)`);
}

if (missing.length) {
  console.error(`README local link check failed (${missing.length}):\n${missing.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log(`README local link check passed (${references.size} references).`);
}
