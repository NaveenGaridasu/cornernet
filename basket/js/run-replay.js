// "Watch a real run (no key needed)": plays a recorded run through the page's own components.
//
// The recording (replays/<date>-<model>.json, made by js/run-recorder.js during a genuine run on
// the deployed sites) is replayed event by event: the list is saved with the page's own code, each
// consent card is the runtime's own card (stamped "Replayed" and answered as it was answered
// then), the trace events go through the runtime's own trace bus, each quote goes through the
// page's own recordQuote, and the re-check gets the shop's recorded answer.
//
// Nothing is sent while it plays: no shop, no router, no model. The page's re-check tool is
// swapped for one that reads the recording, and tools/replay-check.mjs asserts zero requests.
// A banner says so for as long as the replay is on screen.
import { BasketPage } from "./basket-page.js";
import { ReplayFormat } from "./replay-format.js";

/** Stands in for the quote re-checker during a replay: answers from the recording only. */
class RecordedReads {
  constructor(events) {
    this.reads = events.filter((entry) => entry.type === "shop-read");
    this.used = new Set();
  }

  reset() {
    this.used.clear();
  }

  async read(origin, name) {
    const index = this.reads.findIndex((entry, i) => !this.used.has(i) && entry.origin === origin && entry.name === name);
    if (index === -1) {
      throw new Error("not contacted");
    }
    this.used.add(index);
    const entry = this.reads[index];
    if (entry.error) {
      throw new Error(entry.error);
    }
    return structuredClone(entry.result);
  }
}

export class RunReplay {
  static INDEX = "replays/index.json";
  static SPEEDS = [1, 2, 4];
  static active = null;

  /**
   * Offer the newest published recording, if there is one.
   *
   * :param runtime: { engine, trace, defaultConsent } from the assistant mount.
   */
  static async mount(runtime) {
    const offer = document.querySelector("#replay-offer");
    if (!offer) return null;
    let run = null;
    try {
      const response = await fetch(RunReplay.INDEX);
      const index = response.ok ? await response.json() : { runs: [] };
      run = (index.runs || [])[index.runs.length - 1] || null;
    } catch {
      run = null;
    }
    if (!run) return null;
    const scripted = ReplayFormat.isScripted(run);
    const about = offer.querySelector("#replay-about");
    about.textContent = "";
    const link = document.createElement("a");
    link.href = `replays/${run.file}`;
    link.textContent = "the raw recording";
    about.append(
      `${scripted ? "A scripted test run" : "A real run"}, recorded on ${RunReplay.day(run.recordedAt)} with ${scripted ? "the scripted test model" : run.model}. It plays back on this page and nothing is sent. Anyone can read `,
      link,
      `. SHA-256 ${String(run.sha256).slice(0, 16)}…`,
    );
    const button = offer.querySelector("#replay-start");
    button.textContent = scripted ? "Watch a scripted test run (no key needed)" : "Watch a real run (no key needed)";
    button.addEventListener("click", () => RunReplay.open(run, runtime, button));
    offer.hidden = false;
    // The hero's "see a run" button now leads to this recording instead of the short test clip.
    for (const button of document.querySelectorAll("#hero-watch, #hood-watch")) button.textContent = scripted ? "Watch a test run" : "Watch a real run";
    return run;
  }

  static day(iso) {
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
  }

