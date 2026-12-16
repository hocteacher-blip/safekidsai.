import {Award} from "./Honor";
import { useState } from "react";
import { round } from "./engines/quiz";
function shuffle() {
  const positions = [0, 1, 2];
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  return positions;
}
export function Match() {
  const [order, arrange] = useState(shuffle);
  const [cards, deal] = useState(() => round(1).slice(0, 3)),
    [selected, choose] = useState(0),
    [solved, mark] = useState<number[]>([]),
    [message, show] = useState("");
  return (
    <section>
      <small>Tổng hợp • Chờ duyệt</small>
      <h2>Ghép thẻ tình huống với hành động</h2>
      <p>
        Chọn tình huống, sau đó chọn hành động phù hợp nhất. Đã ghép{" "}
        {solved.length}/3.
      </p>
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          {cards.map((c, i) => (
            <button
              className="pair"
              key={i}
              aria-pressed={selected === i}
              disabled={solved.includes(i)}
              onClick={() => choose(i)}
            >
              {solved.includes(i) ? "✓ " : ""}
              {c.prompt}
            </button>
          ))}
        </div>
        <div>
          {order.map((i) => (
            <button
              className="pair"
              key={i}
              disabled={solved.includes(i)}
              onClick={() => {
                if (i !== selected) {
                  show("Chưa đúng cặp. Hãy thử lại nhé.");
                  return;
                }
                const next = [...solved, i];
                mark(next);
                show(cards[i].why);
                choose(cards.findIndex((_, j) => !next.includes(j)));
              }}
            >
              {cards[i].correct}
            </button>
          ))}
        </div>
      </div>
      <p role="status">{message}</p>
      {solved.length===3&&<Award correct={3} total={3}/>}{solved.length === 3 && (
        <button
          onClick={() => {
            deal(round(1).slice(0, 3));
            arrange(shuffle());
            choose(0);
            mark([]);
            show("");
          }}
        >
          Chơi lại
        </button>
      )}
    </section>
  );
}
