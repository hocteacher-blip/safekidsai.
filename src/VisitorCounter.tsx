import { useEffect, useState } from "react";
import "./visitor.css";
type Stats = {
  available: boolean;
  total: number;views?:number;
  online: number;
  today: number;
  yesterday: number;
  week: number;
  month: number;
  days: { date: string; count: number }[];
  pages: string[];
};
let session = "";
function id() {
  if (!session) {
    try {
      session = sessionStorage.getItem("sk-visit") || crypto.randomUUID();
      sessionStorage.setItem("sk-visit", session);
    } catch {
      session = crypto.randomUUID();
    }
  }
  return session;
}
async function request(action: string, page?: string) {
  const response = await fetch(
    "/api/analytics/" + action,
    page === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: id(), page }),
          cache: "no-store",
        },
  );
  if (!response.ok) {const body=await response.json().catch(()=>({}));throw Error(body.reason||"Unavailable")}
  return response.json();
}
export function VisitorCounter({ path }: { path: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [notice,msg]=useState("Đang tải thống kê…")
  const [writeError,warn]=useState(false)
  useEffect(()=>{
    if(import.meta.env.MODE!=="vercel"&&import.meta.env.MODE!=="private-preview"){msg("Bộ đếm chỉ hoạt động trên máy chủ.");return}
    let active=true,recorded=false;
    const refresh = async () => {
      if (document.hidden) return;
      try {
        if(!recorded){try{await request("visit",path);recorded=true;if(active)warn(false)}catch{if(active)warn(true)}}
        const data = await request("stats");
        if (active) setStats(data.available ? data : null);
      } catch(e) { if(active){setStats(null);msg(e instanceof Error&&e.message==="missing_config"?"Máy chủ chưa cấu hình bộ đếm.":"Chưa kết nối được bộ đếm. Hệ thống sẽ thử lại sau 10 giây.")}
      }
    };
    const beat = () => {
      if (!document.hidden) void request("heartbeat", "").catch(() => {});
    };
    const visible = () => {
      if (!document.hidden) {
        beat();
        void refresh();
      }
    };
    void refresh();
    const a = window.setInterval(refresh, 10000),
      b = window.setInterval(beat, 20000);
    document.addEventListener("visibilitychange", visible);
    return () => {
      active = false;
      clearInterval(a);
      clearInterval(b);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [path]);
  const items = stats
    ? ([
        ["Đang trực tuyến", stats.online],
        ["Tổng lượt truy cập", stats.total],["Lượt xem trang",stats.views??stats.pages.reduce((n,x,i)=>i%2?n+Number(x):n,0)],
        ["Hôm nay", stats.today],
        ["Hôm qua", stats.yesterday],
        ["Tuần này", stats.week],
        ["Tháng này", stats.month],
      ] as const)
    : [];
  return (
    <div
      role="region"
      className="visitor-counter"
      aria-label="Thống kê truy cập"
    >
      <h3>Thống kê truy cập</h3>
      {stats ? (
        <div className="visitor-grid">
          {items.map(([label, value], i) => (
            <div key={label}>
              <span>
                {i === 0 && <i className="visitor-dot" />}
                {label}
              </span>
              <strong>{value.toLocaleString("vi-VN")}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p role="status">{notice}</p>
      )}
      {stats && (
        <details>
          <summary>30 ngày và lượt xem từng trang</summary>
          {stats.days.map((d) => (
            <p key={d.date}>
              {d.date} · {d.count}
            </p>
          ))}
          <h4>Lượt xem</h4>
          {stats.pages.map((v, i) =>
            i % 2 ? null : (
              <p key={v}>
                {v} · {stats.pages[i + 1]}
              </p>
            ),
          )}
        </details>
      )}
      {stats&&writeError&&<p>Chưa ghi được lượt xem này.</p>}{stats&&<small>
        Phiên truy cập ẩn danh · Cập nhật mỗi 10 giây · Giờ Việt Nam
      </small>}
    </div>
  );
}
