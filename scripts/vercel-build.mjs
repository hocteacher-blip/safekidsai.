import { mkdirSync, writeFileSync, readdirSync } from "node:fs";
import { build } from "vite";
import assert from "node:assert/strict";
await build({configLoader:"native",mode:"vercel"});await import("../cache.mjs");
import {
  existsSync,
  rmSync,
  cpSync,
  copyFileSync,
  readFileSync,
} from "node:fs";
const root = ".vercel/output",
  fn = root + "/functions/api/preview.func";
const cfg = JSON.parse(readFileSync("vercel.json", "utf8"));
const headers = Object.fromEntries(
  cfg.headers[0].headers.map(({ key, value }) => [key, value]),
);
if (existsSync(fn)) rmSync(fn, { recursive: true, force: true });
mkdirSync(fn + "/api", { recursive: true });
mkdirSync(root + "/static", { recursive: true });
assert.deepEqual(
  readdirSync(root + "/static"),
  [],
  "Preview must not expose static files",
);
{
  copyFileSync("honor.js",fn+"/honor.js");copyFileSync("api/preview.js", fn + "/api/preview.js");
  copyFileSync("analytics-server.js", fn + "/analytics-server.js");
  cpSync("dist", fn + "/private-web", { recursive: true });
  copyFileSync("scripts/preview-entry.mjs", fn + "/index.mjs");
}
writeFileSync(fn + "/package.json", JSON.stringify({ type: "module" }));
writeFileSync(
  fn + "/.vc-config.json",
  JSON.stringify({
    runtime: "nodejs24.x",
    handler: "index.mjs",
    launcherType: "Nodejs",
  }),
);
writeFileSync(
  root + "/config.json",
  JSON.stringify({
    version: 3,
    routes: [
      { src: "^/(.*)$", headers, continue: true },
      { src: "^/(.*)$", dest: "/api/preview?path=$1" },
    ],
  }),
);
