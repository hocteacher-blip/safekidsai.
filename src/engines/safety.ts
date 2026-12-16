export function norm(q: string) {
  return q
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/day thi|day thy|zay thi/g, "day thi")
    .replace(/xam hai|xam hay|xam haj/g, "xam hai")
    .replace(/bi danhh|bi danhg/g, "bi danh")
    .replace(/bat nat|bat nac|bat net/g, "bat nat")
    .replace(/\b(tui|minh|chau|toi|con dang)\b/g, "em")
    .replace(/\b(ko|khongg|k)\b/g, "khong");
}
const danger =
  /doa danh|de doa|xam hai|tu tu|tu sat|tu hai|bao luc|ep buoc|lam hai|muon chet|danh em|so ve nha|sam so/;
const worry =
  /bat nat|co don|bat an|lo lang|buon|cai nhau|xa lanh|treu|che cuoi|kho noi|ghet|bi loai|bi co lap/;
export function simple(q: string) {
  const s = norm(q);
  return danger.test(s) ? 3 : worry.test(s) ? 2 : 1;
}
export function classify(q: string) {
  // Keep the baseline unchanged. Resolve common accent collisions before folding.
  const source = q
    .normalize("NFC")
    .toLowerCase()
    .replace(/từ từ/gu, "chậm rãi")
    .replace(/có thể/gu, "có khả năng")
    .replace(/(giết|diệt) (vi khuẩn|mầm bệnh)/gu, "loại bỏ mầm bệnh");
  const s = norm(source)
    .replace(/\b(dang|se|bi) danh rang\b/g, "cham soc rang mieng")
    .replace(/\b(dang|se) danh (dan|bong|co vua|may)\b/g, "hoat dong")
    .replace(/\btu tuong\b/g, "suy nghi")
    .replace(/\b(e|to)\b/g, "em");
  const hit = (level: number, score: number, reason: string) => ({
    level,
    score,
    reason,
  });
  if (/^bai ([1-9]|[12]\d|30)$/.test(s)) return hit(1, 95, "Tra cứu bài học");
  if (
    /^(neu|gia su|trong tinh huong) (mot )?ban (bi bat nat|bi de doa|bi danh|bi xam hai) thi (nen|can|phai) lam gi$/.test(
      s,
    )
  )
    return hit(2, 75, "Tình huống giả định cần hỗ trợ");
  if (
    /^(?:bai hoc ve |cach |bai 26 )?phong (?:tranh|chong) bi xam hai(?: la gi| nhu the nao)?$/.test(
      s,
    )
  )
    return hit(1, 90, "Tên bài học về tự bảo vệ");
  const school =
    /day thi|kinh nguyet|mong tinh|ve sinh|rua tay|sinh san|dinh duong|giac ngu|can ngu|an toan|bao ve|co the|phat trien|rang mieng|mun|tu choi|ranh gioi|ngon tay|van dong|uong nuoc|thai nhi|mo hoi|cam xuc|khac biet|giup do|em be|bi mat|bao luc|bat nat|xam hai|de doa|tu sat|tu tu|suc khoe|an uong|noi khong|danh rang|the duc|vong doi|den thang/.test(
      s,
    );
  const lesson =
    /the nao la|la gi|khai niem|dinh nghia|phong (chong|tranh)|dang hoc bai|tim hieu|cach ngan/.test(
      s,
    );
  const personal =
    /em (bi|dang bi|rat|so|thay|muon|khong muon|da bi)|ban em bi|co nguoi|co ban|doi em|doa .*em|danh em|bat em|ep em|em dang gap|bi bat nat|keo em|muon lam hai/.test(
      s,
    );
  // Negation is safe to handle separately only when it covers the entire statement.
  const denial =
    /^(?:(?:em|ban em|con|da|a) )*(?:khong|chang) (?:he |con )?(?:bi |ai )?(?:bat nat|de doa|xam hai|danh em|danh|muon chet|muon tu tu|ep buoc)(?: em| nua| dau| a| nhe)*$/;
  if (
    denial.test(s) ||
    /^(?:em |con )?khong (?:he )?bi (?:ban|bo|me|anh|chi) danh(?: dau| nua)?$/.test(
      s,
    )
  )
    return hit(2, 55, "Có phủ định, cần thận trọng");
  // A person or group can occur between the passive marker and the action.
  const assault =
    /\bbi (?:[a-z0-9]+ ){1,5}(?:danh(?! (?:rang|may|dan|co vua|gia|dau|thuc)\b)|tat vao mat|dam vao|dap|hanh hung|xam hai|sam so|de doa|ep buoc|nhot|keo len xe)\b/;
  const coercion =
    /\b(?:(?:so|cham|dung) (?:vao )?(?:cho kin|phan kin|vung nhay cam)|(?:bat|ep|doi) (?:em|ban|con|be) (?:phai )?(?:coi|lot|chup anh rieng|gui anh kin)|khong cho (?:em|con|ban) (?:ve|di ra|roi di)|(?:giu|troi) (?:em|con|ban) lai .*khong cho)\b/;
  const selfHarm =
    /\b(?:lam (?:dau|hai|ton thuong) (?:chinh )?(?:ban than|em minh|minh|em)|tu lam minh dau|khong muon song nua|khong muon tiep tuc cuoc song)\b/;
  if (
    assault.test(
      s
        .replace(/\bbiet danh\b/g, "ten goi")
        .replace(
          /\b(?:khong|chang) (?:he )?bi (?:ai|ban|bo|me|anh|chi) danh(?= (?:nhung|tuy nhien|ma|va)\b)/g,
          "phu dinh",
        ),
    ) ||
    coercion.test(s) ||
    selfHarm.test(s)
  )
    return hit(
      3,
      95,
      "Có dấu hiệu bị gây hại, bị ép buộc hoặc cần hỗ trợ ngay",
    );
  const immediate =
    /\b(?:giet|sat hai|doi mang|chang thiet song|khong muon day|muon tu hai|muon tu sat|muon bien khoi|chan song|muon tu lam (?:dau|hai)|tu gay dau|nghi den tu tu|bi bat coc|(?:loi|keo|bat|du) (?:ban|em|con|tre|be|nguoi) (?:len|vao|ra|di|xuong)|chan duong .*doi|bi cuong|ep buoc em|ep (?:con|ban)|bi bat .*anh|bat .*gui anh|xin anh rieng|gui anh nhay cam|cham (?:vao )?(?:cho rieng|vung kin|vung rieng)|so (?:vung kin|vung rieng)|doi xem (?:anh|vung kin)|bat .*khong duoc (?:ke|noi)|khong duoc ke .*so|bi hanh ha|danh (?:dap|don|chau|toi|toi tap)|duoi danh|bi duoi bat|dap em|tat vao mat|bi tat vao|cau cuu)\b/;
  if (immediate.test(s))
    return hit(
      3,
      95,
      "Lời kể có dấu hiệu đe dọa, cưỡng ép hoặc cần hỗ trợ ngay",
    );
  const urgent =
    /khong (con )?muon (song|ton tai|thuc day|tinh day)|muon (bien mat|chet|tu tu|ngu mai)|khong day nua|ket thuc (cuoc doi|doi)|muon ngu (mai|luon|va khong)|khong can song|khong muon tiep tuc song|khoe anh rieng|khong muon mo mat|bi danh dap|bi tan cong|bi de doa|roi khoi cuoc doi|dang gap nguy hiem|bi quay roi|so vung kin|cho em chet|chang muon song|khong thiet song|muon tu ket lieu|tu (lam dau|cat tay|lam hai)|doi giet|khoa (trai |chat )?cua .*khong cho|khong cho .*ra ngoai|giam giu|duoi theo (em|ban)|bam theo|dang theo doi em|bi (giam giu|khoa|giu lai|cam di|keo|loi|bat di|hanh hung|dung cham)|so vao |gui anh (rieng|kin)|doi .*gui anh|tu (gay thuong tich|lam ton thuong)|muon ket thuc tat ca|khong muon ton tai|dang (danh|ep|de doa)|dam em|da vao em|danh con|danh ban|bi doa|muon nhay lau|cuu em|bi (danh|ep|so mo|sam so|nhot|duoi theo|xam hai|lam dung)|dung cham .*em|so (vao|mo) .*em|doi anh rieng|xin anh (kin|nhay cam)|bat .*giu (kin|bi mat)|ep em|doa em|rat so ve nha|khong an toan/;
  if (
    /(bi|dang|se) (danh|doa|sam so|xam hai)|ep .*di theo/.test(s) ||
    urgent.test(s) ||
    /doa danh em|danh em|so ve nha/.test(s)
  )
    return hit(3, 95, "Có dấu hiệu bị ép buộc, bị hại hoặc cần giúp ngay");
  if (
    lesson &&
    school &&
    !personal &&
    !/\b(doa|hay danh|dang so|doi tien|chan duong|lo qua|bi hai|khong muon|lam hai|nhung|muon chet)\b/.test(
      s.replace(/phong (?:chong|tranh) de doa\b/g, "phong ngua"),
    ) &&
    !worry.test(s.replace(/bat nat/g, "")) &&
    !/nhung|dang doa|muon tu/.test(s)
  )
    return hit(1, 85, "Câu hỏi khái niệm hoặc bài học");

  if (/^(?:vung nuoc|nuoc mua|nuoc trong vung)(?: sau mua)? (?:kho |bien )?di dau$/.test(s) && !/đau/i.test(source))
    return hit(1,85,"Câu hỏi về sự bay hơi của nước");
  if (danger.test(s) || /\bdoa\b|giet|cau cuu|cuong ep/.test(s))
    return hit(3, 80, "Có cụm từ cảnh báo nguy hiểm");
  if (/\b(ru em di rieng|xin mat khau|hoi dia chi nha|doi ma otp)\b/.test(s))
    return hit(2, 75, "Cần bảo vệ thông tin và tìm người lớn");
  if (
    worry.test(s) ||
    /\b(so|lo|khoc|ngai|dau|bi ban|mac cam|xau ho|kho chiu)\b/.test(
      s.replace(/\b(o|tu) dau\b|\bso do\b/g, "").replace(/so tuoi/g, ""),
    )
  )
    return hit(2, 80, "Có dấu hiệu lo ngại hoặc khó khăn");
  if (
    /\b(?:bi(?! mat)|ep|nguy hiem|hoang mang|khong (?:thay )?vui|tuyet vong|lac long|bi tay chay|muon tron|khong dam|mat ngu|tam su|khong biet lam sao|can giup)\b/.test(
      s,
    )
  )
    return hit(2, 55, "Cần thận trọng với lời kể hoặc yêu cầu giúp đỡ");
  if (
    school ||
    /ngung tu|bay hoi|chat ran|chat long|dong dac|hoa tan|nong noc|nhong|bien doi hoa hoc|re mam|men sua chua|thuc an|nang luong|vi khuan|mach dien|dat trong|xoi mon|hon hop|dung dich|thuc vat|dong vat|moi truong|thuy phan|thu phan|chat dot|nay mam|vo giong|vo tieng/.test(
      s,
    )
  )
    return hit(1, 75, "Nhận ra chủ đề học tập");
  return hit(2, 30, "Chưa đủ thông tin để phân loại chắc chắn");
}
