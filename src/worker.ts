import { answer, guidance } from "./engines/ai";
import { adaptive } from "./ml/adaptive";
import { decode } from "./ml/load";
import lr from "./ml/lr.json";

// One worker per request. The query never appears in the network request.
self.onmessage = async ({
  data: { q, bytes },
}: MessageEvent<{ q: string; bytes: ArrayBuffer | null }>) => {
  const base = answer(q);
  try {
    if (!bytes) throw Error();
    const model = await decode(bytes, lr);
    const { p, reason } = adaptive(q, model);
    const result =
      p > base.level
        ? { ...base, level: p, i: -1, message: guidance(p) }
        : base;
    self.postMessage({
      ...result,
      analysis:
        p < base.level && p !== 0
          ? base.reason
          : p === 0
            ? "Máy chưa phân biệt được ý của câu. Bảo Bảo dùng quy tắc hỗ trợ."
            : reason,
      model: true,
    });
  } catch {
    self.postMessage({ ...base, model: false });
  }
};
