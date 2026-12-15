import meta from "./meta.json";
import { Classifier } from "./engine";
export async function decode(bytes: ArrayBuffer, metaInfo = meta) {
  if (bytes.byteLength !== metaInfo.bytes) throw Error("Sai kích thước");
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
  if (hash !== metaInfo.sha256) throw Error("Sai mã kiểm tra");
  const model = JSON.parse(new TextDecoder().decode(bytes));
  if (model.method !== metaInfo.method || model.version !== metaInfo.version)
    throw Error("Sai phiên bản");
  return new Classifier(model);
}
