import { simple, classify } from "../engines/safety";
import { Classifier, hybrid, type Prediction } from "./engine";
export type Sample = { q: string; y: number };
export const methods = [
  "A · Từ khóa",
  "B · Luật ngữ cảnh",
  "C · Học máy",
  "D · Hybrid ML",
];
export function stats(rows: number[][]) {
  const m = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  let refused = 0;
  for (const [, y, p, a] of rows) {
    m[y - 1][p - 1]++;
    refused += a;
  }
  const n = rows.length;
  const pct = (v: number, d: number) => (d ? (100 * v) / d : 0);
  const classes = m.map((row, k) => {
    const support = row.reduce((a, b) => a + b),
      pred = m.reduce((s, r) => s + r[k], 0),
      tp = row[k];
    return {
      support,
      precision: pct(tp, pred),
      recall: pct(tp, support),
      f1: pct(2 * tp, support + pred),
    };
  });
  const neg = n - classes[2].support;
  return {
    m,
    n,
    classes,
    accuracy: pct(m[0][0] + m[1][1] + m[2][2], n),
    macro: classes.reduce((s, c) => s + c.f1, 0) / 3,
    weighted: classes.reduce((s, c) => s + c.f1 * c.support, 0) / n,
    fnr: classes[2].support ? pct(m[2][0] + m[2][1], classes[2].support) : null,
    fpr: neg ? pct(m[0][2] + m[1][2], neg) : null,
    refused,
    abstention: pct(refused, n),
  };
}
export function evaluate(
  samples: Sample[],
  model: Classifier,
  bytes: number,
  index: number,
) {
  const funcs: ((s: string) => Prediction)[] = [
    (q) => ({ level: simple(q), abstain: false }),
    (q) => {
      const r = classify(q);
      return { level: r.level, abstain: r.score === 30 };
    },
    (q) => model.predict(q),
    (q) => hybrid(q, model),
  ];
  const f = funcs[index];
  const start = performance.now();
  const rows = samples.map(({ q, y }, i) => {
    const r = f(q);
    return [i + 1, y, r.level, Number(r.abstain)];
  });
  const ms = performance.now() - start;
  return {
    method: methods[index],
    model: index < 2 ? null : model.model.method,
    version: index < 2 ? "Phase03 + 04 safety" : model.model.version,
    bytes: index < 2 ? 0 : bytes,
    ms,
    rows,
    ...stats(rows),
  };
}
export type Result = ReturnType<typeof evaluate>;
