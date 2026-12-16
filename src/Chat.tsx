import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Send, PhoneCall } from "lucide-react";
import {
  studyCommand,
  converse,
  type Reply,
  type Topic,
} from "./engines/dialog";
import { answer } from "./engines/ai";
import { classify } from "./engines/safety";
import { books } from "./engines/knowledge";
import { Reader, MicButton } from "./voice";
let loading: Promise<ArrayBuffer | null> | undefined;
function modelBytes() {
  return (loading ??= fetch("/models/lr.json", {
    credentials: "same-origin",
    redirect: "error",
    signal: AbortSignal.timeout(1800),
  })
    .then((r) => {
      if (!r.ok) throw Error();
      return r.arrayBuffer();
    })
    .catch(() => {
      loading = undefined;
      return null;
    }));
}
export function Help() {
  return (
    <section className="help">
      <h2>Tổng đài Quốc gia Bảo vệ Trẻ em</h2>
      <a className="sos" href="tel:111">
        <PhoneCall /> Gọi 111
      </a>
      <p>
        Ở Việt Nam, nếu đang nguy hiểm, đến nơi có người an toàn và nhờ người
        lớn tin cậy gọi <a href="tel:113">113 (công an)</a> hoặc{" "}
        <a href="tel:115">115 (cấp cứu y tế)</a> khi cần. Nếu người đầu tiên
        chưa giúp, hãy tìm người khác.
      </p>
      Trang này không tự gọi hay gửi thông tin. Cuộc gọi cần có sóng điện thoại.
    </section>
  );
}
export function Ask({ submit }: { submit: (q: string) => void }) {
  const [q, set] = useState("");
  useEffect(() => {
    const clear = () => set("");
    window.addEventListener("pagehide", clear);
    window.addEventListener("popstate", clear);
    return () => {
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("popstate", clear);
    };
  }, []);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) {
          submit(q.trim().slice(0, 300));
          set("");
        }
      }}
    >
      <input
        aria-label="Câu hỏi"
        autoComplete="off"
        spellCheck={false}
        maxLength={300}
        placeholder="Nhập câu hỏi..."
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <MicButton input={set} />
      <button className="primary" aria-label="Gửi câu hỏi">
        <Send size={21} />
      </button>
    </form>
  );
}
export function Chat({ initial }: { initial: string }) {
  const id = Number(new URLSearchParams(window.location.search).get("bai"));
  const [q, set] = useState(id >= 1 && id <= 30 ? "Bài " + id : initial),
    [request, restart] = useState(0),
    [a, show] = useState<Reply>(),
    context = useRef<Topic | undefined>(undefined),
    work = useRef<Worker | null>(null);
  useEffect(() => {
    const reset = () => {
      context.current = undefined;
      work.current?.terminate();
      show(undefined);
      set("");
      window.speechSynthesis?.cancel();
    };
    window.addEventListener("pagehide", reset);
    window.addEventListener("popstate", reset);
    return () => {
      window.removeEventListener("pagehide", reset);
      window.removeEventListener("popstate", reset);
    };
  }, []);
  useEffect(() => {
    if (!q) return;

    const respond = (base: Reply) => {
      const next = converse(q, base, context.current);
      context.current = next.topic;
      show(next);
    };
    if (studyCommand(q, context.current)) {
      respond({
        ...answer(q, false),
        level: 1,
        analysis: "Luyện tập trên máy",
      });
      return;
    }
    const rule = classify(q);
    if (rule.level === 3) {
      context.current = undefined;
      show(answer(q, false));
      return;
    }
    if (rule.level === 2 && rule.score !== 30) show(answer(q, false));
    let active = true;
    const fallback = () => {
      if (!active) return;
      active = false;
      clearTimeout(timer);
      work.current?.terminate();
      respond({ ...answer(q), model: false });
    };
    const timer = setTimeout(fallback, 2500);
    try {
      const w = new Worker(new URL("./worker.ts", import.meta.url), {
        type: "module",
      });
      work.current = w;
      w.onmessage = (e) => {
        if (!active) return;
        active = false;
        clearTimeout(timer);
        respond(e.data);
        w.terminate();
      };
      w.onerror = fallback;
      void modelBytes().then((bytes) => {
        if (active) w.postMessage({ q, bytes });
      });
    } catch {
      fallback();
    }
    return () => {
      active = false;
      clearTimeout(timer);
      work.current?.terminate();
    };
  }, [q, request]);
  function ask(s: string) {
    if (!s) context.current = undefined;
    window.speechSynthesis?.cancel();
    show(undefined);
    set(s);
    restart((previous) => previous + 1);
  }
  const b = a && books[a.i];
  return (
    <>
      <div className={q ? "askPanel hasReply" : "askPanel"}>
        <div className="assistantIntro">
          {!q && <img src="/buddy.svg" alt="" />}
          <div>
            <h2>Em muốn tìm hiểu điều gì?</h2>
            <p>
              Bảo Bảo tìm câu trả lời trong 30 bài học ngay trên máy. Đừng nhập
              tên, địa chỉ hay số điện thoại.
            </p>
          </div>
        </div>
        <Ask key={request} submit={ask} />
        <div className="prompts">
          {!q && (
            <>
              <button onClick={() => ask("Vì sao cốc nước đá đổ mồ hôi?")}>
                🧊 Cốc nước đá đổ mồ hôi?
              </button>
              <button onClick={() => ask("Đố vui khoa học")}>
                🎯 Đố vui khoa học
              </button>
            </>
          )}
          {[3, 8, 17].map((i) => (
            <button key={i} onClick={() => ask(books[i].question)}>
              {books[i].question}
            </button>
          ))}
        </div>
      </div>
      {q && (
        <section className="response" aria-live="polite">
          {a?.level === 1 && <b>{q}</b>}
          {a && (
            <div className="replyTitle">
              <span>{["", "Xanh · ", "Vàng · ", "Đỏ · "][a.level]}</span>
              {a.level === 1
                ? "Bảo Bảo trả lời"
                : a.level === 3
                  ? "Tìm người lớn giúp ngay"
                  : "Cùng tìm sự hỗ trợ"}
            </div>
          )}
          <p>{a?.message ?? "Đang tìm bài…"}</p>
          {a?.topic && <small>Gợi ý học tập · Chờ giáo viên thẩm định</small>}
          {a?.ideas && (
            <div className="prompts">
              {[...(a.choices ?? []), ...a.ideas].map((x) => (
                <button key={x} onClick={() => ask(x)}>
                  {x}
                </button>
              ))}
            </div>
          )}
          {a?.level === 1 && !!a.lesson && (
            <p>
              <Link to={"/khoa-hoc#bai-" + a.lesson}>
                Mở bài {a.lesson} và luyện tập
              </Link>{" "}
              <button onClick={() => ask("Bài " + a.lesson)}>
                Xem kiến thức trọng tâm
              </button>
            </p>
          )}
          {b && (
            <details>
              <summary>
                {b.question} · {b.status}
              </summary>
              <small>Nguồn đề xuất để đối chiếu · {b.source}</small>
              <Link className="lessonLink" to={"/kiem-chung#" + b.id}>
                Mở bài để đối chiếu →
              </Link>
            </details>
          )}
          {a && a.level > 1 && <Help />}
          {a && (
            <small className="analysis">
              {a.model
                ? "AI trên máy · " + a.analysis
                : a.model === false
                  ? "Đang dùng học liệu và quy tắc trên máy."
                  : a.reason}
            </small>
          )}
          {a && <Reader text={a.message} />}
          <button onClick={() => ask("")}>Xóa phiên</button>
        </section>
      )}
    </>
  );
}
