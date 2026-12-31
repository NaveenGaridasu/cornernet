// The phone's bottom bar (v2 brief, mobile): the step you are on, from the page's own four-step tracker, and one
// button for the next move, in words the page already uses. It shows only on a narrow screen (styles.css), and
// steps aside while the hero's own buttons or the chat are on screen, and while you type. No scroll reading: it
// watches what is on screen with IntersectionObserver and the tracker with MutationObserver.
const byId = (id) => document.getElementById(id);

const NEXT = [
  { label: "Try the example list", go: () => byId("hero-example")?.click() },
  { label: "Ask the shops", go: () => (byId("list-ask") ? byId("list-ask").click() : toChat()) },
  { label: "Ask the shops", go: () => (byId("list-ask") ? byId("list-ask").click() : toChat()) },
  { label: "Best basket", go: () => toSection("board") },
];

function toSection(id) {
  const target = byId(id);
  if (!target) return;
  target.scrollIntoView({ block: "start" });
  const heading = target.querySelector("h2");
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}

function toChat() {
  byId("assistant")?.scrollIntoView({ block: "start" });
  byId("ns-input")?.focus({ preventScroll: true });
}

export function startPhoneBar() {
  const bar = byId("phone-bar");
  const tracker = byId("path-tracker");
  if (!bar || !tracker) return;
  const name = bar.querySelector(".phone-bar-name");
  const number = bar.querySelector(".phone-bar-n");
  const go = bar.querySelector(".phone-bar-go");
  let step = 0;
  const away = new Set();

  const show = () => {
    const off = away.size > 0;
    bar.classList.toggle("is-away", off);
    bar.inert = off;
  };
  const read = () => {
    const items = Array.from(tracker.children);
    const current = items.findIndex((li) => li.classList.contains("is-current"));
    step = current === -1 ? items.length - 1 : current;
    number.textContent = String(step + 1);
    name.textContent = items[step]?.textContent.trim() || "";
    go.textContent = NEXT[Math.min(step, NEXT.length - 1)].label;
  };

  go.addEventListener("click", () => NEXT[Math.min(step, NEXT.length - 1)].go());
  new MutationObserver(read).observe(tracker, { subtree: true, attributes: true, attributeFilter: ["class"] });
  read();

  // Away while these are on screen: the hero's own buttons, the chat (its consent sheet pins to the bottom).
  const watched = { hero: document.querySelector(".hero .hero-actions, .hero .actions"), chat: byId("agent-app") };
  if ("IntersectionObserver" in window) {
    const seen = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const key = entry.target === watched.chat ? "chat" : "hero";
        if (entry.isIntersecting) away.add(key); else away.delete(key);
      }
      show();
    });
    for (const node of Object.values(watched)) if (node) seen.observe(node);
  }
  // Away while a text field has the focus (the on-screen keyboard is up).
  document.addEventListener("focusin", (event) => { if (event.target.matches?.("input:not([type=checkbox]):not([type=radio]), textarea, select")) { away.add("typing"); show(); } });
  document.addEventListener("focusout", () => { away.delete("typing"); show(); });

  bar.hidden = false;
  document.body.classList.add("has-phone-bar");
  document.documentElement.classList.add("has-phone-bar");
  show();
}
