import applications from "../../data/application.json";
import rows from "../../data/extension.json";
import lessons from "../../data/curriculum.json";
import { norm } from "./safety";
const clean = (s: string) =>
  norm(s)
    .replace(/vi khuanh|vi khuanr/g, "vi khuan")
    .replace(/den thang|hanh kinh/g, "kinh nguyet")
    .replace(/be mat troi/g, "mat troi")
    .replace(/vo tieng/g, "vo giong");
const docs = lessons.map((x, i) => ({
  id: x.id,
  title: x.title,
  parts: [
    x.title,
    ...rows[i].slice(1, 5),
    x.summary,
    applications[i][0],
    ...x.sections.map((s) => s.body),
  ]
    .filter(Boolean)
    .map((text) => ({ text, s: " " + clean(text) + " " })),
}));
export function lookup(q: string) {
  const s = clean(q);
  const exact = /^bai (\d{1,2})$/.exec(s);
  const words = [
    ...new Set(
      s
        .split(" ")
        .filter(
          (x) =>
            ![
              "gi",
              "la",
              "em",
              "cua",
              "cho",
              "tai",
              "sao",
              "nao",
              "the",
              "ve",
              "hay",
              "bao",
              "co",
              "khong",
              "noi",
              "them",
              "du",
            ].includes(x),
        ),
    ),
  ];
  const rank = docs
    .flatMap((d) =>
      d.parts.map((p, i) => {
        const term = clean(p.text.split(":")[0]);
        const hit = words.filter((w) => p.s.includes(" " + w + " ")).length;
        const score = exact
          ? Number(d.id === +exact[1] && i === 0) * 100
          : hit >= Math.min(2, words.length) && hit && hit / words.length >= 0.6
            ? hit +
              Number((" " + s + " ").includes(" " + term + " ")) * 5 +
              Number(p.s.includes(" " + s + " ")) * 3
            : 0;
        return { d, i, score };
      }),
    )
    .sort((a, b) => b.score - a.score);
  const best = rank[0];
  if (!best.score || (!exact && words.length < 2 && best.score < 5)) return;
  const { d, i } = best;
  return {
    id: d.id,
    text:
      "Học liệu chờ duyệt · Bài " +
      d.id +
      ". " +
      d.title +
      ". " +
      (i
        ? d.parts[i].text
        : d.parts
            .slice(1, 5)
            .map((p) => p.text)
            .join(". ")),
  };
}
