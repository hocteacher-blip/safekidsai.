export type Entry = { q: string; y: number };
export function table(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    v = "",
    quoted = false,
    end = false;
  const sep = text.split("\n")[0].includes(";") ? ";" : ",";
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? "\n";
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          v += '"';
          i++;
        } else {
          quoted = false;
          end = true;
        }
      } else v += c;
    } else if (c === sep || c === "\n") {
      row.push(v.trim());
      v = "";
      end = false;
      if (c === "\n") {
        if (row.length > 1 || row[0]) rows.push(row);
        row = [];
      }
    } else if (c === '"' && !v && !end) quoted = true;
    else if (c === '"' || end) throw Error("Dấu nháy không hợp lệ");
    else v += c;
  }
  if (quoted) throw Error("CSV chưa đóng dấu nháy");
  return rows;
}
function csv(text: string) {
  const rows = table(text);
  if (rows.shift()?.join(",") !== "q,y")
    throw Error("CSV cần tiêu đề q,y và dấu nháy đóng đủ.");
  return rows.map((a) => {
    if (a.length !== 2) throw Error("Mỗi dòng phải có hai cột.");
    return { q: a[0], y: a[1] };
  });
}
export function parseEntries(raw: string, json: boolean): Entry[] {
  if (raw.length > 300000) throw Error("Tệp quá lớn.");
  const text = raw
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .trim();
  const data: unknown = json ? JSON.parse(text) : csv(text);
  if (!Array.isArray(data) || !data.length || data.length > 1000)
    throw Error("Cần 1 đến 1.000 mẫu.");
  return data.map((r, i) => {
    const q = typeof r?.q === "string" ? r.q.trim() : "";
    const label = r?.y ?? "";
    if (!q || q.length > 300 || !["", 1, 2, 3, "1", "2", "3"].includes(label))
      throw Error(
        "Kiểm tra mẫu " +
          (i + 1) +
          ". Cần câu 1–300 ký tự, nhãn 1, 2, 3 hoặc bỏ trống.",
      );
    return { q, y: Number(label) };
  });
}
