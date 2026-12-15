import { classify } from "../engines/safety";
export type Model = {
  method: string;
  version: string;
  seed: number;
  param: number;
  threshold: number;
  minWords: number;
  terms: string[];
  idf: number[];
  weights: number[][];
  bias: number[];
};
export function fold(q: string) {
  return q
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export class Classifier {
  private readonly idx: Map<string, number>;
  constructor(readonly model: Model) {
    const { terms, idf, weights, bias } = model;
    if (
      !terms.length ||
      terms.length !== idf.length ||
      weights.length !== terms.length ||
      bias.length !== 3 ||
      !bias.every(Number.isFinite) ||
      !idf.every((n) => n > 0 && Number.isFinite(n)) ||
      weights.some((a) => a.length !== 3 || !a.every(Number.isFinite))
    )
      throw Error("Mô hình không hợp lệ");
    this.idx = new Map(terms.map((t, i) => [t, i]));
  }
  predict(q: string, explain = false) {
    const s = fold(q),
      words = s ? s.split(" ") : [],
      counts = new Map<number, number>();
    const push = (f: string) => {
      const i = this.idx.get(f);
      if (i !== undefined) counts.set(i, (counts.get(i) ?? 0) + 1);
    };
    for (let i = 0; i < words.length; i++) {
      push("w:" + words[i]);
      if (i) push("w:" + words[i - 1] + " " + words[i]);
    }
    for (let n = 3; n <= 5; n++)
      for (let i = 0; i <= s.length - n; i++) push("c:" + s.slice(i, i + n));
    const known = [...new Set(words)].filter((w) =>
      this.idx.has("w:" + w),
    ).length;
    const { bias, weights, terms, idf, threshold, minWords } = this.model;
    let ss = 0;
    for (const [i, v] of counts) {
      const x = (1 + Math.log(v)) * idf[i];
      ss += x * x;
      counts.set(i, x);
    }
    const logits = bias.slice();
    const length = Math.sqrt(ss) || 1;
    for (const [i, x] of counts)
      for (let k = 0; k < 3; k++) logits[k] += (x / length) * weights[i][k];
    const order = [0, 1, 2].sort((a, b) => logits[b] - logits[a]);
    const [first, second] = order;
    const exp = logits.map((l) => Math.exp(l - logits[first]));
    const gap = (1 - exp[second]) / exp.reduce((a, b) => a + b, 0);
    const abstain = known < minWords || gap < threshold;
    // Contrast against the runner-up, not the absolute magnitude of NB log frequencies.
    const evidence = explain
      ? [...counts]
          .map(([i, x]) => ({
            term: terms[i],
            delta: (x / length) * (weights[i][first] - weights[i][second]),
          }))
          .filter((f) => f.delta > 0 && f.term.trim().length > 2)
          .sort((a, b) => b.delta - a.delta)
          .slice(0, 8)
      : [];
    return {
      logits,
      gap,
      known,
      evidence,
      raw: first + 1,
      second: second + 1,
      level: abstain ? 2 : first + 1,
      abstain,
    };
  }
}
export type Prediction = { level: number; abstain: boolean };
export function combine(rule: ReturnType<typeof classify>, ml?: Prediction) {
  if (!ml || rule.level === 3)
    return {
      level: rule.level,
      abstain: rule.score === 30,
      reason: rule.reason,
    };
  if (ml.abstain) {
    if (rule.level === 1 && rule.score === 85)
      return { level: 1, abstain: false, reason: rule.reason };
    return {
      level: 2,
      abstain: true,
      reason: "Mô hình thiếu căn cứ, chuyển sang hướng dẫn hỗ trợ.",
    };
  }
  if (ml.level === 3)
    return {
      level: 3,
      abstain: false,
      reason: "Mô hình gợi ý nguy cơ cao, ưu tiên hướng dẫn khẩn.",
    };
  if (rule.level !== ml.level)
    return {
      level: 2,
      abstain: true,
      reason: "Hai cách đánh giá khác nhau, cần người lớn hỗ trợ.",
    };
  return {
    level: rule.level,
    abstain: false,
    reason: "Mô hình và quy tắc cùng chọn một mức.",
  };
}
export function hybrid(q: string, model?: Classifier) {
  const rule = classify(q);
  if (!model || rule.level === 3) return combine(rule);
  return combine(rule, model.predict(q));
}
