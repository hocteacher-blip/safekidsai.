import {honor} from "../honor.js";
import { analytics } from "../analytics-server.js";
import { readFile } from "node:fs/promises";
import {fileURLToPath} from "node:url";
import { join, extname } from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain",
};
export default async function preview(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if(req.query.path==="api/honor")return honor(req,res);const analyticsRoute = /^api\/analytics\/(visit|heartbeat|stats)$/.exec(String(req.query.path ?? ""));
  if (analyticsRoute) return analytics(req, res, analyticsRoute[1]);
  if (!["GET", "HEAD"].includes(req.method)) {
    res.statusCode = 405;
    return res.end();
  }
  const route = req.query.path ?? "";
  if (
    typeof route !== "string" ||
    !/^([a-z0-9-]+\/?|assets\/[\w.-]+\.(js|css|woff2)|models\/(safe|lr)\.json|(logo|buddy|[012])\.svg|(small|icon)\.png|sw\.js|manifest\.json|index\.html|Nunito-LICENSE\.txt)?$/.test(
      route,
    )
  ) {
    res.statusCode = 404;
    return res.end();
  }
  const file = route.includes(".") ? route : "index.html";
  try {
    const body = await readFile(join(fileURLToPath(new URL("../private-web/",import.meta.url)),file));
    res.setHeader("Content-Type", types[extname(file)]);
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.statusCode = 404;
    res.end();
  }
}
