import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".woff2": "font/woff2" };
const server = createServer(async (req, res) => {
  const file = `design${req.url === "/" ? "/index.html" : req.url.split("?")[0]}`;
  try { res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" }); res.end(await readFile(file)); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(8097, "127.0.0.1", r));
const b = await chromium.launch(); 
for (const [w, name] of [[1440, "1440"], [390, "390"]]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
  const errors = []; p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.goto("http://127.0.0.1:8097/"); await p.waitForTimeout(400);
  await p.screenshot({ path: `shots/redesign/after/design-system-${name}.png`, fullPage: true });
  if (w === 1440) { await p.check('#site-switch input[value=ravi]'); await p.waitForTimeout(300); await p.screenshot({ path: `shots/redesign/after/design-system-ravi-1440.png`, fullPage: true }); }
  console.log(name, errors.length ? errors : "no errors");
}
await b.close(); server.close();
