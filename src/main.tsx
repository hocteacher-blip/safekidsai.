import {Honor} from "./Honor";
import { Trophy } from "lucide-react";
import {ShareQR} from "./ShareQR";import { VisitorCounter } from "./VisitorCounter";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  House,
  Bot,
  BookOpen,
  Sprout,
  ShieldCheck,
  Gamepad2,
  ClipboardCheck,
  AudioLines,
  PhoneCall,
  Users,
  GraduationCap,
  ChartColumn,
  Wifi,
  WifiOff,
  LockKeyhole,
  BookCheck,
  Moon,
  Sun,
  Menu,
  ChevronRight,
  Sparkles,
  ArrowRight,
  Star,
} from "lucide-react";
import { Ask, Chat, Help } from "./Chat";
import { topics, books } from "./engines/knowledge";
import { lazy, Suspense } from "react";
const Learning = lazy(() =>
  import("./Learning").then((m) => ({ default: m.Learning })),
);
const Tests = lazy(() => import("./Study").then((m) => ({ default: m.Tests })));
const Records = lazy(() =>
  import("./Study").then((m) => ({ default: m.Records })),
);
import { Play } from "./Play";
import { read, save, score } from "./engines/privacy";
import "./style.css";
import "./phase05.css";
import "./color.css";
const labels = [
  "Trang chủ",
  "Trợ lý AI",
  ...topics,
  "Trò chơi",
  "Kiểm tra",
  "Giọng nói",
  "SOS 111",
  "Góc phụ huynh",
  "Góc giáo viên",
  "Tiến độ học tập",
  "Ngoại tuyến",
  "Quyền riêng tư",
  "Kiểm chứng",
  "Vinh danh",
];
const urls = [
  "/",
  "/tro-ly",
  "/khoa-hoc",
  "/day-thi",
  "/bao-ve",
  "/choi",
  "/kiem-tra",
  "/giong-noi",
  "/sos",
  "/phu-huynh",
  "/giao-vien",
  "/tien-do",
  "/offline",
  "/rieng-tu",
  "/kiem-chung",
  "/vinh-danh",
];
const icons = [
  House,
  Bot,
  BookOpen,
  Sprout,
  ShieldCheck,
  Gamepad2,
  ClipboardCheck,
  AudioLines,
  PhoneCall,
  Users,
  GraduationCap,
  ChartColumn,
  Wifi,
  LockKeyhole,
  BookCheck,
  Trophy,
];
function Home({ send }: { send: (q: string) => void }) {
  return (
    <>
      <div className="school05">
        <strong>
          <img src="/logo.svg" alt="" />
          SAFE KIDS AI
        </strong>{" "}
        Trường Tiểu học Quang Trung
      </div>
      <div className="hero">
<svg aria-hidden="true" className="skyArt" viewBox="0 0 440 340" preserveAspectRatio="xMaxYMid slice">
<g fill="none" strokeWidth="14">{["#ff6684","#ff9b41","#ffe456","#66e5af","#8793ff"].map((c,i)=><circle key={c} cx="457" cy="292" r={225-i*14} stroke={c}/>)}</g>
<g fill="#fff" opacity=".92"><path d="M64 340a44 44 0 0 1 62-40a64 64 0 0 1 106-14a38 38 0 0 1 66-13a61 61 0 0 1 96-42a46 46 0 0 1 56-17v126Z"/><path d="M52 75a19 19 0 0 1 20-19a28 28 0 0 1 54 2a18 18 0 0 1 19 17Z"/></g>
<g stroke="white" strokeWidth="3" strokeLinejoin="round" fill="#ffcf25"><path d="m304 18 8 13 15 2-10 12 3 15-15-7-14 7 2-15-11-11 15-3Z"/><path d="m129 120 7 15 15 6-15 6-7 15-6-15-15-6 15-6Z"/></g>
<path d="M150 44l12 12m214 121 10-13" stroke="#ff6092" strokeWidth="9" strokeLinecap="round"/>
</svg>
        <img src="/buddy.svg" alt="Robot Bảo Bảo vẫy tay" />
        <div className="intro">
          <span className="badge">
            <Sparkles size={16} /> HỌC CÙNG BẢO
          </span>
          <h1>
            Chào em, mình là <em>Bảo Bảo!</em>
          </h1>
          <p>Cùng học Khoa học, hiểu cơ thể và bảo vệ bản thân nhé!</p>
          <Ask submit={send} />
          <div className="prompts">
            {[8, 3, 17].map((i) => (
              <button key={i} onClick={() => send(books[i].question)}>
                {books[i].question}
              </button>
            ))}
          </div>
        </div>
      </div>
      <h2 className="heading">
        <BookOpen />
        Khám phá kiến thức
      </h2>
      <div className="cards">
        {topics.map((x, i) => (
          <Link key={x} to={urls[i + 2]}>
            <img alt="" src={"/" + i + ".svg"} />
            <h3>{x}</h3>
            <p>
              {
                [
                  "6 chủ đề thú vị",
                  "Lớn lên thật tự tin",
                  "An toàn mỗi ngày",
                ][i]
              }
            </p>
            <b>
              {i === 0
                ? "30 bài học"
                : `${books.filter((b) => b.topic === i).length} câu hỏi bổ trợ`}{" "}
              <ArrowRight size={17} />
            </b>
          </Link>
        ))}
      </div>
      <h2 className="heading">
        <Star />
        Vừa học vừa chơi
      </h2>
      <div className="grid md:grid-cols-2 gap-4">
        {[5, 6].map((n, i) => {
          const Icon = icons[n];
          return (
            <Link className="tile" to={urls[n]} key={n}>
              <Icon />
              <div>
                <h3>{i ? "Thử tài kiến thức" : "Trò chơi giáo dục"}</h3>
                {i ? "Làm bài kiểm tra 5 câu" : "5 cách chơi thú vị"}
              </div>
              <ChevronRight />
            </Link>
          );
        })}
      </div>
      <Honor/><h2 className="heading"><Users /> Đồng hành cùng em
      </h2>
      <div className="links05">
        {[1, 9, 10].map((i) => {
          const I = icons[i];
          return (
            <Link key={i} to={urls[i]}>
              <I />
              {labels[i]}
            </Link>
          );
        })}
      </div>
      <section>
        <h3>Giới thiệu đề tài</h3>
        <p>
          Ứng dụng trí tuệ nhân tạo nhận diện nguy cơ theo ngữ cảnh, hỗ trợ học
          tập môn Khoa học lớp 5 và bảo vệ học sinh tuổi dậy thì.
        </p>
      </section>
    </>
  );
}
function App() {
  const path = useLocation().pathname.replace(/\/+$/, "") || "/",
    n = Math.max(0, urls.indexOf(path)),
    nav = useNavigate();
  const [revision, refreshStudy] = useState(0);
  const [open, toggle] = useState(false),
    [dark, theme] = useState(false),
    [big, size] = useState(false),
    [online, net] = useState(navigator.onLine),
    [ready, cache] = useState(false),
    [done, learn] = useState(read),
    [result, grade] = useState(score),
    [error, warn] = useState(false);
  useEffect(() => {
    const sync = () => {
      learn(read());
      grade(score());
    };
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
    };
  }, []);
  const pending = useRef("");
  useEffect(() => {
    toggle(false);
    window.scrollTo(0, 0);
    pending.current = "";
    window.speechSynthesis?.cancel();
  }, [path]);
  useEffect(() => {
    const change = () => net(navigator.onLine);
    window.addEventListener("online", change);
    window.addEventListener("offline", change);
    if (import.meta.env.PROD && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => cache(true))
        .catch(() => cache(false));
    return () => {
      window.removeEventListener("online", change);
      window.removeEventListener("offline", change);
    };
  }, []);
  const [prepared, prepare] = useState<string>("");
  useEffect(() => {
    if (n !== 12 || !ready || !("caches" in window)) return;
    let live = true;
    async function load() {
      try {
        const key = (await caches.keys()).find((k) => k.startsWith("qt-"));
        if (!key) throw Error();
        const c = await caches.open(key);
        await Promise.all(
          ["/models/safe.json", "/models/lr.json"].map(async (path) => {
            if (!(await c.match(path))) await c.add(path);
          }),
        );
        if (live) prepare("Đã lưu hai tệp mô hình AI.");
      } catch {
        if (live) prepare("Chưa tải đủ mô hình AI.");
      }
    }
    load();
    return () => {
      live = false;
    };
  }, [ready, n, online]);
  function update(a: number[], s: number) {
    learn(a);
    grade(s);
    warn(!save(a, s));
  }
  function send(q: string) {
    pending.current = q;
    nav(urls[1]);
  }
  const drawer = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    drawer.current?.querySelector("a")?.focus();
    const close = () => toggle(false);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("resize", close);
      trigger.current?.focus();
    };
  }, [open]);
  const current = icons[n],
    Icon = current;
  return (
    <div
      className={dark ? "dark" : ""}
      onKeyDown={(e) => {
        if (e.key === "Escape") toggle(false);
      }}
    >
      {open && (
        <button
          aria-label="Đóng menu"
          className="shade"
          onClick={() => toggle(false)}
        />
      )}
      <aside ref={drawer} className={open ? "open" : ""}>
        <Link className="brand" to="/" onClick={() => toggle(false)}>
          <img src="/logo.svg" alt="" />
          SAFE KIDS <strong>AI</strong>
        </Link>
        {open && (
          <Link className="sos" to="/sos" onClick={() => toggle(false)}>
            SOS 111
          </Link>
        )}
        {[0,1,2,3,4,5,6,15,7,8,9,10,11,12,13,14].map((i) => {
          const label = labels[i];
          const I = icons[i];
          return (
            <div key={label}>
              {[2, 9, 12].includes(i) && (
                <small>
                  {i === 2 ? "HỌC & CHƠI" : i === 9 ? "ĐỒNG HÀNH" : "TIỆN ÍCH"}
                </small>
              )}
              {i !== 8 && (
                <NavLink to={urls[i]} onClick={() => toggle(false)}>
                  <I size={21} />
                  {label}
                </NavLink>
              )}
            </div>
          );
        })}
      </aside>
      <div className="shell" data-page={n} inert={open}>
        <header>
          <button
            ref={trigger}
            className="menu"
            aria-expanded={open}
            aria-label="Danh mục"
            onClick={() => toggle(!open)}
          >
            <Menu />
          </button>
          <b>
            <Icon />
            {labels[n]}
          </b>
          <div className="spacer" /><ShareQR paths={urls}/>
          <Link
            to="/offline"
            className="network"
            aria-label={online ? "Trực tuyến" : "Ngoại tuyến"}
          >
            {online ? <Wifi size={18} /> : <WifiOff />}
            <span>{online ? "Trực tuyến" : "Ngoại tuyến"}</span>
          </Link>
          <button
            aria-label="Cỡ chữ"
            aria-pressed={big}
            onClick={() => {
              document.documentElement.style.fontSize = big ? "16px" : "19px";
              size(!big);
            }}
          >
            A{big ? "−" : "+"}
          </button>
          <button aria-label="Sáng tối" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <Link className="sos" to="/sos">
            <PhoneCall size={19} />
            SOS 111
          </Link>
        </header>
        <main key={path}>
          <div className="skContest"><Trophy aria-hidden="true" size={17}/><span>CUỘC THI SÁNG TẠO THANH THIẾU NIÊN NHI ĐỒNG THÀNH PHỐ QUẢNG NINH LẦN THỨ XI, NĂM 2026 - 2027</span></div>
          {n > 0 && <h1>{labels[n]}</h1>}
          <Suspense fallback={<p>Đang tải học liệu…</p>}>
            {n === 0 && <Home send={send} />}
            {n === 7 && (
              <p>
                Nhấn mic để nhập, sau đó nhấn gửi. Chỉ dùng giọng tiếng Việt
                trên máy. Trình duyệt có thể chưa hỗ trợ.
              </p>
            )}
            {(n === 1 || n === 7) && <Chat initial={pending.current} />}
            {((n >= 2 && n <= 4) || n === 14) && (
              <Learning
                key={n}
                topic={n === 14 ? -1 : n - 2}
                done={done}
                mark={(i) => update([...done, i], result)}
              />
            )}
            {(n === 5 || n === 6) && (
              <Play key={n} quiz={n === 6} finish={(s) => update(done, s)} />
            )}
            {[4, 5, 6].includes(n) && <Tests key={"test-" + n} mode={n} />}
            {(n === 10 || n === 11) && (
              <Records
                key={[n, revision, ...done, result].join("-")}
                teacher={n === 10}
              />
            )}
            {n === 8 && <Help />}
            {n === 9 && (
              <section>
                <h2>Lắng nghe trước khi khuyên</h2>
                <p>
                  Chọn lúc yên tĩnh. Thử hỏi “Có thay đổi nào con muốn cùng tìm
                  hiểu không?” Hãy tôn trọng khi con chưa muốn nói. Giải thích
                  rằng từng bạn lớn lên khác nhau.
                </p>
                <h3>Khi con cần giúp</h3>
                <p>
                  Nếu con đột ngột né trường, khó ngủ hoặc thu mình, hãy hỏi nhẹ
                  nhàng, tránh suy diễn. Khi con kể về nguy hiểm, cảm ơn con,
                  bảo đảm an toàn, không tra hỏi. Nhờ chuyên gia hoặc gọi 111.
                </p>
                <p>
                  Cùng con lên lịch ngủ, vận động và ăn uống đa dạng. Chuẩn bị
                  đồ vệ sinh cá nhân và hướng dẫn con tìm nhân viên y tế khi
                  cần. Cùng con xem cài đặt riêng tư. Đừng ép con đưa nhật ký,
                  ảnh hay nội dung trò chuyện lên mạng.
                </p>
                <Link to="/kiem-chung">Xem nguồn tham khảo</Link>
              </section>
            )}
            {n === 10 && (
              <section>
                <h2>Tiết học 20 phút</h2>
                <p>
                  Chỉ dùng tài liệu đã được trường duyệt. Trong 5 phút đầu, cùng
                  đọc bài về ranh giới. Hỏi “Làm sao biết bạn muốn được ôm?”
                </p>
                <p>
                  10 phút theo nhóm với thẻ giả định “Bạn đăng ảnh chưa xin
                  phép”. Viết hai cách phản hồi, chọn cách tôn trọng quyền riêng
                  tư và giải thích. Không mời kể chuyện thật.
                </p>
                <p>
                  5 phút cuối, mở Kiểm tra, chọn đáp án và xem giải thích. Thử
                  nghiệm cần đồng thuận, quyền dừng và người phụ trách bảo vệ
                  trẻ. Chỉ tổng hợp điểm ẩn danh trước và sau.
                </p>
                <Link to="/kiem-chung">Xem nguồn tham khảo</Link>
              </section>
            )}
            {n === 11 && (
              <section>
                <h2>
                  {done.length}/{books.length} bài đã học
                </h2>
                <progress
                  value={done.length}
                  max={books.length}
                  aria-label="Bài đã hoàn thành"
                />
                {topics.map((t, i) => (
                  <p key={t}>
                    {t} · {done.filter((j) => books[j].topic === i).length} bài
                  </p>
                ))}
                Điểm gần nhất · {result < 0 ? "Chưa làm bài" : result + "/5"}
              </section>
            )}
            {n === 12 && (
              <section>
                <h2>{online ? "Đang có kết nối" : "Đang ngoại tuyến"}</h2>
                {(
                  <>
                    {ready && prepared
                      ? "Đã cài bộ nhớ ngoại tuyến. " + prepared
                      : "Chưa xác nhận bộ nhớ ngoại tuyến. Hãy kết nối và tải lại bản triển khai."}
                    <p>
                      Mở trang này khi có mạng để tải thêm hai mô hình cho trợ
                      lý AI. Sau lần tải đầy đủ, có thể mở lại cẩm nang, trò
                      chơi, kiểm tra và hướng dẫn SOS trên cùng trình duyệt. Xóa
                      dữ liệu trang có thể làm mất bản tải. Giọng nói phụ thuộc
                      thiết bị.
                    </p>
                  </>
                )}
              </section>
            )}
            {n === 13 && (
              <section>
                <h2>Dữ liệu của em</h2>
                <p>
                  Không quảng cáo hay tài khoản. Bộ đếm truy cập chỉ dùng mã
                  phiên ngẫu nhiên và số liệu tổng hợp. Câu hỏi chỉ ở bộ nhớ
                  tạm, mất khi xóa phiên hoặc rời trang. Không nhập thông tin
                  riêng tư. Mic chỉ chạy khi em nhấn và có nhận dạng trên máy.
                  Website không ghi âm.
                </p>
                <p>
                  Nếu em chọn gửi điểm, tên, lớp và điểm sẽ hiển thị công khai. Ba hạng cao nhất mỗi tháng được lưu đến ngày 5/9 bắt đầu năm học mới. Trình duyệt lưu mã bài hoàn thành và điểm, số lượt luyện và mã
                  câu sai trên thiết bị. Người dùng chung máy có thể xem. Bộ nhớ
                  ngoại tuyến chỉ giữ tệp ứng dụng. Nhà cung cấp web có thể xử
                  lý IP và đường dẫn tải trang.
                </p>
              </section>
            )}
            {(n === 11 || n === 13) && (
              <button
                onClick={() => {
                  if (confirm("Xóa tiến độ và điểm trên máy? Điểm đã gửi lên bảng vinh danh vẫn được giữ đến hết kỳ.")) {
                    try {
                      localStorage.removeItem("qt-study3");localStorage.removeItem("sk-honor-v1");
                      update([], -1);
                      refreshStudy((v) => v + 1);
                    } catch {
                      alert("Không thể xóa trên máy này");
                    }
                  }
                }}
              >
                Xóa toàn bộ dữ liệu học tập
              </button>
            )}
            {error && <p role="alert">Không thể cập nhật bộ nhớ trên máy.</p>}
          </Suspense>
          {(n===11 || n===15)&&<Honor/>}<VisitorCounter path={path} />
          <footer className="skFoot"><div className="skMotto"><strong>SAFE KIDS AI · Hiểu cơ thể mình, tự tin lớn lên</strong><span>Cùng Bảo Bảo học cách chăm sóc bản thân, tôn trọng ranh giới và tìm người lớn tin cậy khi cần giúp đỡ.</span></div>
            SAFE KIDS AI V3 · Trường Tiểu học Quang Trung · Nhóm tác giả các bạn học sinh lớp 5A5 cơ sở 2
            <br />
            Bảo Bảo không thay thế người lớn, giáo viên, bác
            sĩ hoặc chuyên gia bảo vệ trẻ em.{" "}
            <Link to="/sos">Cần giúp đỡ?</Link>
          </footer>
        </main>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);



