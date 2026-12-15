import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(8000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const go = async (path) => {
    await p.goto("http://127.0.0.1:5190/" + path);
    await p.locator("main footer").waitFor();
    await p.waitForTimeout(150);
  };
  for (const width of [360, 820, 1366]) {
    await p.setViewportSize({ width, height: 850 });
    for (const path of [
      "",
      "tro-ly",
      "khoa-hoc",
      "day-thi",
      "bao-ve",
      "choi",
      "kiem-tra",
      "giong-noi",
      "sos",
      "phu-huynh",
      "giao-vien",
      "tien-do",
      "offline",
      "rieng-tu",
      "kiem-chung",
    ]) {
      await go(path);
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 2,
        )
      )
        errors.push(path + width);
    }
    console.log(width, errors);
  }
  await go("khoa-hoc");
  for (let i = 1; i <= 30; i++) {
    await p.locator("#bai-" + i + ">summary").click();
    await p.locator("#bai-" + i + " fieldset").waitFor();
  }
  await p.locator("#bai-30 a").first().click();
  await p.getByText("Mở bài 30 và luyện tập").waitFor();
  console.log("lessons OK");
  for (const path of ["choi", "bao-ve", "kiem-tra"]) {
    await go(path);
    await p.getByText("Bắt đầu luyện", { exact: true }).click();
    await p.locator(".study fieldset button").first().click();
    await p.getByText("Chấm câu này").click();
    await p.getByText("Câu tiếp theo").click();
    console.log(path, "OK");
  }
  await go("tien-do");
  assert.ok((await p.locator("main").innerText()).includes("/3 câu đúng"));
  p.on("dialog", (d) => d.accept());
  await p.getByText("Xóa toàn bộ dữ liệu học tập").click();
  await p.getByText(/0\/0 câu đúng/).waitFor();
  assert.deepEqual(errors, []);
  console.log("UI OK");
} finally {
  await b.close();
}
