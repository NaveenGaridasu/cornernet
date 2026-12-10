import { chromium } from "playwright";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://[::1]:8084/", { waitUntil: "networkidle" });
await p.waitForTimeout(1500);
const found = await p.evaluate(() => {
  const out = [];
  for (const node of document.querySelectorAll("#agent-app *")) {
    const c = getComputedStyle(node).color;
    if (/rgb\(2\d\d, (3|5|6|7|8)\d, (3|4|5|6)\d\)/.test(c) && node.textContent.trim().length > 20 && node.children.length === 0) out.push({ tag: node.tagName, cls: node.className, id: node.id, parent: node.parentElement.className + "#" + node.parentElement.id, color: c, text: node.textContent.trim().slice(0, 60) });
  }
  return out;
});
console.log(JSON.stringify(found, null, 1));
await b.close();
