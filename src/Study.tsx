import {Award} from "./Honor";
import { useState } from "react";
import { all, units, cases, bank, plans, mix, exam, type Item } from "./bank";
import { norm } from "./engines/safety";
const key = "qt-study3";
function initial() {
  return {
    done: [] as number[],
    miss: [] as string[],
    scores: [] as number[],
    count: 0,
    right: 0,
  };
}
function read() {
  try {
    const a = JSON.parse(localStorage.getItem(key) || "null");
    if (
      a &&
      [a.done, a.miss, a.scores].every(Array.isArray) &&
      Number.isInteger(a.count) &&
      Number.isInteger(a.right) &&
      a.right >= 0 &&
      a.right <= a.count &&
      a.scores.length <= 50 &&
      a.scores.every(
        (x: unknown) =>
          Number.isInteger(x) && Number(x) >= 0 && Number(x) <= 100,
      ) &&
      a.done.length <= 30 &&
      a.done.every((x: unknown) => units.some((u) => u.id === x)) &&
      a.miss.length <= all.length &&
      a.miss.every((x: unknown) => all.some((u) => u.id === x))
    )
      return a as ReturnType<typeof initial>;
  } catch {
    return initial();
  }
  return initial();
}
function save(a: ReturnType<typeof initial>) {
  try {
    localStorage.setItem(key, JSON.stringify(a));
  } catch {
    window.alert("Không lưu được kết quả trên máy này.");
  }
}
export function Complete({ id }: { id: number }) {
  const [ok, set] = useState(read().done.includes(id));
  return (
    <button
      disabled={ok}
      onClick={() => {
        const a = read();
        if (!a.done.includes(id)) a.done.push(id);
        save(a);
        set(true);
      }}
    >
      {ok ? "✓ Đã học bài " + id : "Hoàn thành bài " + id}
    </button>
  );
}
function Question({ q, finish }: { q: Item; finish: (ok: boolean) => void }) {
  const [opts] = useState(() => mix(q.options)),
    [pick, set] = useState<string[]>([]),
    [sent, send] = useState(false);
  const ordered = ["Sắp xếp", "Ghép nối"].includes(q.kind),
    multi = q.key.length > 1;
  const ok =
    pick.length === q.key.length &&
    pick.every((v, i) => (ordered ? q.key[i] === v : q.key.includes(v)));
  return (
    <fieldset>
      <legend>
        {q.kind} · {q.level}
      </legend>
      <h3>{q.prompt}</h3>
      {opts.map((v) => (
        <button
          key={v}
          disabled={sent}
          aria-pressed={pick.includes(v)}
          onClick={() =>
            set(
              pick.includes(v)
                ? pick.filter((x) => x !== v)
                : multi
                  ? [...pick, v]
                  : [v],
            )
          }
        >
          {pick.includes(v)
            ? ordered
              ? pick.indexOf(v) + 1 + ". "
              : "✓ "
            : ""}
          {v}
        </button>
      ))}
      <p />
      <button
        className="primary"
        disabled={!pick.length || sent}
        onClick={() => {
          send(true);
          finish(ok);
        }}
      >
        Chấm câu này
      </button>
      {sent && (
        <div role="status">
          <b>{ok ? "Chính xác!" : "Cùng xem lại nhé."}</b>
          <p>Đáp án · {q.key.join(" → ")}</p>
          {q.why}
        </div>
      )}
    </fieldset>
  );
}
export function Run({ items }: { items: Item[] }) {
  const [results, set] = useState<boolean[]>([]),
    [index, next] = useState(0);
  const q = items[index],
    score = results.filter(Boolean).length;
  return (
    <section className="study">
      <b>
        Câu {index + 1}/{items.length} · Đúng {score}
      </b>
      <Question
        key={q.id}
        q={q}
        finish={(ok) => {
          const a = read();
          a.count++;
          if (ok) a.right++;
          a.miss = a.miss.filter((x) => x !== q.id);
          if (!ok) a.miss.push(q.id);
          if (index + 1 === items.length)
            a.scores = [
              Math.round((100 * (score + Number(ok))) / items.length),
              ...a.scores,
            ].slice(0, 50);
          save(a);
          set([...results, ok]);
        }}
      />
      {results.length > index &&
        (index + 1 < items.length ? (
          <button onClick={() => next(index + 1)}>Câu tiếp theo</button>
        ) : (
          <>
            <h3>
              Kết quả {score}/{items.length}
            </h3>
            <Award correct={score} total={items.length}/>{["Nhận biết", "Thông hiểu", "Vận dụng"].map((l) => {
              const n = items.filter((x) => x.level === l).length;
              return n ? (
                <p key={l}>
                  {l} ·{" "}
                  {items.filter((x, i) => x.level === l && results[i]).length}/
                  {n}
                </p>
              ) : null;
            })}
            {items.map(
              (x, i) =>
                !results[i] && (
                  <details key={x.id}>
                    <summary>
                      Ôn bài {x.lesson} · {x.prompt}
                    </summary>
                    {x.key.join(" → ")}. {x.why}
                  </details>
                ),
            )}
            <button
              onClick={() => {
                set([]);
                next(0);
              }}
            >
              Làm lại
            </button>
          </>
        ))}
    </section>
  );
}
export function Tests({ mode }: { mode: number }) {
  const [plan, set] = useState(0),
    [items, start] = useState<Item[]>([]),
    [round, bump] = useState(0);
  const groups = [...new Set(cases.map((x) => x.group!))];
  const choices =
    mode === 6
      ? plans
      : mode === 4
        ? groups
        : [
            "Thử thách an toàn",
            "Hành trình tuổi dậy thì",
            "Đúng hay sai",
            "Ghép thẻ kiến thức",
          ];
  function play() {
    start(
      mode === 6
        ? exam(plan)
        : mode === 4
          ? cases.filter((x) => x.group === groups[plan])
          : mix(
              plan === 0
                ? cases
                : plan === 1
                  ? exam(1)
                  : bank.filter(
                      (x) =>
                        x.kind === (plan === 2 ? "Đúng hoặc sai" : "Ghép nối"),
                    ),
            ).slice(0, 5),
    );
    bump(round + 1);
  }
  return (
    <section className="study">
      <h2>
        {mode === 6
          ? "Kiểm tra theo chương trình"
          : mode === 4
            ? "100 tình huống giả định"
            : "Thử thách 5 câu"}
      </h2>
      <p>
        Chờ thẩm định · Chọn thẻ rồi chấm từng câu. Nhấn lại để bỏ chọn. Không
        cần kể chuyện thật.
      </p>
      <select
        aria-label="Chọn nội dung"
        value={plan}
        onChange={(e) => {
          set(+e.target.value);
          start([]);
        }}
      >
        {choices.map((v, i) => (
          <option key={i} value={i}>
            {v}
          </option>
        ))}
      </select>
      <button onClick={play}>
        {items.length ? "Tạo lượt mới" : "Bắt đầu luyện"}
      </button>
      {!!items.length && <Run key={round} items={items} />}
    </section>
  );
}
export function Records({ teacher = false }) {
  const a = read(),
    [q, set] = useState(""),
    [retry, start] = useState<Item[]>([]),
    [flags, flag] = useState<string[]>([]);
  const wrong = all.filter((x) => a.miss.includes(x.id));
  return (
    <section className="study">
      <h2>Khoa học 5 · {a.done.length}/30 bài</h2>
      <progress value={a.done.length} max={30} />
      <p>
        Chủ đề đã học ·{" "}
        {[
          ...new Set(
            units.filter((x) => a.done.includes(x.id)).map((x) => x.theme),
          ),
        ].join(", ") || "Chưa có"}
      </p>
      <p>
        Máy này · {a.right}/{a.count} câu đúng · Điểm gần đây (%){" "}
        {a.scores.join(", ") || "—"}
      </p>
      {a.scores.includes(100) && <b>★ Đã hoàn thành một lượt đúng toàn bộ</b>}
      {teacher ? (
        <>
          <a
            download="tong-hop.csv"
            href={
              "data:text/csv;charset=utf-8," +
              encodeURIComponent(
                "lessons,attempts,correct,review\n" +
                  [a.done.length, a.count, a.right, wrong.length].join(","),
              )
            }
          >
            Xuất thống kê máy này (CSV)
          </a>
          <h3>Tra cứu để thẩm định · Chưa duyệt</h3>
          <p>
            Đánh dấu câu cần sửa trước khi rời trang. Phiếu rà soát không thay
            đổi trạng thái phê duyệt.
          </p>
          {flags.length > 0 && (
            <p>
              <a
                download="can-sua.csv"
                href={
                  "data:text/csv;charset=utf-8," +
                  encodeURIComponent("question_id\n" + flags.join("\n"))
                }
              >
                Tải {flags.length} mã cần sửa
              </a>
            </p>
          )}
          <input
            placeholder="Từ khóa hoặc tên bài"
            value={q}
            onChange={(e) => set(e.target.value)}
          />
          {all
            .filter((x) =>
              norm(
                units[x.lesson - 1].title + " " + x.prompt + " " + x.why,
              ).includes(norm(q)),
            )
            .map((x) => (
              <details key={x.id}>
                <summary>
                  {x.id} · {x.prompt}
                </summary>
                {x.options.join(" / ")}
                <p>Đáp án · {x.key.join(" → ")}</p>
                {x.why}
                <p>
                  <label>
                    <input
                      type="checkbox"
                      checked={flags.includes(x.id)}
                      onChange={(e) =>
                        flag(
                          e.target.checked
                            ? [...flags, x.id]
                            : flags.filter((v) => v !== x.id),
                        )
                      }
                    />{" "}
                    Cần sửa
                  </label>
                </p>
              </details>
            ))}
        </>
      ) : (
        (wrong.length > 0 || retry.length > 0) && (
          <>
            <button disabled={!wrong.length} onClick={() => start(wrong)}>
              Ôn {wrong.length} câu sai
            </button>
            {retry.length > 0 && (
              <Run key={retry.map((x) => x.id).join()} items={retry} />
            )}
          </>
        )
      )}
    </section>
  );
}
