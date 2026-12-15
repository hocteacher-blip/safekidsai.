import { useEffect, useRef, useState } from "react";
import { Mic, Volume2 } from "lucide-react";
type Recognizer = {
  processLocally: boolean;
  lang: string;
  start(): void;
  abort(): void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: () => void;
  onend: () => void;
};
type API = {
  new (): Recognizer;
  available?: (opts: {
    langs: string[];
    processLocally: boolean;
  }) => Promise<string>;
};
export function MicButton({ input }: { input: (q: string) => void }) {
  const [info, set] = useState(""),
    active = useRef<Recognizer | null>(null);
  const generation = useRef(0);
  function stop() {
    generation.current++;
    const r = active.current;
    active.current = null;
    if (r) r.abort();
    set("");
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", stop);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, []);
  async function listen() {
    if (active.current || info.startsWith("Đang")) {
      stop();
      return;
    }
    const id = ++generation.current;
    set("Đang kiểm tra mic • nhấn lại để hủy");
    try {
      const w = window as Window & {
        SpeechRecognition?: API;
        webkitSpeechRecognition?: API;
      };
      const R = w.SpeechRecognition ?? w.webkitSpeechRecognition;
      if (
        !R?.available ||
        (await R.available({ langs: ["vi-VN"], processLocally: true })) !==
          "available"
      )
        throw Error();
      if (id !== generation.current || document.hidden) return;
      const r = new R();
      if (!("processLocally" in r)) throw Error();
      r.processLocally = true;
      if (r.processLocally !== true) throw Error();
      r.lang = "vi-VN";
      r.onresult = (e) => {
        if (generation.current !== id) return;
        const transcript = e.results[0]?.[0]?.transcript;
        if (!transcript) return;
        input(transcript.slice(0, 300));
        set("");
      };
      r.onerror = () =>
        generation.current === id &&
        set("Không nhận được giọng nói. Hãy gõ câu hỏi.");
      r.onend = () => {
        if (generation.current !== id) return;
        active.current = null;
        set((v) => (v.startsWith("Đang") ? "" : v));
      };
      r.start();
      active.current = r;
      set("Đang nghe • nhấn mic để dừng");
    } catch {
      if (id !== generation.current) return;
      set("Không có nhận dạng tiếng Việt trên máy. Hãy dùng bàn phím.");
    }
  }
  return (
    <>
      <button
        type="button"
        aria-label="Nhập bằng giọng nói trên máy"
        onClick={listen}
      >
        <Mic />
      </button>
      {info && <small role="status">{info}</small>}
    </>
  );
}
export function Reader({ text }: { text: string }) {
  const [rate, set] = useState(1),
    [info, msg] = useState("");
  useEffect(() => () => window.speechSynthesis?.cancel(), [text]);
  function read() {
    const api = window.speechSynthesis;
    const v = api
      ?.getVoices()
      .find((x) => x.localService && x.lang.startsWith("vi"));
    if (!v) return msg("Chưa có giọng tiếng Việt cục bộ.");
    api.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v;
    u.lang = v.lang;
    u.rate = rate;
    u.onerror = () => msg("Đã dừng đọc hoặc giọng không khả dụng.");
    api.speak(u);
    msg("");
  }
  return (
    <div>
      <label>
        Tốc độ {rate}×{" "}
        <input
          type="range"
          min=".6"
          max="1.5"
          step=".1"
          value={rate}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <button onClick={read}>
        <Volume2 />
        Đọc
      </button>
      <button onClick={() => window.speechSynthesis?.pause()}>Tạm dừng</button>
      <button onClick={() => window.speechSynthesis?.resume()}>
        Tiếp tục đọc
      </button>
      <button onClick={() => window.speechSynthesis?.cancel()}>Tắt âm</button>
      {info}
    </div>
  );
}
