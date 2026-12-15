import { fold } from "../ml/engine";
import type { Result05 } from "../ml/adaptive";
import { table } from "../ml/input";
export type Sample08 = { q: string; y: number; group: string };
export function parse(raw: string, json: boolean): Sample08[] {
  const s = raw
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .trim();
  const rows: unknown[] = json ? JSON.parse(s) : table(s);
  if (!Array.isArray(rows)) throw Error();
  if (!json) {
    const h = rows.shift();
    if (
      !Array.isArray(h) ||
      !["q,y", "q,y,group"].includes(h.join()) ||
      h.length !== h.join().split(",").length
    )
      throw Error();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (!Array.isArray(r) || r.length !== h.length) throw Error();
      rows[i] = Object.fromEntries(h.map((k, j) => [k, r[j]]));
    }
  }
  if (!rows.length || rows.length > 1000) throw Error();
  return rows.map((x) => {
    if (
      !x ||
      typeof x !== "object" ||
      Object.keys(x).some((k) => !["q", "y", "group"].includes(k))
    )
      throw Error();
    const r = x as Record<string, unknown>;
    const group = r.group ?? "";
    if (
      typeof r.q !== "string" ||
      !fold(r.q) ||
      r.q.length > 300 ||
      /^[=+@-]|@|(?:\d[ .-]*){8}/.test(r.q.trim()) ||
      !["0", "1", "2", "3", 0, 1, 2, 3].includes(r.y as number) ||
      typeof group !== "string" ||
      !/^([a-zA-Z0-9_-]{1,32})?$/.test(group)
    )
      throw Error();
    return { q: r.q.trim(), y: Number(r.y), group };
  });
}
export async function hash(bytes: ArrayBuffer) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
export function tokens(q: string) {
  return [
    ...new Set(
      fold(q)
        .split(" ")
        .map((w) => {
          let h = 2166136261;
          for (const c of w) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
          return h >>> 0;
        }),
    ),
  ];
}
export type Key = { digest: string; words: number[]; pool: string; id: number };
export async function key(q: string, pool: string, id: number): Promise<Key> {
  return {
    digest: await hash(new TextEncoder().encode(fold(q)).buffer),
    words: tokens(q),
    pool,
    id,
  };
}
export function overlaps(keys: Key[], prior: Key[], between = false) {
  const found: { row: number; source: string; other: number; type: string }[] =
    [];
  const known = prior.slice();
  for (const k of keys) {
    const words = new Set(k.words);
    for (const t of known) {
      if (between && t.pool === k.pool) continue;
      const exact = t.digest === k.digest;
      const total = words.size + t.words.length;
      if (
        !exact &&
        (Math.min(words.size, t.words.length) < 4 ||
          2 * Math.min(words.size, t.words.length) < 0.85 * total ||
          2 * t.words.filter((w) => words.has(w)).length < 0.85 * total)
      )
        continue;
      found.push({
        row: k.id,
        source: t.pool,
        other: t.id,
        type: exact ? "Trùng" : "Gần giống",
      });
      if (found.length >= 100) return found;
    }
    known.push(k);
  }
  return found;
}
export function wilson(x: number, n: number) {
  if (!n) return null;
  const z = 1.95996398454,
    p = x / n,
    a = (z * z) / n,
    b = p + a / 2,
    d = z * Math.sqrt((p * (1 - p) + a / 4) / n);
  return [
    Math.max(0, (100 * (b - d)) / (1 + a)),
    Math.min(100, (100 * (b + d)) / (1 + a)),
  ];
}
export function summarize(r: Result05, independent: boolean) {
  const count = (i: number) => r.matrix[i].reduce((a, b) => a + b, 0);
  const red = count(3),
    neg = r.n - red,
    fp = r.matrix[1][3] + r.matrix[2][3];
  const ci = (x: number, n: number) => (independent ? wilson(x, n) : null);
  const correct = r.rows.filter((x) => x.y === x.p).length;
  return {
    ...r,
    correct,
    falseRed: fp,
    redCount: red,
    neg,
    fp: neg ? r.fp : null,
    fn: red ? (100 * r.miss) / red : null,
    interval: {
      accuracy: ci(correct, r.n),
      fp: ci(fp, neg),
      fn: ci(r.miss, red),
    },
    classes: r.classes.map((c, i) => ({
      ...c,
      support: count(i + 1),
      predicted: r.matrix.reduce((a, x) => a + x[i + 1], 0),
    })),
  };
}
export type Report = ReturnType<typeof summarize>;
export function aggregate(n: number, a: number, b: number) {
  if (
    ![n, a, b].every(Number.isSafeInteger) ||
    n < 10 ||
    n > 10000 ||
    a < 0 ||
    b < 0 ||
    a > 5 * n ||
    b > 5 * n
  )
    throw Error();
  return {
    n,
    totalBefore: a,
    totalAfter: b,
    meanBefore: a / n,
    meanAfter: b / n,
    change: (b - a) / n,
  };
}
