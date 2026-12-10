// Synthetic test logo generator (no real brand marks): a PNG with a coloured ring and bars, built with node:zlib.
import { deflateSync, crc32 } from "node:zlib";
const chunk = (type, data) => { const t = Buffer.from(type), len = Buffer.alloc(4); len.writeUInt32BE(data.length); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])) >>> 0); return Buffer.concat([len, t, data, crc]); };
/** noise > 0 adds pseudo-random pixels so the PNG compresses badly (used to exceed 64 KB). */
export function syntheticLogoPng(width = 200, height = 100, { noise = 0 } = {}) {
  const raw = Buffer.alloc((width * 3 + 1) * height); let seed = 12345;
  for (let y = 0; y < height; y++) {
    raw[y * (width * 3 + 1)] = 0;
    for (let x = 0; x < width; x++) {
      const cx = x - width / 2, cy = y - height / 2, r = Math.hypot(cx / (width / 2), cy / (height / 2));
      let px = r < 0.9 && r > 0.7 ? [200, 30, 30] : (r < 0.5 && Math.abs(cy) < height / 10 ? [20, 60, 160] : [255, 255, 255]);
      if (noise) { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; px = [seed & 255, (seed >>> 8) & 255, (seed >>> 16) & 255]; }
      raw.set(px, y * (width * 3 + 1) + 1 + x * 3);
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
export const syntheticLogoDataUrl = (w, h, opts) => "data:image/png;base64," + syntheticLogoPng(w, h, opts).toString("base64");
