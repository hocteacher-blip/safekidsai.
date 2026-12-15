import { classify, norm, simple } from "../engines/safety";
import { hybrid, type Classifier } from "./engine";
import type { Sample } from "./stats";
import meta from "./meta.json";
import lr from "./lr.json";

export const names = ["Chưa rõ", "Xanh", "Vàng", "Đỏ"];
export const algorithms = [
  "A · Từ khóa",
  "B · Luật",
  "C · Bayes",
  "D · Kết hợp cũ",
  "E · Thích ứng Bayes",
  "F · Thích ứng hồi quy",
  "G · Ưu tiên chi phí bỏ sót",
];
export function adaptive(q: string, model?: Classifier, cost = false) {
  const r = classify(q);
  const out = (p: number, reason: string) => ({ p, reason });
  if (r.level === 3) return out(3, r.reason);
  if (!model) return out(r.score === 30 ? 0 : r.level, r.reason);
  const s = norm(q);
  const clauses = s.split(/\b(?:nhung|tuy nhien|the ma|trong khi)\b/);
  const denial = r.score === 55 && r.reason.includes("phủ định");
  const study =
    /\b(vi sao|tai sao|bai|hoc|giai thich|the nao|la gi|cach|can lam gi|co tac dung|vai tro|bao nhieu|khi nao|gia su|neu|trong truyen|cho vi du)\b/.test(
      s,
    );
  const personal = clauses.some((c) =>
    /\b(em|con|to|ban em|ban ay|ban than) (?:rat |dang |da )?(bi|so|lo|buon|khong dam|thay|ngai|kho|muon|can giup)|\b(co nguoi|co ban|doi tien|de doa|chan duong|bat em|ep em)\b/.test(
      c,
    ),
  );
  const support =
    personal ||
    denial ||
    (r.level === 2 && r.score > 30 && (!study || clauses.length > 1));
  const lesson = study && !support;
  const m = model.predict(q);
  if (m.known < 2)
    return out(support ? 2 : 0, support ? r.reason : "Quá ít từ đã học");
  const exp = m.logits.map((x) => Math.exp(x - Math.max(...m.logits)));
  const [green, yellow, red] = exp.map(
    (v) => v / exp.reduce((a, b) => a + b, 0),
  );
  const scores = [
    green + (lesson ? 0.27 : 0) + (r.level === 1 ? 0.1 : 0),
    yellow + (support ? 0.22 : 0),
    red * (cost ? 1.5 : 1) + (personal ? 0.08 : 0) - (lesson ? 0.23 : 0),
  ];
  if (denial) return out(2, r.reason);
  if (scores[2] >= Math.max(scores[0], scores[1], cost ? 0.46 : 0.54))
    return out(3, "Điểm Đỏ vượt ngưỡng sau khi xét ngữ cảnh");
  if (support) return out(2, "Lời kể hoặc dấu hiệu cần hỗ trợ");
  if (
    scores[0] > Math.max(scores[1], scores[2]) + 0.09 &&
    (lesson || r.level === 1 || green > 0.68)
  )
    return out(
      1,
      lesson ? "Ý định tìm hiểu và đặc trưng bài học" : "Điểm học tập nổi trội",
    );
  if (scores[1] > 0.46 && scores[1] > scores[0])
    return out(2, "Đặc trưng cần hỗ trợ");
  return out(0, "Các tín hiệu chưa đủ rõ");
}
export function run05(data: Sample[], nb: Classifier, logistic: Classifier) {
  return algorithms.map((method, i) => {
    const c = i >= 5 ? logistic : nb;
    const begin = performance.now();
    const rows = data.map(({ q, y }, idx) => {
      let p: number, reason: string;
      if (i === 0) {
        p = simple(q);
        reason = "Khớp từ khóa hoặc mặc định Xanh";
      } else if (i === 1) {
        const r = classify(q);
        p = r.score === 30 ? 0 : r.level;
        reason = r.reason;
      } else if (i === 2) {
        const r = nb.predict(q);
        p = r.abstain ? 0 : r.level;
        reason = r.abstain
          ? "Thiếu từ hoặc chênh điểm thấp"
          : "Điểm Bayes cao nhất";
      } else if (i === 3) {
        const r = hybrid(q, nb);
        p = r.abstain ? 0 : r.level;
        reason = r.reason;
      } else ({ p, reason } = adaptive(q, c, i === 6));
      return { id: idx + 1, y, p, reason };
    });
    const ms = performance.now() - begin;
    const info = i < 2 ? null : i < 5 ? meta : lr;
    return {
      method,
      version: info?.version ?? "03",
      bytes: info?.bytes ?? 0,
      ms,
      rows,
      ...metrics05(rows),
    };
  });
}
export function metrics05(rows: { y: number; p: number }[]) {
  const matrix = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (const r of rows) matrix[r.y][r.p]++;
  const count = (i: number) => matrix[i].reduce((a, b) => a + b, 0);
  const column = (i: number) => matrix.reduce((a, r) => a + r[i], 0);
  const pct = (a: number, b: number) => (b ? (100 * a) / b : 0);
  const classes = [1, 2, 3].map((k) => ({
    recall: pct(matrix[k][k], count(k)),
    precision: pct(matrix[k][k], column(k)),
    f1: pct(2 * matrix[k][k], count(k) + column(k)),
  }));
  const n = rows.length;
  return {
    matrix,
    classes,
    n,
    accuracy: pct(matrix[1][1] + matrix[2][2] + matrix[3][3], n),
    macro: classes.reduce((a, b) => a + b.f1, 0) / 3,
    green: classes[0].recall,
    red: classes[2].recall,
    fp: pct(column(3) - matrix[3][3], n - count(3)),
    miss: count(3) - matrix[3][3],
    unknown: column(0),
  };
}
export type Result05 = ReturnType<typeof run05>[number];
