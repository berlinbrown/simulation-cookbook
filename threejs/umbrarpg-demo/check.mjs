import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
  p.on("console", (m) => console.log(m.text().slice(0, 450)));
  await p.goto("http://localhost:5173");
  await p.waitForTimeout(900);
  await p.screenshot({ path: "opening.jpg" });
  console.log(
    await p.evaluate(
      () =>
        new Promise((res) => {
          let a = performance.now(),
            i = 0;
          function frame() {
            if (++i === 61) res(60000 / (performance.now() - a));
            else requestAnimationFrame(frame);
          }
          frame();
        }),
    ),
  );
  await p.getByText("Explore").click();
  await p.keyboard.down("w");
  await p.waitForTimeout(1200);
  await p.keyboard.up("w");
  await p.screenshot({ path: "explore.jpg" });
  await p.getByText("Cinematic").click();
  await p.goto("http://localhost:5173/?shot=3");
  await p.waitForTimeout(700);
  await p.screenshot({ path: "later.jpg" });
  await p.getByText("Explore").click();
  await p.mouse.move(710, 390);
  await p.mouse.down();
  await p.mouse.move(780, 420, { steps: 6 });
  await p.mouse.up();
  await p.keyboard.press("Escape");
  await p.locator("button.on").filter({ hasText: "Cinematic" }).waitFor();
} finally {
  await browser.close();
}
