import { chromium } from "playwright";
import { resolve } from "node:path";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  for (const theme of ["light", "dark"]) {
    const p = await browser.newPage({ viewport: { width: 1180, height: 780 } });
    p.on("pageerror", (e) => {
      console.log(e.message);
      process.exitCode = 1;
    });
    await p.goto("file://" + resolve("../demo-" + theme + ".html"));
    await p.waitForTimeout(300);
    for (const tab of await p
      .locator(".tab")
      .evaluateAll((els) => els.map((e) => e.dataset.arg))) {
      await p.locator('.tab[data-arg="' + tab + '"]').click({ timeout: 1500 });
      await p.waitForTimeout(100);
      console.log(
        tab,
        await p.locator(".tab.on").textContent(),
        await p.evaluate(() => document.body.scrollWidth),
      );
      await p.screenshot({
        path: "../" + tab + "-" + theme + ".png",
        fullPage: true,
      });
      if(tab==="wifi"){
        p.setDefaultTimeout(2000);
        await p.locator("[name=ssid]").fill("Test");
        await p.locator("[name=pw]").fill("demonstration");
        await p.locator("[data-act=v2qr]").click();
        await p.locator("dialog[open]").waitFor();
        await p.keyboard.press("Escape");
      }
    }
  }
} finally {
  await browser.close();
}
