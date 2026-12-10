import { chromium } from "playwright";
const b = await chromium.launch();
for (const [w, h, tag] of [[1440, 900, "desk"], [390, 844, "phone"]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e)));
  p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await p.goto("http://[::1]:8084/", { waitUntil: "networkidle" });
  await p.waitForTimeout(6200); // the hero plays its sequence for 5.8s
  await p.screenshot({ path: `shots/heron/${tag}-hero.png` });
  // Scroll through so reveals and beats fire, then full page.
  const total = await p.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < total; y += Math.round(h * 0.6)) { await p.evaluate((v) => window.scrollTo(0, v), y); await p.waitForTimeout(120); }
  for (const [n, sel] of [["split", ".split"], ["problems", ".problems"], ["uses", ".uses"], ["cta", ".cta"], ["footer", "footer"]]) {
    await p.locator(sel).scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
    await p.locator(sel).screenshot({ path: `shots/heron/${tag}-${n}.png` });
  }
  // Story beats 1, 3, 5.
  const beats = p.locator(".story-beats .beat");
  for (const i of [0, 2, 4]) {
    await beats.nth(i).evaluate((el) => el.scrollIntoView({ block: "center" })); await p.waitForTimeout(900);
    await p.screenshot({ path: `shots/heron/${tag}-story-${i + 1}.png` });
  }
  console.log(tag, "beat now:", await p.evaluate(() => document.getElementById("how").dataset.beat), "errors:", errs);
  await p.close();
}
await b.close();
