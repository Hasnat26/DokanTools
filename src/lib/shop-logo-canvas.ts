// Browser-only half of the logo pipeline (canvas decode/scale/encode). The decisions live in shop-logo.mjs.
import { normalizeLogoFile } from "./shop-logo.mjs";

type Decoded = { width: number; height: number; source: CanvasImageSource; release: () => void };

async function decode(file: File): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file); // honours EXIF orientation by default
    return { width: bitmap.width, height: bitmap.height, source: bitmap, release: () => bitmap.close() };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("DECODE_FAILED")); img.src = url; });
    return { width: img.naturalWidth, height: img.naturalHeight, source: img, release: () => {} };
  } finally { URL.revokeObjectURL(url); }
}

async function render(image: Decoded, width: number, height: number): Promise<string> {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("CANVAS_UNAVAILABLE");
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, width, height); // flatten transparency on white (thermal/mono friendly)
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image.source, 0, 0, width, height);
  return canvas.toDataURL("image/png");
}

/** Decode, scale (max 256 px), flatten on white, re-encode as PNG, enforce <= 64 KB. */
export async function normalizeLogoInBrowser(file: File) {
  const held: { image?: Decoded } = {};
  try {
    return await normalizeLogoFile(file, { decode: async f => (held.image = await decode(f as File)), render });
  } finally { held.image?.release(); }
}
