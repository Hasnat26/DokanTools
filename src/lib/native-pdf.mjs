// Native (Capacitor/Android) PDF save + share. Used ONLY when Capacitor.isNativePlatform() is true.
// Plugins are injected so the logic is unit-testable under node without a device.
export async function fileToBase64(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  return btoa(binary);
}

function safeName(name) {
  const cleaned = String(name || "").replace(/[^A-Za-z0-9._-]/g, "_");
  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : (cleaned || "DokanTools") + ".pdf";
}

// bridge = { Filesystem, Share, Directory }
export async function savePdfNative(file, bridge, directory = "DOCUMENTS") {
  const data = await fileToBase64(file);
  const written = await bridge.Filesystem.writeFile({ path: safeName(file.name), data, directory: bridge.Directory[directory] });
  return { saved: true, uri: written.uri };
}

export async function sharePdfNative(file, bridge) {
  try {
    const { uri } = await savePdfNative(file, bridge, "CACHE");
    await bridge.Share.share({ title: "DokanTools Bill", text: "Bill / Memo PDF", url: uri, dialogTitle: "Share PDF" });
    return { shared: true };
  } catch (error) {
    const message = String((error && error.message) || "");
    if (error && (error.name === "AbortError" || /cancel/i.test(message))) return { shared: false, reason: "cancelled" };
    return { shared: false, reason: "failed" };
  }
}

// Returns the bridge on a native shell, or null on the web (caller then uses the existing web path).
export async function getNativeBridge() {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform()) return null;
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import("@capacitor/filesystem"), import("@capacitor/share")]);
    return { Filesystem, Share, Directory };
  } catch {
    return null;
  }
}
