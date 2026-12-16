// SPDX-License-Identifier: MIT
// Local nearest-neighbour model. Only the bundled curriculum enters the index.
import { norm } from "./safety";
import lessons from "../../data/curriculum.json";
import examples from "../../data/application.json";
import cards from "../../data/extension.json";
import { books } from "./knowledge";

type Entry = { lesson: number; message?: string; faq?: number };
const paraphrases = [
  "đất tơi xốp giúp cây|cây cần đất để làm gì",
  "vì sao đất dễ bị xói mòn|đồi trọc mất đất",
  "lấy muối ra khỏi nước biển|tách muối khỏi nước|cách làm muối",
  "cốc nước đá đổ mồ hôi|ly nước đá đọng nước bên ngoài|tại sao cốc lạnh lại ướt|nước đọng ngoài ly lạnh",
  "tại sao sắt bị gỉ|đinh sắt rỉ sét",
  "nước mưa trên sân biến mất|vũng nước khô đi đâu",
  "xe hết pin không chạy",
  "tại sao cần tắt quạt khi ra khỏi lớp",
  "bóng đèn không sáng dù có pin",
  "năng lượng của bếp ga",
  "gió làm chong chóng quay",
  "đèn dùng pin mặt trời",
  "tại sao ong thích hoa|ong giúp hoa thụ phấn",
  "cây con lấy dinh dưỡng từ đâu",
  "gà đẻ trứng mèo đẻ con",
  "sâu biến thành bướm|sâu bướm lớn lên thế nào",
  "cây và con vật lớn lên",
  "bàn tay sạch còn vi khuẩn",
  "vì sao sữa chua lại chua|làm sữa chua nhờ gì",
  "đồ ăn sống để chung đồ ăn chín",
  "vi khuẩn nào cũng có hại đúng không",
  "em bé lớn lên trong bụng mẹ",
  "vì sao cùng tuổi mà cao thấp khác nhau",
  "bạn gái có làm lớp trưởng được không",
  "đổ mồ hôi sau khi chơi thể thao",
  "quyền từ chối",
  "tôn trọng cơ thể bạn",
  "ao hết nước thì sao",
  "trồng cây ở trường có lợi ích gì",
  "cách đo lượng rác giảm",
];
function features(raw: string) {
  const text = norm(raw)
    .replace(
      /\b(bao bao|tai sao|vi sao|the nao|nhu nao|la gi|giup em|giai thich|cho em biet|co the|em muon hoi|em muon biet|duoc khong|nhe|oi|vay|a|em|hay|thi sao)\b/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
  const set = new Set<string>();
  if (!text) return set;
  for (const w of text.split(" ")) set.add(":" + w);
  const padded = " " + text + " ";
  for (let i = 0; i + 3 <= padded.length; i++) set.add(padded.slice(i, i + 3));
  return set;
}
function train() {
  const rows: { keys: Set<string>; entry: Entry; length: number }[] = [];
  const freq = new Map<string, number>();
  function add(text: string, entry: Entry) {
    const keys = features(text);
    if (!keys.size) return;
    rows.push({ keys, entry, length: 0 });
    for (const k of keys) freq.set(k, (freq.get(k) || 0) + 1);
  }
  books.forEach((b, faq) => add(b.question, { lesson: 0, faq }));
  lessons.forEach((book, i) => {
    const lesson = i + 1,
      card = cards[i];
    for (const text of [card[0], ...paraphrases[i].split("|")])
      add(text, {
        lesson,
        message: [5, 13, 18].includes(i)
          ? examples[i][0].split(". ").at(-1)
          : examples[i][0],
      });
    for (const term of card.slice(1, 5))
      add(term.split(":")[0], {
        lesson,
        message: term.replace(":", " — ") + ".",
      });
    add(book.title, { lesson, message: book.summary || examples[i][0] });
    for (const section of book.sections) {
      add(section.title, { lesson, message: section.body });
      for (const sentence of section.body.split(/[.!?]/))
        if (sentence.trim().length > 10)
          add(sentence, { lesson, message: section.body });
    }
    for (const item of book.quiz)
      add(item.question, { lesson, message: item.explanation });
  });
  const weight = (k: string) =>
    1 + Math.log((1 + rows.length) / (1 + (freq.get(k) || 0)));
  const length = (keys: Set<string>) =>
    Math.sqrt([...keys].reduce((n, k) => n + weight(k), 0));
  for (const row of rows) row.length = length(row.keys);
  return (q: string) => {
    const keys = features(q);
    if (keys.size < 5) return;
    const size = length(keys);
    let best = 0,
      second = 0,
      entry: Entry | undefined;
    for (const row of rows) {
      let common = 0;
      for (const k of keys) if (row.keys.has(k)) common += weight(k);
      const score = common / (size * row.length);
      if (score > best) {
        if (entry?.lesson !== row.entry.lesson || entry?.faq !== row.entry.faq)
          second = best;
        best = score;
        entry = row.entry;
      } else if (
        entry?.lesson !== row.entry.lesson ||
        entry?.faq !== row.entry.faq
      )
        second = Math.max(second, score);
    }
    if (best >= 0.64 && (best - second > 0.055 || best > 0.91)) return entry;
  };
}
let predict: ReturnType<typeof train> | undefined;
export function localMatch(q: string) {
  if (
    q.length > 180 ||
    /@|\d{4}|https?:/i.test(q) ||
    /\b(ten em|dia chi|tien|mat khau|so dien thoai|ma otp|benh cua em|chay mau|uonge? thuoc|bi|so|lo|giup voi|cuu)\b/.test(
      norm(q),
    )
  )
    return;
  if (/\bdau\b/.test(norm(q).replace(/\b(di|o|tu|ban) dau\b/g, ""))) return;
  return (predict ??= train())(q);
}
