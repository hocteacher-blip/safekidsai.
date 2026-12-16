import {Award} from "./Honor";
import { Match } from "./Match";
import { useState } from "react";
import { round, modes } from "./engines/quiz";
export function Play({
  quiz,
  finish,
}: {
  quiz: boolean;
  finish: (n: number) => void;
}) {
  const [mode, set] = useState(quiz ? -1 : 0),
    [deck, deal] = useState(() => round(mode)),
    [at, go] = useState(0),
    [picked, pick] = useState(""),
    [points, add] = useState(0),
    [missed, review] = useState<number[]>([]),
    [branch, step] = useState(false);
  function reset(n: number) {
    set(n);
    deal(round(n));
    review([]);
    go(0);
    pick("");
    add(0);
    step(false);
  }
  const card = deck[at],
    ok = picked === card?.correct;
  return (
    <>
      {!quiz &&
        modes.map((x, i) => (
          <button
            key={x}
            aria-pressed={i === mode}
            disabled={i === mode}
            onClick={() => reset(i)}
          >
            {x}
          </button>
        ))}
      {mode === 1 ? (
        <Match />
      ) : (
        <section>
          <small>Dữ liệu tổng hợp • Chờ duyệt</small>
          {card ? (
            <>
              <h3>
                {mode === 4 ? "🚩 Chặng" : "Câu"} {at + 1}/5 · {points*10} điểm
              </h3>
              {mode === 4 && (
                <div aria-label="Bản đồ hành trình">
                  {deck.map((_, i) => (
                    <span key={i}>
                      {i < at ? "✅" : i === at ? "🚩" : "○"} {i + 1}　
                    </span>
                  ))}
                </div>
              )}
              <progress aria-label="Số câu hoàn thành" value={at} max={5} />
              <h2>{card.title}</h2>
              {card.choices.map((c) => (
                <button
                  key={c}
                  disabled={!!picked}
                  onClick={() => {
                    pick(c);
                    if (c === card.correct) add(points + 1);
                  }}
                >
                  {c}
                </button>
              ))}
              {picked && (
                <div role="status">
                  <p>
                    {ok ? "Chính xác!" : "Đáp án gợi ý — " + card.correct + "."}{" "}
                    {card.why}
                  </p>
                  {mode === 3 && !branch ? (
                    <>
                      <h3>
                        {ok
                          ? "Bạn cũng gặp tình huống này. Em làm gì?"
                          : "Em còn phân vân. Em sẽ tìm ai?"}
                      </h3>
                      <button onClick={() => step(true)}>
                        {ok ? "Cùng bạn tìm người lớn" : "Nhờ cô giáo"}
                      </button>
                      <button
                        onClick={() => {
                          pick("");
                          if (ok) add(points - 1);
                        }}
                      >
                        Thử lại từ đầu tình huống
                      </button>
                    </>
                  ) : (
                    <button
                      className="primary"
                      onClick={() => {
                        if (!ok) review([...missed, at]);
                        if (at === 4 && quiz) finish(points);
                        go(at + 1);
                        pick("");
                        step(false);
                      }}
                    >
                      {at === 4 ? "Xem kết quả" : "Tiếp tục"}
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <h2>Hoàn thành · {points}/5 câu đúng</h2>
              <Award correct={points} total={5}/><button onClick={() => reset(mode)}>Làm lại</button>
              {missed.length > 0 && (
                <div className="corrections">
                  <h3>Cùng xem lại {missed.length} câu</h3>
                  {missed.map((i) => (
                    <details key={i}>
                      <summary>
                        {i + 1}. {deck[i].title}
                      </summary>
                      <p>
                        <b>Gợi ý · {deck[i].correct}</b>
                      </p>
                      {deck[i].why}
                    </details>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}
