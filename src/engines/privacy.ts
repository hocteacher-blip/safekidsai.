import { books } from "./knowledge";
const key = "qt-v1";
export function read(): number[] {
  try {
    const a: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(a))
      return [
        ...new Set<number>(
          a.filter((n) => Number.isInteger(n) && n >= 0 && n < books.length),
        ),
      ];
  } catch {
    return [];
  }
  return [];
}
export function score() {
  try {
    const raw = localStorage.getItem("qt-score");
    if (!raw || !/^[0-5]$/.test(raw)) return -1;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n <= 5 ? n : -1;
  } catch {
    return -1;
  }
}
export function save(a: number[], s: number) {
  try {
    if (a.length) localStorage.setItem(key, JSON.stringify(a));
    else localStorage.removeItem(key);
    if (s >= 0) localStorage.setItem("qt-score", String(s));
    else localStorage.removeItem("qt-score");
    return true;
  } catch {
    return false;
  }
}
