// Pure helpers for the local workspace record: schema migration (v3 adds logo + paper size) and restore merging.
import { sanitizeWorkspaceLogo } from "./shop-logo.mjs";
import { DEFAULT_PAPER, normalizePaper } from "./invoice-slip-pdf.mjs";

export const WORKSPACE_SETTINGS_VERSION = 3;

/**
 * Adds the v3 settings to a workspace record without touching any other field: `paper_size` (default 80 mm slip),
 * `logo_data_url` kept only when it is a valid stored logo. Idempotent. Returns the same object when nothing changes.
 */
export function migrateWorkspace(workspace) {
  if (!workspace || typeof workspace !== "object") return workspace;
  const cleaned = sanitizeWorkspaceLogo(workspace);
  const paper = normalizePaper(workspace.paper_size ?? DEFAULT_PAPER);
  if (cleaned === workspace && workspace.paper_size === paper && workspace.settings_version === WORKSPACE_SETTINGS_VERSION) return workspace;
  return { ...cleaned, paper_size: paper, settings_version: WORKSPACE_SETTINGS_VERSION };
}

/**
 * The workspace record to store after a restore. The imported record wins (it is the backup), but a backup made before
 * v3 (no logo / paper size) must not wipe the logo or paper default already on this device in merge mode.
 */
export function workspaceFromBackup(imported, existing, activeId, mode) {
  const next = migrateWorkspace({ ...imported, id: activeId });
  if (mode !== "merge" || !existing) return next;
  const fill = {};
  if (!next.logo_data_url && existing.logo_data_url) fill.logo_data_url = existing.logo_data_url;
  if (imported.paper_size === undefined && existing.paper_size) fill.paper_size = normalizePaper(existing.paper_size);
  return migrateWorkspace({ ...next, ...fill });
}
