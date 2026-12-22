/**
 * The neighbourhood clock every CornerNet site shares. It is always Asia/Kolkata time,
 * whatever the viewer's time zone. Demo mode, the default, is a fixed Saturday 2:00 pm so
 * slots, quotes and the example split come out the same for everyone; live mode is the real
 * Kolkata time. The choice is kept per site in localStorage. The clock carries no personal
 * data: it reaches a shop only as a stamp such as "Sat 14:00" inside a quote request or a
 * quote_items call, and both sides read it the same way.
 */
const PLACE = "Lakeview Layout";

export class DemoClock {
  static ZONE = "Asia/Kolkata";
  static DEMO = { day: "Sat", time: "14:00" };
  static STORAGE_KEY = "cornernet-clock";
  static PLACE = PLACE;
  /** Tests replace this to pin live time. */
  static dateNow = () => new Date();
  static mode = DemoClock.load();
  static listeners = new Set();
  static timer = null;

  static load() {
    try {
      return globalThis.localStorage && globalThis.localStorage.getItem(DemoClock.STORAGE_KEY) === "live" ? "live" : "demo";
    } catch {
      return "demo";
    }
  }

  static setMode(mode) {
    DemoClock.mode = mode === "live" ? "live" : "demo";
    try {
      globalThis.localStorage && globalThis.localStorage.setItem(DemoClock.STORAGE_KEY, DemoClock.mode);
    } catch {
      /* private mode: the choice lasts for this page only */
    }
    for (const fn of DemoClock.listeners) fn(DemoClock.mode);
  }

  static toggle() {
    DemoClock.setMode(DemoClock.mode === "live" ? "demo" : "live");
  }

  static onChange(fn) {
    DemoClock.listeners.add(fn);
  }

  /** Day and time in Kolkata for an instant, whatever the process or browser time zone. */
  static kolkata(date) {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: DemoClock.ZONE, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
    const get = (type) => (parts.find((p) => p.type === type) || {}).value || "";
    return { day: get("weekday"), time: `${get("hour").padStart(2, "0")}:${get("minute").padStart(2, "0")}` };
  }

  /** {day, time, mode} for now: the fixed demo time, or live Kolkata time. */
  static now() {
    const when = DemoClock.mode === "live" ? DemoClock.kolkata(DemoClock.dateNow()) : { ...DemoClock.DEMO };
    return { ...when, mode: DemoClock.mode };
  }

  /** "HH:MM" now. */
  static time() {
    return DemoClock.now().time;
  }

  /** "Sat 14:00": what goes into a request to a shop. */
  static stamp() {
    const n = DemoClock.now();
    return `${n.day} ${n.time}`;
  }

  /** "Sat 2:00 pm" for people. */
  static label(n = DemoClock.now()) {
    const [h, m] = n.time.split(":").map(Number);
    const hour12 = h % 12 || 12;
    return `${n.day} ${hour12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
  }

  /** The "HH:MM" inside "Sat 14:00", "now: Sat 14:00" or "14:00"; null when there is none. */
  static parse(text) {
    const match = /(?:^|\s)(\d{1,2}):(\d{2})(?:\s|$)/.exec(String(text || ""));
    if (!match) return null;
    const h = Number(match[1]);
    const m = Number(match[2]);
    if (h > 23 || m > 59) return null;
    return `${String(h).padStart(2, "0")}:${match[2]}`;
  }

  /** The header line: "Demo time: Sat 2:00 pm · Lakeview Layout". */
  static title() {
    return `${DemoClock.mode === "live" ? "Live time" : "Demo time"}: ${DemoClock.label()} · ${PLACE}`;
  }

  /**
   * The words the header clock shows in a mode. build.mjs writes the demo ones into each
   * page's HTML, so the header is complete on first paint and nothing moves when this
   * script arrives; mount() then draws the same thing and wires the button.
   */
  static parts(mode = DemoClock.mode) {
    const live = mode === "live";
    const when = live ? DemoClock.kolkata(DemoClock.dateNow()) : DemoClock.DEMO;
    return {
      text: `${live ? "Live time" : "Demo time"}: ${DemoClock.label(when)}`,
      place: ` · ${PLACE}`,
      button: live ? "Use demo time" : "Use live time",
      title: live ? "Back to the fixed demo clock, Saturday 2:00 pm in Lakeview Layout." : "Switch to the real time in Lakeview Layout (Asia/Kolkata).",
    };
  }

  /**
   * Render the clock and its toggle into a header container, and keep it current. The parts are made once and only
   * their words change, so the button keeps the keyboard's place. `onSwitch(container)` runs after demo and live time
   * change places, not when a minute passes.
   */
  static mount(container, onSwitch) {
    if (!container || typeof document === "undefined") return;
    container.textContent = "";
    const text = document.createElement("span");
    text.className = "clock-text";
    const strong = document.createElement("b");
    text.appendChild(strong);
    const place = document.createElement("span");
    place.className = "clock-place";
    text.appendChild(place);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "clock-toggle";
    button.addEventListener("click", DemoClock.toggle);
    container.appendChild(text);
    container.appendChild(button);
    const draw = () => {
      const parts = DemoClock.parts();
      if (strong.textContent !== parts.text) strong.textContent = parts.text;
      if (place.textContent !== parts.place) place.textContent = parts.place;
      if (button.textContent !== parts.button) button.textContent = parts.button;
      button.title = parts.title;
    };
    draw();
    // The HTML already holds the demo clock; this marks the one whose button works.
    if (typeof container.setAttribute === "function") container.setAttribute("data-mounted", "");
    DemoClock.onChange(() => { draw(); onSwitch?.(container); });
    if (typeof setInterval === "function" && !DemoClock.timer) {
      DemoClock.timer = setInterval(() => { if (DemoClock.mode === "live") draw(); }, 30000);
      if (DemoClock.timer && typeof DemoClock.timer.unref === "function") DemoClock.timer.unref();
    }
  }
}
