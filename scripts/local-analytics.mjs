import assert from "node:assert/strict";
import { analytics, dates } from "../analytics-server.js";
import { randomUUID } from "node:crypto";
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
let calls = 0;
globalThis.fetch = async (url, init) => {
  assert.equal(url, "https://invalid.local");
  const [cmd, ...args] = JSON.parse(init.body);
  if (cmd === "EVAL") calls++;
  return Response.json({
    result:
      cmd === "MGET" ? args.map(() => 1) : cmd === "HGETALL" ? ["/", 1] : 1,
  });
};
async function check(action, code, body = {}, headers = {}) {
  const res = {
    statusCode: 0,
    setHeader() {},
    end(s) {
      assert.equal(this.statusCode, code);
      return JSON.parse(s);
    },
  };
  return analytics(
    { headers, body, method: action === "stats" ? "GET" : "POST" },
    res,
    action,
  );
}
await check("stats", 503);
process.env.UPSTASH_REDIS_REST_URL = "https://invalid.local";
process.env.UPSTASH_REDIS_REST_TOKEN = "local-test";
assert.equal(dates(Date.parse("2026-01-31T17:00Z")).days[0], "2026-02-01");
await check("visit", 400);
await check("visit", 403, {}, { "user-agent": "crawler" });
await check(
  "visit",
  403,
  {},
  { origin: "https://elsewhere.invalid", host: "localhost" },
);
await check("visit", 200, { id: randomUUID(), page: "/" });
await check("heartbeat", 200, { id: randomUUID() });
assert.equal(calls, 2);
const stats = await check("stats", 200);
assert.equal(stats.days.length, 30);
assert.equal(stats.today, 1);
console.log("Local API OK · mocked Redis only");
