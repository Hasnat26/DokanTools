const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const files = {
    "/": "index.html",
    "/index.html": "index.html",
    "/readiness.html": "readiness.html",
    "/rollback-v3.html": "rollback-v3.html",
    "/historical-compatibility.html": "historical-compatibility.html",
    "/local-first-store.mjs":
        "../../src/lib/local-first-store.mjs",
    "/local-first-invoice.mjs":
        "../../src/lib/local-first-invoice.mjs",
    "/local-inventory-domain.mjs":
        "../../src/lib/local-inventory-domain.mjs",
    "/local-currency.mjs":
        "../../src/lib/local-currency.mjs",
    "/invoice-issuance-guard.mjs":
        "../../src/lib/invoice-issuance-guard.mjs",
    "/inventory-v2-runtime.html":
        "inventory-v2-runtime.html",
    "/inventory-v3-runtime.html":
        "inventory-v3-runtime.html",
    "/currency-runtime.html":
        "currency-runtime.html",
    "/historical-backup-fixtures.mjs":
        "../../tests/fixtures/historical-backup-fixtures.mjs"
};

const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, "http://127.0.0.1").pathname;
    const file = files[pathname];

    if (req.method !== "GET" || !file) {
        res.writeHead(404);
        return res.end("Not found");
    }

    const type = file.endsWith(".mjs")
        ? "text/javascript"
        : "text/html";

    res.writeHead(200, {
        "Content-Type": type + "; charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy":
            "default-src 'self'; " +
            "script-src 'self' 'unsafe-inline'; " +
            "style-src 'self' 'unsafe-inline'; " +
            "connect-src 'self'"
    });

    res.end(fs.readFileSync(
        path.join(__dirname, file)
    ));
});

server.listen(0, "127.0.0.1", () => {
    const base = "http://127.0.0.1:" +
        server.address().port;

    console.log("Regression: " + base + "/");
    console.log("Readiness: " + base + "/readiness.html");
    console.log("Rollback R3: " + base + "/rollback-v3.html");
    console.log("Historical R4: " + base + "/historical-compatibility.html");
    console.log("Use a fresh server origin for each test.");
    console.log("Press Ctrl+C to stop.");
});
