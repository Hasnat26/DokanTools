export const LOGO_MAX_SIDE: number;
export const LOGO_MAX_BYTES: number;
export const LOGO_MAX_INPUT_BYTES: number;
export const LOGO_ATTEMPT_SIDES: number[];
export const LOGO_INPUT_TYPES: string[];
export const LOGO_MESSAGES_BN: Record<string, string>;
export function logoMessageBn(reason: string): string;
export function fitLogoSize(width: number, height: number, maxSide?: number): { width: number; height: number };
export function validateStoredLogo(dataUrl: unknown): { ok: boolean; reason?: string; width?: number; height?: number; bytes?: number };
export function normalizeLogoFile<I extends { width: number; height: number }>(
  file: { type: string; size: number },
  io: { decode: (file: never) => Promise<I>; render: (image: I, width: number, height: number) => Promise<string> },
): Promise<{ ok: true; dataUrl: string; width: number; height: number; bytes: number } | { ok: false; reason: string }>;
export function logoPlacement(naturalWidth: number, naturalHeight: number, contentWidth: number, options?: { targetHeight?: number; maxWidthRatio?: number }): { width: number; height: number };
export function sanitizeWorkspaceLogo<T extends object>(workspace: T): T;
