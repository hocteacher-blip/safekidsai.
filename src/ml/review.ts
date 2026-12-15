import { table } from "./input";
export const topics = [
  "Sự sinh sản ở người",
  "Các giai đoạn phát triển của con người",
  "Tuổi dậy thì",
  "Vệ sinh tuổi dậy thì",
  "Dinh dưỡng và vận động",
  "Sức khỏe tinh thần",
  "Phòng tránh xâm hại",
  "Phòng chống bắt nạt",
  "An toàn trên Internet",
];
export const fields = [
  "id",
  "topic",
  "lesson",
  "goal",
  "question",
  "answer",
  "source",
  "version",
  "status",
  "date",
  "role",
] as const;
export type Record05 = Record<(typeof fields)[number], string>;
export function parseFile(
  text: string,
  json: boolean,
  keys: readonly string[],
) {
  if (text.length > 2000000) throw Error();
  const rows = tableIfNeeded();
  function tableIfNeeded() {
    if (json) return JSON.parse(text);
    const [h, ...rest] = table(
      text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"),
    );
    if (h.join() !== keys.join()) throw Error();
    return rest.map((r) => {
      if (r.length !== keys.length) throw Error();
      return Object.fromEntries(keys.map((k, i) => [k, r[i]]));
    });
  }
  if (!Array.isArray(rows) || !rows.length || rows.length > 1000) throw Error();
  return rows.map((r) =>
    Object.fromEntries(
      keys.map((k) => {
        if (!["number", "string"].includes(typeof r?.[k])) throw Error();
        const v = String(r[k]).trim();
        if (v.length > 4000 || /^[=+@-]/.test(v)) throw Error();
        return [k, v];
      }),
    ),
  ) as Record<string, string>[];
}
export function content(text: string, json: boolean) {
  const rows = parseFile(text, json, fields) as Record05[];
  if (
    new Set(rows.map((r) => r.id)).size !== rows.length ||
    rows.some(
      (r) =>
        !r.id ||
        !r.question ||
        !r.source ||
        !r.version ||
        !topics.includes(r.topic) ||
        !["pending", "revision", "approved"].includes(r.status) ||
        (r.date &&
          (!/^\d{4}-\d\d-\d\d$/.test(r.date) ||
            new Date(r.date).toISOString().slice(0, 10) !== r.date)) ||
        (r.status === "approved" && fields.some((k) => !r[k])),
    )
  )
    throw Error();
  return rows;
}
export type Vote = { q: string; y: number };
export function votes(text: string, json: boolean): Vote[] {
  const rows = parseFile(text, json, ["q", "y"]);
  if (
    new Set(rows.map((r) => r.q)).size !== rows.length ||
    rows.some((r) => !r.q || r.q.length > 300 || !/^([0123]?)$/.test(r.y))
  )
    throw Error();
  return rows.map((r) => ({ q: r.q, y: r.y === "" ? -1 : Number(r.y) }));
}
export function agreement(a: Vote[], b: Vote[]) {
  if (
    !a.length ||
    a.length !== b.length ||
    a.some((r, i) => r.q !== b[i].q || r.y < 0 || b[i].y < 0)
  )
    throw Error();
  const same = a.filter((r, i) => r.y === b[i].y).length;
  const observed = same / a.length;
  const expected =
    [0, 1, 2, 3].reduce(
      (v, k) =>
        v +
        a.filter((x) => x.y === k).length * b.filter((x) => x.y === k).length,
      0,
    ) /
    (a.length * a.length);
  return {
    same,
    observed,
    kappa: expected === 1 ? null : (observed - expected) / (1 - expected),
  };
}
export function saveFile(
  name: string,
  rows: object[],
  json: boolean,
  payload: unknown = rows,
) {
  const csv = () =>
    [
      Object.keys(rows[0]).join(","),
      ...rows.map((r) =>
        Object.values(r)
          .map((v) => '"' + String(v).replaceAll('"', '""') + '"')
          .join(","),
      ),
    ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([json ? JSON.stringify(payload, null, 2) : "\ufeff" + csv()], {
      type: json ? "application/json" : "text/csv;charset=utf-8",
    }),
  );
  a.download = name + (json ? ".json" : ".csv");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
