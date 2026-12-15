import Curriculum from "./Curriculum";
import { books, topics } from "./engines/knowledge";
import questions from "../data/question-bank.json";
import { useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { norm } from "./engines/safety";
export function Learning({
  topic,
  done,
  mark,
}: {
  topic: number;
  done: number[];
  mark: (i: number) => void;
}) {
  const [q, set] = useState("");
  const { hash } = useLocation();
  const target = books.find((b) => "#" + b.id === hash)?.id;
  useEffect(() => {
    if (!target) return;
    const task = requestAnimationFrame(() => {
      document.getElementById(target)?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(task);
  }, [target]);
  const list = books
    .map((b, i) => ({ ...b, i }))
    .filter(
      (b) =>
        (topic < 0 || topic === b.topic) &&
        norm(b.id + " " + b.question + " " + b.keywords).includes(norm(q)),
    );
  return (
    <>
      <Curriculum topic={topic} />
      <h2>Hỏi đáp bổ trợ</h2>
      <p>
        Học cùng người lớn. Kiểm tra trạng thái từng bài trước khi dùng. Nguồn
        trong bản nháp chỉ để đối chiếu.
      </p>
      <div className="learnMeter">
        <b>
          {
            books.filter(
              (b, i) => (topic < 0 || topic === b.topic) && done.includes(i),
            ).length
          }{" "}
          / {books.filter((b) => topic < 0 || b.topic === topic).length} bài đã
          học
        </b>
        <span>{list.length} bài hiển thị</span>
      </div>
      <input
        placeholder="Tìm theo câu hỏi hoặc mã bài"
        aria-label="Tìm bài"
        value={q}
        maxLength={80}
        onChange={(e) => set(e.target.value)}
      />
      {!list.length && <p>Chưa tìm thấy bài phù hợp.</p>}
      {list.map((b) => (
        <details
          className="lesson"
          id={b.id}
          open={b.id === target || undefined}
          key={b.id}
        >
          <summary>
            {done.includes(b.i) && "✓ "}
            {b.question}
            <span className="reviewState">
              {b.status === "Đã duyệt" ? "Đã duyệt" : "Chờ duyệt"}
            </span>
          </summary>
          <p>{b.answer}</p>
          <small>
            {b.id} · {topics[b.topic]} · {b.source} · {b.updated} · v{b.version}{" "}
            · {b.status}
          </small>
          {questions.some((x) => x.related === b.id) && (
            <div className="discuss">
              <b>Cùng thảo luận · Chờ duyệt</b>
              <ul>
                {questions
                  .filter((x) => x.related === b.id)
                  .map((x) => (
                    <li key={x.id}>{x.question}</li>
                  ))}
              </ul>
            </div>
          )}
          <br />
          <button disabled={done.includes(b.i)} onClick={() => mark(b.i)}>
            {done.includes(b.i) ? "Đã học" : "Hoàn thành bài"}
          </button>
        </details>
      ))}
    </>
  );
}