  static clock(ms) {
    const seconds = Math.max(0, Math.round(ms / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  }

  static async sha256(buffer) {
    const digest = await crypto.subtle.digest("SHA-256", buffer);
    return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }

  /** Fetch the recording, check it against its published hash, then start. */
  static async open(run, runtime, button) {
    if (RunReplay.active) return RunReplay.active;
    const about = document.querySelector("#replay-about");
    button.disabled = true;
    try {
      const response = await fetch(`replays/${run.file}`);
      const buffer = await response.arrayBuffer();
      const hash = await RunReplay.sha256(buffer);
      if (hash !== run.sha256) {
        throw new Error("The recording does not match its published hash, so it will not be played.");
      }
      const text = new TextDecoder().decode(buffer);
      const replay = JSON.parse(text);
      const check = ReplayFormat.check(replay, text);
      if (!check.ok) {
        throw new Error(`The recording was refused: ${check.problems[0]}.`);
      }
      const player = new RunReplay(replay, { ...run, sha256: hash }, runtime);
      RunReplay.active = player;
      await player.enter();
      player.play();
      return player;
    } catch (error) {
      about.textContent = String(error && error.message ? error.message : error);
      about.setAttribute("role", "alert");
      return null;
    } finally {
      button.disabled = false;
    }
  }

  constructor(replay, run, runtime) {
    this.replay = replay;
    this.run = run;
    this.runtime = runtime;
    this.page = BasketPage.page;
    this.events = replay.events;
    this.duration = replay.durationMs || (this.events.length ? this.events[this.events.length - 1].t : 0);
    this.reads = new RecordedReads(this.events);
    this.cursor = 0;
    this.time = 0;
    this.speed = 2;
    this.playing = false;
    this.busy = Promise.resolve();
    this.cards = new Map();
    this.openSpans = new Map();
    this.scripted = ReplayFormat.isScripted(replay);
    this.timer = 0;
  }

  // ---------- entering and leaving ----------

  async enter() {
    const page = this.page;
    this.saved = {
      text: page.listText, settings: { ...page.settings }, quotes: page.quotes, contacts: page.contacts,
      silent: new Set(page.silent), verifier: page.verifier,
      badge: RunReplay.snapshot(document.querySelector("#agent-app .ns-llmbadge")),
      status: RunReplay.snapshot(document.querySelector("#agent-app #ns-status-text")),
    };
    page.verifier = this.reads;
    document.documentElement.dataset.replay = "on";
    this.lock(true);
    this.buildBar();
    this.tags = ["#board .wrap", "#receipt .wrap", "#agent-app"].map((selector) => {
      const host = document.querySelector(selector);
      if (!host) return null;
      const tag = document.createElement("p");
      tag.className = "replay-tag";
      tag.textContent = `Replay · recorded ${RunReplay.day(this.replay.recordedAt)} · nothing is being sent now`;
      host.prepend(tag);
      return tag;
    }).filter(Boolean);
    await this.reset();
    document.querySelector("#assistant").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    this.say("Replay started. Nothing is being sent now.");
  }

  static snapshot(node) {
    return node ? { node, className: node.className, text: node.textContent, title: node.title } : null;
  }

  static restore(shot) {
    if (!shot) return;
    shot.node.className = shot.className;
    shot.node.textContent = shot.text;
    shot.node.title = shot.title;
  }

  /** While a replay is on screen the list and the chat box cannot be used, so nothing real is sent by mistake. */
  lock(on) {
    for (const selector of ["#list-form", "#agent-app .ns-inputbar", "#agent-app [data-ns-slot='settings']", "#list-example", "#nav-example"]) {
      for (const node of document.querySelectorAll(selector)) {
        node.inert = on;
      }
    }
  }

  async exit() {
    this.pause();
    await this.busy;
    await this.reset();
    const page = this.page;
    page.verifier = this.saved.verifier;
    page.quotes = this.saved.quotes;
    page.contacts = this.saved.contacts;
    page.silent = this.saved.silent;
    page.saveList({ text: this.saved.text, ...this.saved.settings });
    RunReplay.restore(this.saved.badge);
    RunReplay.restore(this.saved.status);
    for (const tag of this.tags) tag.remove();
    this.bar.remove();
    document.body.classList.remove("has-replay-bar");
    this.lock(false);
    delete document.documentElement.dataset.replay;
    RunReplay.active = null;
    document.querySelector("#replay-start")?.focus();
  }

  /** Back to the start of the recording: an empty board, receipt and chat, as the run began. */
  async reset() {
    clearTimeout(this.timer);
    // Close anything the trace panel still shows as running, then take this replay's rows away.
    for (const ev of this.openSpans.values()) this.emit({ ...ev, phase: "end", status: "ok" });
    this.openSpans.clear();
    for (const node of document.querySelectorAll("#ns-msgs [data-replay], #ns-rows [data-id^='replay-']")) node.remove();
    const status = document.querySelector("#agent-app #ns-status");
    if (status) status.classList.remove("busy");
    this.cards.clear();
    this.reads.reset();
    const page = this.page;
    page.quotes = [];
    page.contacts = [];
    page.silent = new Set();
    page.saveList({ text: "", pin: "560", needBy: "19:00", priority: "cheapest" });
    page.renderReceipt();
    this.cursor = 0;
    this.time = 0;
  }

  // ---------- the clock ----------

  play() {
    if (this.cursor >= this.events.length) {
      this.busy = this.busy.then(() => this.reset());
    }
    this.playing = true;
    this.last = performance.now();
    this.paint();
    this.tick();
  }

  pause() {
    this.playing = false;
    clearTimeout(this.timer);
    this.paint();
  }

  tick() {
    clearTimeout(this.timer);
    if (!this.playing) return;
    this.timer = setTimeout(() => {
      const now = performance.now();
      this.time = Math.min(this.duration, this.time + (now - this.last) * this.speed);
      this.last = now;
      this.busy = this.busy.then(() => this.catchUp(false)).then(() => {
        this.paint();
        if (this.cursor >= this.events.length) {
          this.playing = false;
          this.time = this.duration;
          this.paint();
          this.say("The replay has ended. Connect your own AI to run it live.");
        } else {
          this.tick();
        }
      });
    }, 80);
  }

  /** Apply every event due by now. */
  async catchUp(instant) {
    while (this.cursor < this.events.length && this.events[this.cursor].t <= this.time) {
      const entry = this.events[this.cursor];
      this.cursor += 1;
      await this.apply(entry, instant);
    }
  }

  async seek(ms) {
    const wasPlaying = this.playing;
    this.pause();
    this.busy = this.busy.then(async () => {
      await this.reset();
      this.time = Math.max(0, Math.min(this.duration, ms));
      await this.catchUp(true);
      this.paint();
    });
    await this.busy;
    if (wasPlaying && this.cursor < this.events.length) this.play();
  }

  /** Jump over a wait to just before the next thing that happened. */
  skip() {
    if (this.cursor < this.events.length) {
      this.time = Math.max(this.time, this.events[this.cursor].t);
      this.last = performance.now();
      this.paint();
    }
  }

  // ---------- one event ----------

  async apply(entry, instant) {
    const page = this.page;
    switch (entry.type) {
      case "list":
        page.saveList({ text: entry.text, pin: entry.pin, needBy: entry.needBy, priority: entry.priority });
        break;
      case "say":
        this.bubble("user").textContent = entry.text;
        break;
      case "answer": {
        const bubble = this.bubble("bot");
        bubble.classList.add("ns-rich");
        for (const child of entry.tree || []) bubble.append(RunReplay.build(child));
        break;
      }
      case "consent-ask":
        this.askConsent(entry.card);
        break;
      case "consent-answer":
        this.answerConsent(entry);
        break;
      case "trace":
        this.emit(this.renamed(entry.ev));
        break;
      case "quote":
        await page.recordQuote(structuredClone(entry.input));
        break;
      case "turn-end": {
        const status = document.querySelector("#agent-app #ns-status");
        if (status) status.classList.remove("busy");
        page.turnEnded();
        break;
      }
      default:
        break;
    }
    if (!instant) this.scrollChat();
  }

  bubble(who) {
    const messages = document.querySelector("#ns-msgs");
    const node = document.createElement("div");
    node.className = `ns-msg ${who}`;
    node.dataset.replay = "1";
    messages.append(node);
    return node;
  }

  scrollChat() {
    const messages = document.querySelector("#ns-msgs");
    if (messages) messages.scrollTop = messages.scrollHeight;
  }

  /** Rebuild a recorded answer from its tree of allowed tags. Text is always set as text. */
  static build(tree) {
    if (typeof tree === "string") return document.createTextNode(tree);
    const allowed = ["p", "ul", "ol", "li", "strong", "em", "b", "i", "code", "pre", "br", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "a", "table", "thead", "tbody", "tr", "th", "td", "div", "span"];
    const node = document.createElement(allowed.includes(tree.tag) ? tree.tag : "span");
    if (tree.tag === "a" && /^https?:\/\//.test(tree.href || "")) {
      node.href = tree.href;
      node.rel = "noopener";
    }
    for (const child of tree.children || []) node.append(RunReplay.build(child));
    return node;
  }

  /** The runtime's own consent card, stamped and not clickable: it is answered as it was in the run. */
  askConsent(card) {
    const before = new Set(document.querySelectorAll("#ns-msgs .ns-consent"));
    // The promise settles when the card is answered below; a card removed by a rewind never settles.
    Promise.resolve(this.runtime.defaultConsent(card)).catch(() => {});
    const node = [...document.querySelectorAll("#ns-msgs .ns-consent")].find((el) => !before.has(el));
    if (!node) return;
    node.dataset.replay = "1";
    const actions = node.querySelector(".ns-consent-actions");
    if (actions) actions.inert = true;
    const stamp = document.createElement("span");
    stamp.className = "replay-stamp";
    stamp.textContent = "Replayed";
    node.querySelector(".ns-consent-title")?.append(" ", stamp);
    this.cards.set(card.peerOrigin, { node, card });
  }

  answerConsent(entry) {
    const held = this.cards.get(entry.peerOrigin);
    if (!held) return;
    const actions = held.node.querySelector(".ns-consent-actions");
    if (actions) {
      actions.inert = false;
      actions.querySelector(`button[data-d="${entry.decision === "decline" ? "decline" : "allow"}"]`)?.click();
    }
    this.page.logContact({ shop: held.card.peerLabel, host: held.card.peerOrigin, what: "asked its assistant", request: held.card.requestText, decision: entry.decision === "decline" ? "declined" : "allowed" });
  }

  /** Recorded span ids get a prefix, so they can never collide with a real run in this tab. */
  renamed(ev) {
    const out = structuredClone(ev);
    if (out.id) out.id = `replay-${out.id}`;
    if (out.parent) out.parent = `replay-${out.parent}`;
    return out;
  }

  /** Send one event through the runtime's own trace bus, so its agents panel draws it. */
  emit(ev) {
    const trace = this.runtime.trace;
    if (ev.id && ev.phase === "start") this.openSpans.set(ev.id, ev);
    if (ev.id && ev.phase === "end") this.openSpans.delete(ev.id);
    trace.dispatchEvent(new CustomEvent("event", { detail: { ...ev, replayed: true } }));
  }

  // ---------- the banner ----------

  buildBar() {
    const bar = document.createElement("div");
    bar.className = "replay-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Replay of a recorded run");
    const label = document.createElement("p");
    label.className = "replay-label";
    const strong = document.createElement("b");
    strong.textContent = "Replay";
    label.append(strong, ` of ${this.scripted ? "a scripted test run" : "a real run"} on ${RunReplay.day(this.replay.recordedAt)} with ${this.scripted ? "the scripted test model" : this.replay.model}. Nothing is being sent now. Connect your own AI to run it live.`);
    const controls = document.createElement("div");
    controls.className = "replay-controls";
    const button = (text, handler, cls = "btn btn-quiet btn-sm") => {
      const node = document.createElement("button");
      node.type = "button";
      node.className = cls;
      node.textContent = text;
      node.addEventListener("click", handler);
      controls.append(node);
      return node;
    };
    this.toggle = button("Pause", () => {
      if (this.playing) this.pause();
      else this.play();
    }, "btn btn-sm replay-toggle");
    this.range = document.createElement("input");
    this.range.type = "range";
    this.range.min = "0";
    this.range.max = String(this.duration);
    this.range.step = "100";
    this.range.className = "replay-range";
    this.range.setAttribute("aria-label", "Position in the recorded run");
    this.range.addEventListener("change", () => this.seek(Number(this.range.value)));
    controls.append(this.range);
    this.clockText = document.createElement("span");
    this.clockText.className = "replay-time";
    controls.append(this.clockText);
    this.speedButton = button(`${this.speed}×`, () => {
      this.speed = RunReplay.SPEEDS[(RunReplay.SPEEDS.indexOf(this.speed) + 1) % RunReplay.SPEEDS.length];
      this.paint();
    });
    this.speedButton.title = "Change the playback speed";
    this.skipButton = button("Skip wait", () => this.skip());
    this.skipButton.title = "Jump to the next thing that happened";
    button("End replay", () => this.exit());
    this.live = document.createElement("p");
    this.live.className = "sr-only";
    this.live.setAttribute("aria-live", "polite");
    bar.append(label, controls, this.live);
    bar.addEventListener("keydown", (event) => {
      if (event.key === "Escape") this.exit();
    });
    document.body.append(bar);
    document.body.classList.add("has-replay-bar");
    this.bar = bar;
    this.paint();
  }

  paint() {
    if (!this.bar) return;
    const ended = this.cursor >= this.events.length && !this.playing;
    this.toggle.textContent = this.playing ? "Pause" : ended ? "Play again" : "Play";
    this.toggle.setAttribute("aria-label", this.playing ? "Pause the replay" : ended ? "Play the replay again" : "Play the replay");
    if (document.activeElement !== this.range) this.range.value = String(Math.round(this.time));
    const text = `${RunReplay.clock(this.time)} / ${RunReplay.clock(this.duration)}`;
    this.clockText.textContent = text;
    this.range.setAttribute("aria-valuetext", `${RunReplay.clock(this.time)} of ${RunReplay.clock(this.duration)}`);
    this.speedButton.textContent = `${this.speed}×`;
    this.speedButton.setAttribute("aria-label", `Playback speed ${this.speed} times. Press to change.`);
    this.skipButton.disabled = ended;
  }

  say(text) {
    if (this.live) this.live.textContent = text;
  }
}
