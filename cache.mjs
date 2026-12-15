import { readdirSync, writeFileSync, statSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true })
  .filter((f) => statSync("dist/" + f).isFile() && f !== "sw.js")
  .sort()
  .map((f) => "/" + f.replaceAll("\\", "/"));
const h = createHash("sha256");
h.update(readFileSync(new URL(import.meta.url)));
files.forEach((f) => h.update(f).update(readFileSync("dist" + f)));
writeFileSync(
  "dist/sw.js",
  `
const version='qt-'+ '${h.digest("hex").slice(0, 16)}'
const files=${JSON.stringify(files)}
const isModel=f=>f.startsWith('/models/')
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(async c=>{
 await c.addAll(files.filter(f=>!isModel(f)))
})))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('qt-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
const u=new URL(e.request.url)
if(e.request.method!=='GET'||u.origin!==location.origin)return
const key=e.request.mode==='navigate'?'/index.html':u.pathname
if(files.includes(key)&&(e.request.mode==="navigate"||!u.search))e.respondWith(caches.open(version).then(c=>c.match(key)).then(r=>r||fetch(e.request)))
})
`,
);
