import items from "../../data/play.json";
export const modes = [
  "Chọn hành động",
  "Ghép thẻ",
  "Đúng hay sai",
  "Ngã rẽ tình huống",
  "Hành trình 5 chặng",
];
export function round(mode: number) {
  const deck = items.slice();
  return Array.from({ length: 5 }, (_, i) => {
    const [q, a, b, why] = deck.splice(
      Math.floor(Math.random() * deck.length),
      1,
    )[0];
    const type = mode < 0 ? [0, 2, 1, 0, 3][i] : mode;
    const yes = Math.random() < 0.5;
    const correct = type === 2 ? (yes ? "Đúng" : "Sai") : a;
    const wrong = type === 2 ? (yes ? "Sai" : "Đúng") : b;
    return {
      prompt: q,
      title:
        type === 2
          ? q + " → " + (yes ? a : b)
          : type === 1
            ? "Ghép hành động phù hợp với thẻ “" + q + "”"
            : q,
      why,
      correct,
      choices: Math.random() < 0.5 ? [correct, wrong] : [wrong, correct],
    };
  });
}
