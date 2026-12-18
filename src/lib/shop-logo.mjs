// Shop logo rules shared by the UI (canvas normalisation), the store (migration/restore) and the PDF (placement).
// Everything here is pure and node-testable; the canvas/DOM part lives in shop-logo-canvas.ts.
//
// Stored form: a PNG data URL, longest side <= 256 px, transparency flattened on white, <= 64 KB.
import { validateShopLogoFile } from "./shop-branding.mjs";

export const LOGO_MAX_SIDE = 256;
export const LOGO_MAX_BYTES = 64 * 1024;
export const LOGO_MAX_INPUT_BYTES = 12 * 1024 * 1024; // raw phone photo / export before scaling
export const LOGO_ATTEMPT_SIDES = [256, 192, 128];     // first attempt is the spec size; smaller only if 64 KB is exceeded
export const LOGO_INPUT_TYPES = ["image/png", "image/jpeg", "image/webp"];
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

// Shopkeeper-facing (Bangla) messages for every rejection reason.
export const LOGO_MESSAGES_BN = {
  UNSUPPORTED_TYPE: "শুধু PNG, JPEG বা WebP ছবি দেওয়া যাবে।",
  INPUT_TOO_LARGE: "ছবির ফাইল খুব বড় (সর্বোচ্চ ১২ MB)। ছোট ছবি বেছে নিন।",
  DECODE_FAILED: "ছবিটি পড়া যায়নি। অন্য একটি ছবি বেছে নিন।",
  TOO_SMALL: "ছবিটি খুব ছোট। কমপক্ষে ৩২×৩২ পিক্সেলের লোগো দিন।",
  TOO_LARGE_AFTER_SCALING: "ছবিটি ছোট করার পরও ৬৪ KB-এর বেশি থাকছে। সহজ ডিজাইনের (কম রঙের) লোগো দিন।",
  INVALID_STORED_LOGO: "সংরক্ষিত লোগোটি সঠিক নয়। আবার আপলোড করুন।",
  CANVAS_UNAVAILABLE: "এই ডিভাইসে ছবি প্রক্রিয়া করা যাচ্ছে না।",
};
export const logoMessageBn = reason => LOGO_MESSAGES_BN[reason] || "লোগো যোগ করা যায়নি।";

/** Scale down (never up) so the longest side is <= maxSide, keeping the aspect ratio. */
export function fitLogoSize(width, height, maxSide = LOGO_MAX_SIDE) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error("INVALID_LOGO_SIZE");
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function dataUrlBytes(dataUrl) {
  const m = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(dataUrl ?? ""));
  if (!m) return null;
  let bin;
  try { bin = atob(m[1]); } catch { return null; }
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/** Validates a stored logo data URL: PNG, <= 64 KB, IHDR size within the validateShopLogoFile limits and <= 256 px. */
export function validateStoredLogo(dataUrl) {
  const bytes = dataUrlBytes(dataUrl);
  if (!bytes || bytes.length < 33 || PNG_SIGNATURE.some((b, i) => bytes[i] !== b)) return { ok: false, reason: "INVALID_STORED_LOGO" };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunkType = String.fromCharCode(...bytes.slice(12, 16));
  if (chunkType !== "IHDR") return { ok: false, reason: "INVALID_STORED_LOGO" };
  const width = view.getUint32(16), height = view.getUint32(20);
  if (bytes.length > LOGO_MAX_BYTES) return { ok: false, reason: "TOO_LARGE_AFTER_SCALING", width, height, bytes: bytes.length };
  if (width > LOGO_MAX_SIDE || height > LOGO_MAX_SIDE) return { ok: false, reason: "INVALID_STORED_LOGO", width, height, bytes: bytes.length };
  // Reuse the existing limits (type, <= 64 KB, 32..512 px).
  if (validateShopLogoFile({ type: "image/png", size: bytes.length, width, height })) return { ok: false, reason: "TOO_SMALL", width, height, bytes: bytes.length };
  return { ok: true, width, height, bytes: bytes.length };
}

/**
 * Normalises an uploaded file. `decode(file)` -> { width, height } and `render(image, w, h)` -> PNG data URL are
 * injected (canvas in the browser, stubs in tests). Returns { ok, dataUrl, width, height, bytes } or { ok:false, reason }.
 */
export async function normalizeLogoFile(file, { decode, render }) {
  if (!file || !LOGO_INPUT_TYPES.includes(String(file.type).toLowerCase())) return { ok: false, reason: "UNSUPPORTED_TYPE" };
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > LOGO_MAX_INPUT_BYTES) return { ok: false, reason: "INPUT_TOO_LARGE" };
  let image;
  try { image = await decode(file); } catch { return { ok: false, reason: "DECODE_FAILED" }; }
  if (!image || !(image.width > 0) || !(image.height > 0)) return { ok: false, reason: "DECODE_FAILED" };
  let last = { ok: false, reason: "TOO_LARGE_AFTER_SCALING" };
  for (const side of LOGO_ATTEMPT_SIDES) {
    const { width, height } = fitLogoSize(image.width, image.height, side);
    let dataUrl;
    try { dataUrl = await render(image, width, height); } catch { return { ok: false, reason: "CANVAS_UNAVAILABLE" }; }
    const check = validateStoredLogo(dataUrl);
    if (check.ok) return { ok: true, dataUrl, width: check.width, height: check.height, bytes: check.bytes };
    last = { ok: false, reason: check.reason };
    if (check.reason === "TOO_SMALL" || check.reason === "INVALID_STORED_LOGO") break; // retrying smaller cannot help
  }
  return last;
}

/**
 * Printed size in mm: target height 14 mm (12-16 mm band), width capped at 50% of the content width, aspect ratio
 * preserved (never stretched). A very wide logo is reduced by the width cap rather than cropped or distorted.
 */
export function logoPlacement(naturalWidth, naturalHeight, contentWidth, { targetHeight = 14, maxWidthRatio = 0.5 } = {}) {
  if (!(naturalWidth > 0) || !(naturalHeight > 0) || !(contentWidth > 0)) throw new Error("INVALID_LOGO_SIZE");
  const ratio = naturalWidth / naturalHeight;
  let h = targetHeight, w = h * ratio;
  const maxW = contentWidth * maxWidthRatio;
  if (w > maxW) { w = maxW; h = w / ratio; }
  return { width: w, height: h };
}

/** Drops an empty/invalid/oversized logo from a workspace-shaped record (read + restore); keeps every other field. */
export function sanitizeWorkspaceLogo(workspace) {
  if (!workspace || typeof workspace !== "object" || !("logo_data_url" in workspace)) return workspace;
  if (workspace.logo_data_url && validateStoredLogo(workspace.logo_data_url).ok) return workspace;
  const rest = { ...workspace };
  delete rest.logo_data_url;
  return rest;
}
