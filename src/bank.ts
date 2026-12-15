import applications from "../data/application.json";
import rows from "../data/extension.json";
import lessons from "../data/curriculum.json";
import groups from "../data/cases.json";
export const units = lessons.map((x, i) => {
  const [start, a, b, c, d, myth, task, flow] = rows[i];
  const pairs = [a, b, c, d].map((t) => t.split(":"));
  const [reason, situation, solution, bad1, bad2] = applications[i];
  return {
    ...x,
    reason,
    situation,
    solution,
    bad1,
    bad2,
    start,
    pairs,
    myth,
    task,
    steps: flow.split(">"),
    core: [a, b, c, d].join(". ") + ".",
  };
});
export function mix<T>(a: T[]) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
export type Item = {
  id: string;
  lesson: number;
  kind: string;
  prompt: string;
  options: string[];
  key: string[];
  why: string;
  level: string;
  group?: string;
};
export const bank: Item[] = units.flatMap(
  ({
    id,
    reason,
    situation,
    solution,
    bad1,
    bad2,
    pairs,
    myth,
    steps,
    quiz,
    title,
  }) => {
    const terms = pairs.map((p) => p[0]),
      defs = pairs.map((p) => p[1]);
    const list: Item[] = [];
    function add(
      kind: string,
      prompt: string,
      options: string[],
      key: string[],
      why: string,
      level = "Thông hiểu",
    ) {
      list.push({
        id: id + "-" + list.length,
        lesson: id,
        kind,
        prompt,
        options,
        key,
        why,
        level,
      });
    }
    pairs.forEach(([term, def], i) =>
      add(
        i === 1 ? "Điền khuyết" : "Một đáp án",
        i === 1
          ? "Điền từ còn thiếu. ___ là khái niệm ứng với “" + def + "”."
          : i === 2
            ? "Mô tả nào phù hợp với " + term.toLowerCase() + "?"
            : "Thẻ nào nói về “" + def + "”?",
        i === 2 ? defs : terms,
        [i === 2 ? def : term],
        term + " — " + def + ".",
        "Nhận biết",
      ),
    );
    const facts = pairs.map((p) => p.join(" — "));
    add(
      "Đúng hoặc sai",
      (id % 2 ? myth : facts[3]) + ".",
      ["Đúng", "Sai"],
      [id % 2 ? "Sai" : "Đúng"],
      id % 2 ? reason : facts[3],
    );
    add(
      "Nhiều đáp án",
      "Chọn hai nhận xét đúng về bài “" + title + "”.",
      [facts[0], facts[2], myth, terms[1] + " — " + defs[3]],
      [facts[0], facts[2]],
      facts[0] + ". " + facts[2],
    );
    add(
      "Ghép nối",
      "Chọn mô tả tương ứng theo thứ tự " + terms.join(" • "),
      defs,
      defs,
      facts.join(". "),
    );
    add(
      "Sắp xếp",
      "Xếp các bước theo diễn biến trong bài “" + title + "”.",
      steps,
      steps,
      steps.join(" → "),
      "Vận dụng",
    );
    add(
      "Nhận diện tình huống",
      situation,
      [solution, bad1, bad2],
      [solution],
      reason + " " + solution + ".",
      "Vận dụng",
    );
    add(
      "Một đáp án",
      "Cặp nào cần sửa trong bảng tổng kết bài " + id + "?",
      [facts[1], facts[3], terms[0] + " — " + defs[2]],
      [terms[0] + " — " + defs[2]],
      facts[0] + ". " + facts[2],
    );
    quiz.forEach((q) =>
      add(
        "Một đáp án",
        q.question,
        q.choices,
        [q.choices[q.correct]],
        q.explanation,
      ),
    );
    return list;
  },
);
export const cases: Item[] = groups.flatMap(
  ([group, risk, yes, no, why, text], i) =>
    text
      .split(";")
      .map((prompt, j) => ({
        group,
        id: "s" + i + "-" + j,
        lesson: 26,
        kind: "Xử lý an toàn",
        prompt: prompt + ". Em chọn cách nào?",
        options: [yes, no],
        key: [yes],
        why:
          risk +
          " · " +
          why +
          " " +
          (risk === "Đỏ"
            ? "Nếu đang nguy hiểm, nhờ người lớn gọi 113 ngay. "
            : "") +
          "Hãy nói với thầy cô, người thân tin cậy hoặc gọi 111 khi cần hỗ trợ.",
        level: "Vận dụng",
      })),
);
export const all = [...bank, ...cases];
export const plans = [
  "Tổng hợp",
  "Tuổi dậy thì",
  "Tự bảo vệ",
  ...Array.from({ length: 6 }, (_, i) => "Chủ đề " + (i + 1)),
  ...units.map((x) => "Bài " + x.id + ". " + x.title),
];
export function exam(i: number) {
  const by = (n: number) => mix(bank.filter((q) => q.lesson === n));
  if (i === 2) return mix(cases).slice(0, 10);
  if (i >= 9) return by(i - 8).slice(0, 10);
  return mix(
    units
      .filter(
        (x) =>
          !i ||
          (i === 1 ? [22, 23, 24, 25, 27].includes(x.id) : x.theme === i - 2),
      )
      .flatMap((x) => by(x.id).slice(0, i ? 3 : 1)),
  );
}
