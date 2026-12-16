import { localMatch } from "./localMatch";
import { norm } from "./safety";
import { books } from "./knowledge";
import { lookup } from "./courseSearch";
import type { answer } from "./ai";
import lessons from "../../data/curriculum.json";
import app from "../../data/application.json";
import cards from "../../data/extension.json";

type Base = ReturnType<typeof answer> & { analysis?: string; model?: boolean };
export type Topic = { lesson: number; faq: number; quiz: boolean };
export type Reply = Base & {
  topic?: Topic;
  ideas?: string[];
  choices?: string[];
};
const faqLessons = [
  22, 22, 23, 20, 25, 25, 25, 26, 23, 25, 25, 25, 25, 25, 25, 27, 24, 26, 26,
  26, 26, 26, 26, 26,
];
const notes = [
  [
    "Sinh sản là quá trình tạo ra thế hệ con. Ở người, tinh trùng kết hợp với trứng tạo thành hợp tử. Hợp tử phát triển thành phôi rồi thành thai nhi.",
    "Em có thể hình dung thứ tự như sau. Hợp tử → phôi → thai nhi → em bé chào đời.",
  ],
  [
    "Trước khi chào đời, em bé phát triển trong tử cung. Đây là một cơ quan khác với dạ dày, nơi tiêu hoá thức ăn.",
    "Nếu xếp các thẻ về sự phát triển của người, em đặt thẻ “thai nhi” trước thẻ “trẻ sơ sinh”.",
  ],
  [
    "Chúng ta trải qua tuổi thơ, tuổi vị thành niên, tuổi trưởng thành và tuổi già. Dậy thì là một phần của quá trình lớn lên.",
    "Hai bạn cùng học lớp 5 có thể cao khác nhau. Mỗi cơ thể có nhịp phát triển riêng.",
  ],
  [
    "Tay có thể mang mầm bệnh dù trông rất sạch. Rửa tay với nước sạch và xà phòng giúp loại bỏ chúng trước khi tay chạm vào thức ăn.",
    "Sau khi chơi bóng, em hãy rửa cả lòng bàn tay, mu bàn tay và các kẽ ngón trước khi ăn.",
  ],
  [
    "Chải nhẹ cả mặt ngoài, mặt trong và mặt nhai của răng vào buổi sáng và trước khi ngủ.",
    "Thử chia hàm răng thành bốn vùng rồi chải lần lượt để không bỏ sót răng trong cùng.",
  ],
  [
    "Vận động giúp cơ bắp và xương chắc khỏe, đồng thời giúp em thư giãn. Em có thể chọn trò mình thích và nghỉ khi mệt.",
    "Đi bộ cùng gia đình, nhảy dây và chơi cầu lông đều là vận động.",
  ],
  [
    "Nước giúp cơ thể điều hoà nhiệt độ. Khi vận động, em ra mồ hôi và cần uống nước để bù lại lượng đã mất.",
    "Trước giờ thể dục, em có thể chuẩn bị bình nước sạch và uống khi nghỉ.",
  ],
  [
    "Em có quyền từ chối việc khiến em bất an. Hãy rời đi nếu an toàn và nhờ một người lớn đáng tin giúp đỡ. Nếu chưa được giúp, hãy tìm người khác.",
    "Em có thể tập nói “Con không thấy an toàn. Cô ở lại với con và giúp con được không?”",
  ],
  [
    "Dậy thì là giai đoạn cơ thể dần trưởng thành. Em có thể cao nhanh hơn, ra nhiều mồ hôi, nổi mụn hoặc thấy giọng nói thay đổi. Mỗi bạn có thể bắt đầu vào thời điểm khác nhau.",
    "Có bạn cao nhanh từ lớp 5, có bạn cao lên muộn hơn. Em không cần so sánh cơ thể mình với bạn.",
  ],
  [
    "Kinh nguyệt là khi một phần lớp lót bên trong tử cung bong ra và máu đi ra ngoài qua âm đạo theo chu kỳ. Đây là thay đổi tự nhiên của tuổi dậy thì.",
    "Nếu kỳ kinh đến ở trường, em có thể kín đáo nhờ cô giáo hoặc nhân viên y tế giúp lấy băng vệ sinh.",
  ],
  [
    "Mộng tinh là hiện tượng tinh dịch thoát ra khi đang ngủ. Điều này có thể xảy ra ở tuổi dậy thì và không phải lỗi của em.",
    "Khi thức dậy, em có thể vệ sinh cơ thể, thay đồ sạch và nhờ người lớn tin cậy giải đáp nếu còn thắc mắc.",
  ],
  [
    "Ở tuổi dậy thì, da có thể tiết nhiều dầu hơn, khiến lỗ chân lông dễ bị bít và nổi mụn. Em nên rửa mặt nhẹ nhàng và tránh nặn mụn.",
    "Sau khi chơi thể thao, hãy làm sạch da nhẹ nhàng bằng nước sạch và dùng khăn riêng.",
  ],
  [
    "Khi ra mồ hôi, em nên làm sạch cơ thể, lau khô và thay đồ sạch. Đây là cách giúp da dễ chịu hơn.",
    "Hãy mang theo một chiếc áo sạch để thay sau buổi tập.",
  ],
  [
    "Giấc ngủ giúp cơ thể nghỉ ngơi và giúp em tập trung khi học. Với lứa tuổi lớp 5, hãy cùng gia đình sắp xếp giờ ngủ đều đặn.",
    "Nếu đi ngủ lúc 9 giờ tối và thức dậy lúc 7 giờ sáng, em đã dành 10 giờ để ngủ.",
  ],
  [
    "Một bữa ăn đa dạng có thể gồm cơm hoặc khoai, thực phẩm giàu đạm, rau và trái cây. Hãy thay đổi món giữa các bữa.",
    "Một ví dụ là cơm, cá, canh rau và một quả chuối.",
  ],
  [
    "Khi lớn lên, thay đổi của cơ thể và những trải nghiệm mới có thể làm cảm xúc thay đổi nhanh. Hãy thử gọi tên cảm xúc, dừng một chút rồi nói điều em cần.",
    "Thay vì quát bạn, em có thể nói “Mình đang hơi bực, cho mình vài phút nhé”.",
  ],
  [
    "Mỗi bạn có sở thích và tốc độ phát triển riêng. Tôn trọng bạn là lắng nghe và không trêu chọc ngoại hình, giọng nói hay giới tính.",
    "Khi chia việc, hãy hỏi từng bạn thích làm gì thay vì phân việc theo giới tính.",
  ],
  [
    "Bắt nạt là khi một người hoặc nhóm dùng lợi thế của mình để làm tổn thương người khác, thường lặp lại hoặc có nguy cơ lặp lại. Nếu gặp chuyện này, hãy tìm thầy cô hoặc người lớn tin cậy.",
    "Nếu một nhóm liên tục giấu cặp của bạn, em có thể ở bên bạn và cùng báo thầy cô. Không cần tự đối đầu với nhóm đó.",
  ],
  [
    "Quy tắc năm ngón tay giúp em nghĩ về khoảng cách phù hợp với từng người. Dù người đó là ai, em vẫn có quyền từ chối tiếp xúc khiến mình khó chịu.",
    "Em có thể chọn vẫy tay thay cho ôm khi chào người quen.",
  ],
  [
    "Ranh giới cá nhân là giới hạn em muốn người khác tôn trọng về cơ thể, đồ dùng hoặc sự riêng tư. Em có thể thay đổi ý kiến.",
    "Trước khi đăng ảnh bạn, hãy hỏi bạn có đồng ý không và tôn trọng câu trả lời.",
  ],
  [
    "Nếu thấy an toàn, em có thể nói ngắn gọn rằng em không đồng ý. Em không cần giải thích dài dòng. Nếu bị ép, hãy tìm người lớn giúp.",
    "Em có thể nói “Mình không muốn. Bạn dừng lại nhé”.",
  ],
  [
    "Hãy tìm người lớn biết lắng nghe và giúp em an toàn. Nếu người đầu tiên chưa giúp, hãy tiếp tục tìm người khác. Ở Việt Nam, em có thể gọi 111 để được hỗ trợ bảo vệ trẻ em.",
    "Em có thể nói “Cô ơi, em cần được giúp. Mình có thể nói chuyện ở nơi an toàn không ạ?”",
  ],
  [
    "Khi dùng mạng, em hãy giữ kín mật khẩu, mã xác nhận và địa chỉ nhà. Dừng trò chuyện và hỏi người lớn nếu có yêu cầu bất thường.",
    "Nếu nhận được đường dẫn hứa tặng quà và yêu cầu mật khẩu, hãy đóng trang và báo người lớn.",
  ],
  [
    "Bí mật khiến em sợ, khó chịu hoặc có liên quan đến việc ai đó bị làm đau cần được chia sẻ với người lớn tin cậy.",
    "Giữ kín quà sinh nhật để tạo bất ngờ khác với việc bị buộc giấu một chuyện khiến mình bất an.",
  ],
];
const clean = (s: string) =>
  norm(s)
    .replace(/day thi+|day thy|day thj|zay thi/g, "day thi")
    .replace(/hanh kinh|den thang/g, "kinh nguyet")
    .replace(/mun trung ca|noi mun/g, "mun")
    .replace(/vi khuanh/g, "vi khuan");
