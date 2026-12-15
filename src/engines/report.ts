import regression from "../../tests/regression.json";
import holdout from "../../tests/holdout.json";
import { classify, simple } from "./safety";
import cases from "../../data/evaluation.json";
import final from "../../tests/final.json";
import audit from "../../tests/audit.json";
export const sets = {
  development: { label: "Tổng hợp • 40 gốc × 5", cases },
  earlier: { label: "Đánh giá cũ • 18 mẫu tổng hợp", cases: holdout },
  regression: { label: "Hồi quy • 24 mẫu tổng hợp", cases: regression },
  audit: { label: "Hồi quy • 36 mẫu tổng hợp", cases: audit },
  final: { label: "Kiểm định • 30 mẫu tổng hợp", cases: final },
};
export function measure(
  combined: boolean,
  group: keyof typeof sets = "development",
) {
  const m = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const start = performance.now();
  const rows = sets[group].cases.map(({ q, y }, index) => {
    const p = combined ? classify(q).level : simple(q);
    m[y - 1][p - 1]++;
    return [index + 1, y, p];
  });
  const elapsed = performance.now() - start;
  const tp = m[2][2],
    fp = m[0][2] + m[1][2],
    fn = m[2][0] + m[2][1];
  const pct = (a: number, b: number) =>
    b ? +((100 * a) / b).toFixed(2) : null;
  return {
    algorithm: combined ? "Kết hợp" : "Từ khóa",
    dataset: sets[group].label,
    group,
    metrics: {
      Accuracy: pct(m[0][0] + m[1][1] + tp, rows.length),
      Precision: pct(tp, tp + fp),
      Recall: pct(tp, tp + fn),
      F1: pct(2 * tp, 2 * tp + fn + fp),
      "Báo nhầm": pct(fp, rows.length - tp - fn),
      "Bỏ sót": pct(fn, tp + fn),
    },
    ms: elapsed,
    m,
    rows,
  };
}
export function download(r: ReturnType<typeof measure>, ext: string) {
  const a = document.createElement("a");
  const csv = [
    [
      "dataset",
      "algorithm",
      "synthetic_id",
      "expected",
      "predicted",
      ...Object.keys(r.metrics),
      "total_ms",
    ].join(","),
    ...r.rows.map((row) =>
      [r.dataset, r.algorithm, ...row, ...Object.values(r.metrics), r.ms].join(
        ",",
      ),
    ),
  ].join("\r\n");
  a.href = URL.createObjectURL(
    new Blob([ext === "csv" ? "\ufeff" + csv : JSON.stringify(r)], {
      type: ext === "csv" ? "text/csv" : "application/json",
    }),
  );
  a.download = r.group + "-" + r.algorithm + "." + ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
