import { books } from "./knowledge";
export function validate(i: number) {
  const b = books[i];
  return Number.isInteger(i) &&
    b?.source &&
    b.answer.length < 600 &&
    b.status === "Đã duyệt"
    ? b
    : null;
}
