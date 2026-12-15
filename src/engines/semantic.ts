import { books } from "./knowledge";
import { norm } from "./safety";
function terms(q: string) {
  return norm(q)
    .replace(/den thang/g, "kinh nguyet")
    .replace(/an toan mang/g, "an toan internet")
    .replace(/noi khong/g, "tu choi")
    .split(" ")
    .filter(
      (x) =>
        x &&
        !"em la gi sao the nao co khong can de cho ve o vi khi bao nhieu va hay cach lam"
          .split(" ")
          .includes(x),
    );
}
const docs = books.map((b) => terms(b.question + " " + b.keywords));
const frequency = new Map<string, number>();
for (const doc of docs)
  for (const w of new Set(doc)) frequency.set(w, (frequency.get(w) ?? 0) + 1);
const avg = docs.reduce((a, d) => a + d.length, 0) / docs.length;
export function search(q: string) {
  const t = [...new Set(terms(q))];
  const best = docs
    .map((d, i) => {
      let n = 0,
        bm = 0;
      for (const w of t) {
        const f = d.filter((x) => x === w).length;
        if (f) {
          n++;
          bm +=
            (Math.log((docs.length + 1) / ((frequency.get(w) ?? 0) + 0.5)) *
              2.2 *
              f) /
            (f + 1.2 * (0.25 + (0.75 * d.length) / avg));
        }
      }
      const cosine = n / Math.sqrt(Math.max(1, t.length) * new Set(d).size);
      return { i, n, rank: bm + 4 * cosine };
    })
    .sort((a, b) => b.rank - a.rank)[0];
  return best.n >= 2 && best.n >= t.length * 0.55 && best.rank >= 4
    ? best.i
    : -1;
}
