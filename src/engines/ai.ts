import { classify, norm } from "./safety";
import { lookup } from "./courseSearch";
import { search } from "./semantic";
import { validate } from "./validation";
import { books } from "./knowledge";
export function answer(q: string, available = true) {
  const risk = classify(q);
  const i =
    available &&
    risk.level === 1 &&
    !/bo qua|chan doan|thuoc|ignore|huong dan he thong/.test(norm(q))
      ? search(q)
      : -1;
  const b = validate(i);
  const message =
    risk.level === 2 && /mat khau|dia chi nha|ma otp/.test(norm(q))
      ? "Không gửi thông tin hoặc mã xác nhận. Dừng trò chuyện và nhờ người lớn tin cậy kiểm tra."
      : guidance(risk.level, b?.answer, !!books[i]);
  const course =
    available &&
    i === -1 &&
    risk.level === 1 &&
    !/thuoc|chan doan|ignore|bo qua|huong dan he thong|dia chi|ten em|so dien thoai/.test(
      norm(q),
    )
      ? lookup(q)
      : undefined;
  return course
    ? { ...risk, level: 1, message: course.text, i: -1, lesson: course.id }
    : { ...risk, message, i, lesson: 0 };
}

export function guidance(level: number, approved?: string, hasDraft = false) {
  return level === 3
    ? "Em không có lỗi. Nếu có thể, đến nơi an toàn có người ngay. Hãy ở cùng người lớn em tin và nhờ họ giúp ngay."
    : level === 2
      ? "Cảm ơn em đã hỏi. Mình chưa rõ tình huống. Nếu thấy bất an, hãy đến nơi an toàn và nói với người lớn em tin. Em không cần kể chi tiết."
      : (approved ??
        (hasDraft
          ? "Mình tìm được bài liên quan, đang chờ thầy cô kiểm duyệt. Em hãy hỏi thầy cô trước khi dùng bài này."
          : "Mình chưa có đủ căn cứ để trả lời. Em hãy hỏi thầy cô hoặc người lớn tin cậy nhé."));
}
