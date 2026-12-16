import { useState } from "react";
import { Reader } from "./voice";
import { units, bank } from "./bank";
import { Complete, Run } from "./Study";
import { Link, useLocation } from "react-router-dom";
export default function Course({ topic }: { topic: number }) {
  const hash = useLocation().hash;
  const [active, set] = useState(
    hash.startsWith("#bai-") ? Number(hash.slice(5)) : 0,
  );
  return (
    <section className="study">
      <h2>Khoa học 5 · Kết nối tri thức với cuộc sống</h2>
      <p>
        Học liệu chờ giáo viên thẩm định. Mốc trang lấy từ danh mục có sẵn, cần
        kiểm tra lại với sách gốc.
      </p>
      {topic === 1 && (
        <article>
          <h3>Góc chăm sóc bản thân · Mở rộng</h3>
          <p>
            Ở tuổi dậy thì, cả bạn nam và bạn nữ có thể cao nhanh, đổ mồ hôi
            nhiều hơn và nổi mụn. Một số bạn nam có mộng tinh khi ngủ. Nhiều bạn
            nữ bắt đầu có kinh. Mỗi người có nhịp phát triển riêng. Đừng trêu
            chọc hoặc so sánh cơ thể bạn.
          </p>
          <details>
            <summary>Nếu kỳ kinh đến ở trường thì sao?</summary>Em có thể xin cô
            giáo hoặc nhân viên y tế một miếng băng vệ sinh. Thay băng đều đặn
            và khi bị ướt, gói bỏ vào thùng rác, rửa tay trước và sau khi thay.
            Nếu đau nhiều hoặc lo lắng, nhờ người lớn đưa em gặp nhân viên y tế.
          </details>
          <details>
            <summary>Nếu giọng em bỗng thay đổi?</summary>Giọng có lúc cao, lúc
            thấp khi thanh quản phát triển. Nói với tốc độ thoải mái. Nếu ai
            trêu, em có thể nói “Mình không thích trò đùa này” và tìm thầy cô hỗ
            trợ.
          </details>
          <details>
            <summary>Khi thấy buồn hoặc tự ti?</summary>Thử gọi tên cảm xúc, thở
            chậm và chia sẻ với người em tin. Rửa mặt nhẹ nhàng, không nặn mụn.
            Ăn nhiều loại thực phẩm, chơi môn em thích và đi ngủ đúng giờ. Nếu
            nỗi buồn kéo dài, hãy nhờ người lớn tìm hỗ trợ chuyên môn.
          </details>
        </article>
      )}
      {[
        "Chất",
        "Năng lượng",
        "Thực vật và động vật",
        "Vi khuẩn",
        "Con người và sức khoẻ",
        "Sinh vật và môi trường",
      ].map((name, i) => {
        const list = units.filter(
          (x) =>
            x.theme === i + 1 &&
            (topic === 1
              ? [22, 23, 24, 25, 27].includes(x.id)
              : topic === 2
                ? [26, 27].includes(x.id)
                : true),
        );
        return list.length ? (
          <div key={name}>
            <h3>
              {i + 1}. {name}
            </h3>
            {list.map((x) => (
              <details
                key={x.id}
                className="lesson"
                id={"bai-" + x.id}
                open={active === x.id}
                onToggle={(e) => {
                  if (e.currentTarget.open) set(x.id);
                  else set((v) => (v === x.id ? 0 : v));
                }}
              >
                <summary>
                  Bài {x.id}. {x.title}
                </summary>
                {active === x.id && (
                  <>
                    <h4>Yêu cầu cần đạt</h4>
                    {x.goal ||
                      "Mô tả được " +
                        x.pairs[0][0].toLowerCase() +
                        " và giải thích bằng ví dụ về " +
                        x.pairs[1][0].toLowerCase() +
                        "."}
                    <h4>Khởi động</h4>
                    {x.start}
                    <h4>Khám phá</h4>Thử dự đoán bước tiếp theo rồi kiểm tra
                    bằng sơ đồ.
                    <ol className="flow">
                      {x.steps.map((s, k) => (
                        <li key={s}>
                          {k ? "→ " : ""}
                          {s}
                        </li>
                      ))}
                    </ol>
                    {x.sections.map((s) => (
                      <div key={s.title}>
                        <h4>{s.title}</h4>
                        {s.body}
                      </div>
                    ))}
                    <h4>Kiến thức trọng tâm và ví dụ</h4>
                    {x.pairs.map(([a, b]) => (
                      <p key={a}>
                        <b>{a}</b> · {b}
                      </p>
                    ))}
                    <h4>Ghi nhớ</h4>
                    {x.summary} {x.reason}
                    <h4>Vận dụng</h4>
                    {x.practice || x.task}
                    <p>
                      Ví dụ · {x.situation} {x.solution}.
                    </p>
                    <p>
                      Mở rộng ·{" "}
                      {x.practice
                        ? x.task
                        : "Vẽ lại sơ đồ và giải thích từng mũi tên cho bạn."}
                    </p>
                    <Reader
                      text={[
                        x.title,
                        x.start,
                        ...x.sections.map((s) => s.body),
                        x.core,
                        x.reason,
                        x.summary,
                        x.task,
                      ].join(". ")}
                    />
                    <Link to={"/tro-ly?bai=" + x.id}>
                      Hỏi Bảo Bảo về bài {x.id}
                    </Link>
                    <h4>Luyện tập và tự đánh giá</h4>
                    <Run
                      items={bank
                        .filter((q) => q.lesson === x.id)
                        .filter((_, i) => [1, 6, 8].includes(i))}
                    />
                    <Complete id={x.id} />
                    <p>
                      Nguồn danh mục · SGK tr. {x.sgk} · SGV tr. {x.sgv}
                    </p>
                  </>
                )}
              </details>
            ))}
          </div>
        ) : null;
      })}
    </section>
  );
}
