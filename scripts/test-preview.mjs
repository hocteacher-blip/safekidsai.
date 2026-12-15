import { createServer } from "node:http";
import { once } from "node:events";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";

process.env.VERCEL="1";process.env.VERCEL_ENV="production";await import("./vercel-build.mjs");
const root="../.vercel/output/functions/api/preview.func/"
const {default:preview}=await import(root+"index.mjs")
const output=JSON.parse(readFileSync(".vercel/output/config.json","utf8"))
assert.equal(output.version,3)
assert.equal(output.routes[1].dest,"/api/preview?path=$1")

const headers = JSON.parse(readFileSync("vercel.json", "utf8")).headers[0]
  .headers;
const server = createServer((request, response) => {
  for (const { key, value } of headers) response.setHeader(key, value);
  request.query = {
    path: decodeURIComponent(
      new URL(request.url, "http://localhost").pathname.slice(1),
    ),
  };
  request.url="/api/preview?path="+encodeURIComponent(request.query.path);preview(request, response);
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  for (const path of [
    "/",
    "/tro-ly",
    "/models/lr.json",

    "/khoa-hoc",
  ]) {
    assert.equal((await fetch(base + path)).status, 200);
  }
  assert.equal((await fetch(base + "/.env")).status, 404);
  assert.equal((await fetch(base + "/src%2Fmain.tsx")).status, 404);
  assert.equal((await fetch(base + "/sw.js")).status, 200);
  assert.equal(
    (await fetch(base + "/")).headers.get("cache-control"),
    "private, no-store",
  );
  browser = await chromium.launch({
    executablePath: existsSync("/usr/bin/chromium")
      ? "/usr/bin/chromium"
      : process.platform==="win32"?process.env.PROGRAMFILES+"/Google/Chrome/Application/chrome.exe":undefined,
  });
  const page = await browser.newPage({
    viewport: { width: 360, height: 800 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/tro-ly");
  await page.locator(".prompts button").first().click();
  await page.getByText(/AI trên máy/).waitFor({ timeout: 6000 });
  await page.locator("summary").click();
  await page.locator(".lessonLink").click();
  await page.reload();
  await page.locator("details[open]").waitFor({ timeout: 6000 });
  await page.evaluate(async()=>{await navigator.serviceWorker.ready});assert.deepEqual(errors, []);
  process.env.VERCEL_ENV = "production";
  assert.equal((await fetch(base + "/")).status, 200);
  console.log(
    "PASS · Kiểm tra truy cập và trợ lý qua hàm Production trên localhost",
  );
} finally {
  await browser?.close();
  server.close();
}