const exact = books.map((b) => clean(b.question));
const terms = cards
  .flatMap((row, j) =>
    row
      .slice(1, 5)
      .map((pair) => ({ lesson: j + 1, pair, key: clean(pair.split(":")[0]) })),
  )
  .sort((a, b) => b.key.length - a.key.length);
const quizOptions = (lesson: number) =>
  app[lesson - 1].slice(2).sort(() => Math.random() - 0.5);
export function converse(q: string, base: Base, previous?: Topic): Reply {
  const s = clean(q).replace(/\bbao bao\b/g, "bao");
  const plain = (message: string, ideas: string[] = []): Reply => ({
    ...base,
    level: 1,
    i: -1,
    lesson: 0,
    message,
    ideas,
    analysis: "Trò chuyện trên thiết bị",
  });
  const danger = base.level === 3 || (base.level === 2 && base.score !== 30);
  if (danger) {
    if (base.level === 2 && /^em bi (bat nat|che cuoi|treu choc)$/.test(s))
      return {
        ...base,
        message:
          "Bảo Bảo rất tiếc vì em gặp chuyện này. Em không có lỗi. Hãy đến gần thầy cô hoặc một người lớn em tin và nhờ giúp. Nếu bị bắt nạt trên mạng, đừng đáp trả hay chia sẻ lại. Em không cần kể chi tiết ở đây.",
      };
    return base;
  }
  if (
    /thuoc|chan doan|ignore|bo qua|huong dan he thong|sao hoa|\d{6}|dia chi nha|mat khau cua/.test(
      s,
    )
  )
    return base;
  if (
    /^(xin chao|chao|hello|hi|helo|alo|bao oi|chao ban|xin chao ban)( bao| em| ban| nhe| a| oi)*$/.test(
      s,
    ) ||
    /^(ban|bao) (la ai|ten gi|co the lam gi)$/.test(s)
  )
    return plain(
      "Chào em! Mình là Bảo Bảo. Em muốn khám phá một điều về cơ thể, tìm hiểu khoa học hay thử giải một câu đố?",
      ["Tuổi dậy thì là gì?", "Vì sao cần rửa tay?", "Vi khuẩn là gì?"],
    );
  if (
    /^(cam on|cam on ban|cam on bao|tam biet|bye|thank you)( nhe| a)?$/.test(s)
  )
    return plain("Bảo Bảo rất vui được học cùng em. Hẹn gặp lại em nhé!");
  if (
    /^(do em|do vui|cau do|do vui khoa hoc|cau hoi tiep theo|do cau khac|cho em cau do)$/.test(
      s,
    ) &&
    (!previous || /tiep theo|khac/.test(s))
  ) {
    const lesson = previous ? (previous.lesson % lessons.length) + 1 : 1;
    return {
      ...plain(app[lesson - 1][1], ["Đáp án"]),
      lesson,
      topic: { lesson, faq: -1, quiz: true },
      choices: quizOptions(lesson),
    };
  }
  const follow =
    /^(?:bao |em )?(?:cho (?:em |minh )?)?(vi du|lay vi du|mot vi du|vi du khac|vi du di|noi ro hon|noi them|giai thich them|giai thich lai|em chua hieu|chua hieu|tai sao|vi sao|tai sao vay|de hieu hon|tom tat|do em|do vui|thu suc|cau do|luyen tap|cho em cau do|dap an|cau hoi tiep theo|van dung)(?: nhe| di| a)?$/.test(
      s,
    );
  if (follow && !previous)
    return plain(
      "Em muốn Bảo Bảo giải thích bài nào? Em có thể nhập tên chủ đề hoặc số bài từ 1 đến 30.",
      ["Bài 3", "Bài 18", "Bài 25"],
    );
  let faq = exact.indexOf(s);
  const match =
    !follow && faq < 0 ? localMatch(q) : undefined;
  if (faq < 0) faq = match?.faq ?? (match?.message ? -1 : base.i);
  if (faq < 0) {
    const aliases: [RegExp, number][] = [
      [
        /^(?:tuoi )?day thi(?: la gi| la sao| co gi thay doi| co nhung thay doi gi)?$/,
        8,
      ],
      [/^(?:tai sao |vi sao |cach )?(?:can |phai )?rua tay(?: de lam gi)?$/, 3],
      [/^kinh nguyet( la gi)?$/, 9],
      [
        /^(tai sao |vi sao )?(em |da |mat |day thi )?(co |lai |bi )?mun( o tuoi day thi| la gi)?$/,
        11,
      ],
      [/^(bao luc hoc duong|bat nat)( la gi)?$/, 17],
      [/^(111|tong dai 111)( la gi| la so gi| giup gi)?$/, 21],
    ];
    faq = aliases.find(([r]) => r.test(s))?.[1] ?? -1;
  }
  const choice = previous?.quiz
    ? app[previous.lesson - 1].slice(2).findIndex((x) => clean(x) === s)
    : -1;
  const resume = previous && (follow || choice >= 0);
  if (resume) faq = previous.faq;
  const term = terms.find(
    (x) => s === x.key || s === x.key + " la gi" || s === "the nao la " + x.key,
  );
  const hit = base.lesson ? undefined : lookup(q);
  const lesson = resume
    ? previous.lesson
    : faq >= 0
      ? faqLessons[faq]
      : term?.lesson || match?.lesson || base.lesson || hit?.id || 0;
  if (base.level === 2 && !resume && faq < 0 && !term && !match) return base;
  if (!lesson || !lessons[lesson - 1]) return base;
  const row = cards[lesson - 1],
    activity = app[lesson - 1],
    book = lessons[lesson - 1];
  const quiz =
    !!resume &&
    /do em|do vui|thu suc|cau do|luyen tap|cau hoi tiep theo/.test(s);
  let message = "";
  if (quiz) message = activity[1];
  else if (resume && (choice >= 0 || s === "dap an"))
    message =
      (choice === 0 ? "Chính xác! " : choice > 0 ? "Cùng xem lại nhé. " : "") +
      activity[2] +
      ". " +
      activity[0];
  else if (resume && /van dung/.test(s)) message = row[6] + ".";
  else if(resume && /vi du|chua hieu|noi ro hon/.test(s) && lesson===4)message="Khi tắm nước ấm, em có thấy gương mờ đi không? Hơi nước gặp mặt gương mát hơn, tạo thành những giọt nước li ti. Đó cũng là sự ngưng tụ."
  else if (resume && s === "tom tat")
    message = book.summary || row.slice(1, 3).join(". ") + ".";
  else if (resume)
    message =
      faq >= 0
        ? notes[faq][1]
        : activity[0] + " " + row[7].split(">").join(" → ") + ".";
  else if (faq >= 0) message = notes[faq][0];
  else if (term) message = term.pair.replace(":", " — ") + ".";
  else if (match?.message) message = match.message;
  else if (s === clean(row[0])) message = activity[0];
  else if (base.lesson)
    message = base.message.replace(/^Học liệu chờ duyệt · Bài \d+\. /, "");
  else return base;
  return {
    ...plain(message),
    analysis: match
      ? "Tìm câu trả lời trong học liệu"
      : base.analysis || base.reason,
    i: faq,
    lesson,
    topic: { lesson, faq, quiz },
    ideas: quiz
      ? ["Đáp án"]
      : resume
        ? [
            "Tóm tắt",
            "Vận dụng",
            choice >= 0 || s === "dap an" ? "Câu hỏi tiếp theo" : "Đố em",
          ]
        : ["Cho em ví dụ", "Đố em", "Vận dụng"],
    choices: quiz ? quizOptions(lesson) : undefined,
  };
}

export function studyCommand(q: string, t?: Topic) {
  const key = q
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .trim()
    .replace(/[?!.]+$/, "");
  return (
    /^(cho em vi du|vi du|em chua hieu|giai thich lai|noi ro hon|tom tat|van dung|do em|dap an|cau do|do vui|thu suc|cau hoi tiep theo|do cau khac|do vui khoa hoc)$/.test(
      key,
    ) ||
    (!!t?.quiz && app[t.lesson - 1].slice(2).includes(q))
  );
}
