// The questions page works without this file: every answer is in the HTML and has its own address. This adds the
// search box, the count and the theme button.
import { Motion } from "./motion.js";

const byId = (id) => document.getElementById(id);
const plain = (text) => text.toLowerCase().normalize("NFKC").replace(/[’']/g, "");

function search() {
  const box = byId("qa-search");
  const form = byId("qa-search-form");
  const count = byId("qa-count");
  if (!box || !form || !count) return;
  form.hidden = false;
  const rows = [...document.querySelectorAll(".qa")].map((row) => ({ row, text: plain(row.textContent) }));
  const show = () => {
    const words = plain(box.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const { row, text } of rows) {
      row.hidden = !words.every((word) => text.includes(word));
      if (!row.hidden) shown += 1;
    }
    for (const group of document.querySelectorAll(".qa-group")) group.hidden = !group.querySelector(".qa:not([hidden])");
    count.textContent = !words.length ? `${rows.length} questions` : shown ? `${shown} of ${rows.length} questions` : "No question has those words. Try one word, such as \"price\".";
  };
  box.addEventListener("input", show);
  form.addEventListener("submit", (event) => event.preventDefault());
  // A link to one question always shows it, whatever is in the search box.
  addEventListener("hashchange", () => {
    if (!document.querySelector(":target")?.closest("[hidden]")) return;
    box.value = "";
    show();
    document.querySelector(":target")?.scrollIntoView();
  });
  show();
}

function theme() {
  const button = byId("theme-toggle");
  const root = document.documentElement;
  if (!button) return;
  const label = () => button.setAttribute("aria-label", root.dataset.theme === "dark" ? "Switch to the light theme" : "Switch to the dark theme");
  label();
  button.addEventListener("click", () => Motion.crossfade(() => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("cornernet.theme", root.dataset.theme); } catch { /* private mode: the choice lasts for this visit */ }
    label();
  }, null, "is-theming"));
}

search();
theme();
