const { chromium } = require(process.argv[2]);
const origin = process.argv[3];
if (!origin || !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) {
  console.error("Provide an IPv4 loopback origin such as http://127.0.0.1:61870.");
  process.exit(2);
}

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--disable-gpu"] });
  try {
    for (const mode of ["v1-runtime", "v2-upgrade", "currency-runtime"]) {
      const context = await browser.newContext();
      const page = await context.newPage();
      page.on("console", message => { if (message.type() === "error") console.error("BROWSER_CONSOLE:", message.text()); });
      page.on("pageerror", error => console.error("BROWSER_PAGE_ERROR:", error.stack || error.message));
      try {
        const query = mode === "v2-upgrade" ? "?mode=v2-upgrade" : "";
        const path = mode === "currency-runtime" ? "/currency-runtime.html" : "/inventory-v3-runtime.html";
        await page.goto(origin + path + query, { waitUntil: "load" });
        await page.waitForFunction(() => document.documentElement.dataset.qaResult, { timeout: 60000 });
        const output = await page.locator("#result").textContent();
        console.log(output);
        const expected = mode === "v2-upgrade" ? "BATCH 02 V2 UPGRADE RUNTIME RESULT: PASS" : mode === "currency-runtime" ? "LOCAL CURRENCY INDEXEDDB RUNTIME RESULT: PASS" : "BATCH 02 LOCAL WORKFLOW BROWSER RUNTIME RESULT: PASS";
        if (!output.includes(expected)) process.exitCode = 1;
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error("PLAYWRIGHT_ERROR:", error.stack || error.message); process.exit(1); });
