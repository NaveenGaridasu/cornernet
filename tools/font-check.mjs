import { chromium } from "playwright";
const b = await chromium.launch();
for (const [name, url] of [["ravi", "http://127.0.0.1:8081/"], ["greenleaf", "http://localhost:8082/"], ["dailybake", "http://127.0.0.1:8083/"], ["cornernet", "http://[::1]:8084/"]]) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const bad = []; p.on("response", (r) => r.url().includes("/fonts/") && r.status() !== 200 && bad.push(r.status() + " " + r.url()));
  await p.goto(url, { waitUntil: "networkidle" });
  const loaded = await p.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === "loaded").map((f) => `${f.family} ${f.style}`); });
  console.log(name, JSON.stringify(loaded), bad.length ? bad : "");
  await p.screenshot({ path: `shots/redesign/after/${name}-fonts-1440.png`, clip: { x: 0, y: 0, width: 1440, height: 760 } });
}
await b.close();
