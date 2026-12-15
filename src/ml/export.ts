import type { Result } from "./stats";
export function serialize(label: string, reports: Result[], format: string) {
  if (format === "JSON")
    return JSON.stringify({ dataset: label, reports }, null, 2);
  const metrics = [
    "accuracy",
    "macro",
    "weighted",
    "fnr",
    "fpr",
    "abstention",
    "ms",
    "bytes",
  ] as const;
  const fields = ["support", "precision", "recall", "f1"] as const;
  const header = [
    "dataset",
    "method",
    "model",
    "version",
    "id",
    "expected",
    "predicted",
    "abstained",
    ...metrics,
    ...[1, 2, 3].flatMap((i) => fields.map((k) => k + i)),
    ...Array.from({ length: 9 }, (_, i) => "matrix" + i),
  ];
  const rows = reports.flatMap((r) =>
    r.rows.map((values) => [
      label,
      r.method,
      r.model,
      r.version,
      ...values,
      ...metrics.map((k) => r[k]),
      ...r.classes.flatMap((c) => fields.map((k) => c[k])),
      ...r.m.flat(),
    ]),
  );
  return (
    "\ufeff" +
    [header, ...rows]
      .map((row) =>
        row
          .map((value) => '"' + String(value ?? "").replaceAll('"', '""') + '"')
          .join(","),
      )
      .join("\r\n")
  );
}
export function downloadResearch(
  label: string,
  reports: Result[],
  format: string,
) {
  const a = document.createElement("a");
  a.download = "safe-ml." + format.toLowerCase();
  a.href = URL.createObjectURL(
    new Blob([serialize(label, reports, format)], {
      type: format === "JSON" ? "application/json" : "text/csv;charset=utf-8",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
