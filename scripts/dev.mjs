import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { createServer, preview } from "vite";
import { execFileSync } from "node:child_process";
const args = process.argv.slice(2);
const port = args.includes("--port")
  ? Number(args[args.indexOf("--port") + 1])
  : 5173;
const options = {
  host: "127.0.0.1",
  port,
  strictPort: args.includes("--strictPort"),
};
let restricted = false;
if (process.platform === "win32") {
  for (
    let dir = process.cwd();
    resolve(dir, "..") !== dir;
    dir = resolve(dir, "..")
  ) {
    try {
      readdirSync(dir);
    } catch {
      restricted = true;
      break;
    }
  }
}
if (restricted) {
  console.log(
    "Windows giới hạn quyền đọc thư mục cha. Chạy bản build nội bộ, khởi động lại để cập nhật thay đổi.",
  );
  execFileSync(process.execPath, [process.env.npm_execpath, "run", "build"], {
    stdio: "inherit",
  });
  const server = await preview({ configLoader: "native", preview: options });
  server.printUrls();
} else {
  const server = await createServer({
    configLoader: "native",
    server: options,
  });
  await server.listen();
  server.printUrls();
}
