export type NativeBridge = {
  Filesystem: { writeFile(options: { path: string; data: string; directory: unknown }): Promise<{ uri: string }> };
  Share: { share(options: { title?: string; text?: string; url?: string; dialogTitle?: string }): Promise<unknown> };
  Directory: Record<string, unknown>;
};
export function fileToBase64(file: File): Promise<string>;
export function savePdfNative(file: File, bridge: NativeBridge, directory?: "DOCUMENTS" | "CACHE"): Promise<{ saved: true; uri: string }>;
export function sharePdfNative(file: File, bridge: NativeBridge): Promise<{ shared: true } | { shared: false; reason: "cancelled" | "failed" }>;
export function getNativeBridge(): Promise<NativeBridge | null>;
