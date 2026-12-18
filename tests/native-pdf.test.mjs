import test from "node:test";
import assert from "node:assert/strict";
import { fileToBase64, savePdfNative, sharePdfNative, getNativeBridge } from "../src/lib/native-pdf.mjs";

const Directory = { DOCUMENTS: "DOCUMENTS", CACHE: "CACHE" };
const pdf = () => new File(["%PDF-1.4 test"], "DokanTools Bill/1.pdf", { type: "application/pdf" });
function makeBridge({ shareImpl } = {}) {
  const calls = { write: [], share: [] };
  return {
    calls,
    Directory,
    Filesystem: { writeFile: async o => { calls.write.push(o); return { uri: "file:///cache/" + o.path }; } },
    Share: { share: async o => { calls.share.push(o); if (shareImpl) return shareImpl(o); } },
  };
}

test("fileToBase64 round-trips the PDF bytes", async () => {
  const b64 = await fileToBase64(pdf());
  assert.equal(Buffer.from(b64, "base64").toString(), "%PDF-1.4 test");
});

test("savePdfNative writes sanitised name to Documents", async () => {
  const bridge = makeBridge();
  const r = await savePdfNative(pdf(), bridge);
  assert.equal(r.saved, true);
  assert.equal(bridge.calls.write[0].path, "DokanTools_Bill_1.pdf");
  assert.equal(bridge.calls.write[0].directory, "DOCUMENTS");
});

test("sharePdfNative writes to cache then shares the file uri", async () => {
  const bridge = makeBridge();
  assert.deepEqual(await sharePdfNative(pdf(), bridge), { shared: true });
  assert.equal(bridge.calls.write[0].directory, "CACHE");
  assert.equal(bridge.calls.share[0].url, "file:///cache/DokanTools_Bill_1.pdf");
});

test("sharePdfNative maps cancel and failure", async () => {
  assert.deepEqual(await sharePdfNative(pdf(), makeBridge({ shareImpl: () => { throw new Error("Share canceled"); } })), { shared: false, reason: "cancelled" });
  assert.deepEqual(await sharePdfNative(pdf(), makeBridge({ shareImpl: () => { throw new Error("boom"); } })), { shared: false, reason: "failed" });
  const bad = makeBridge(); bad.Filesystem.writeFile = async () => { throw new Error("disk"); };
  assert.deepEqual(await sharePdfNative(pdf(), bad), { shared: false, reason: "failed" });
});

test("getNativeBridge returns null off-device (web behaviour unchanged)", async () => {
  assert.equal(await getNativeBridge(), null);
});
