// Developer-only: records one genuine run so it can be replayed for visitors without a key.
// Loaded only when the page address carries ?record=1. It adds a small "Recording" panel with a
// Save button; nothing is uploaded, the file is downloaded to this computer. Then:
//   node tools/replay-add.mjs ~/Downloads/<file>.json     (checks it and adds it to replays/)
//
// What it captures is listed in js/replay-format.js. It never reads the saved key: it listens to
// the runtime's trace bus and keeps a fixed list of fields, with no headers and no request bodies.
import { ReplayFormat } from "./replay-format.js";
import { PARTNERS } from "./partners.js";
import { DemoClock } from "./demo-clock.js";

export class RunRecorder {
  static active = null;

  /** Tags an answer bubble may keep. Everything else is recorded as its text only. */
  static TAGS = new Set(["P", "UL", "OL", "LI", "STRONG", "EM", "B", "I", "CODE", "PRE", "BR", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "A", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "DIV", "SPAN"]);

  /**
   * :param engine: The runtime engine.
   * :param trace: The runtime's trace bus.
   * :param page: The basket page (BasketPage.page).
   */
  constructor(engine, trace, page) {
    this.engine = engine;
    this.trace = trace;
    this.page = page;
    this.events = [];
    this.startedAt = null;
    this.list = null;
  }

  static start(engine, trace, page) {
    if (RunRecorder.active) return RunRecorder.active;
    const recorder = new RunRecorder(engine, trace, page);
    recorder.hook();
    recorder.panel();
    RunRecorder.active = recorder;
    return recorder;
  }

  push(type, data = {}) {
    if (this.startedAt === null) this.startedAt = performance.now();
    this.events.push({ t: Math.round(performance.now() - this.startedAt), type, ...ReplayFormat.redact(JSON.parse(JSON.stringify(data))) });
    if (this.count) this.count.textContent = `${this.events.length} events`;
  }

  /** An answer bubble as a small tree of allowed tags and text, never markup. */
  static tree(node) {
    if (node.nodeType === 3) return node.textContent;
    if (node.nodeType !== 1) return "";
    const children = [...node.childNodes].map(RunRecorder.tree).filter((child) => child !== "");
    if (!RunRecorder.TAGS.has(node.tagName)) return children.length === 1 ? children[0] : { tag: "span", children };
    const out = { tag: node.tagName.toLowerCase(), children };
    if (node.tagName === "A" && /^https?:\/\//.test(node.href || "")) out.href = node.href;
    return out;
  }

  hook() {
    const { engine, trace, page } = this;
    trace.addEventListener("event", (e) => this.push("trace", { ev: ReplayFormat.scrubTrace(e.detail) }));

    // The visitor's message starts a turn; the list as it stood then is what the shops were asked about.
    const streamTurn = engine.streamTurn.bind(engine);
    engine.streamTurn = (text, options) => {
      if (!this.list) {
        const state = page.getState();
        this.list = { text: state.list.text, pin: state.settings.pin, needBy: state.settings.needBy, priority: state.settings.priority };
        this.push("list", this.list);
      }
      this.push("say", { text: String(text) });
      const stream = streamTurn(text, options);
      const iterate = stream[Symbol.asyncIterator].bind(stream);
      const recorder = this;
      stream[Symbol.asyncIterator] = function recorded() {
        const inner = iterate();
        return {
          async next(...args) {
            const step = await inner.next(...args);
            if (!step.done && step.value && step.value.type === "turn.completed") {
              // The page draws the answer just after this event; read what it drew.
              setTimeout(() => {
                const bubbles = [...document.querySelectorAll("#ns-msgs .ns-msg.bot:not(.ns-consent):not(.ns-turn-status)")];
                const last = bubbles[bubbles.length - 1];
                if (last) recorder.push("answer", { tree: RunRecorder.tree(last).children || [last.textContent] });
                recorder.push("turn-end");
              }, 400);
            }
            return step;
          },
          return: inner.return ? inner.return.bind(inner) : undefined,
          throw: inner.throw ? inner.throw.bind(inner) : undefined,
        };
      };
      return stream;
    };

    // Each consent card and its answer. site.js has already wrapped onConsent; wrap that.
    const consent = engine.onConsent;
    engine.onConsent = async (info) => {
      const card = { peerLabel: info.peerLabel, peerOrigin: info.peerOrigin, requestText: info.requestText, est: info.est ? { totalTokens: info.est.totalTokens, costText: info.est.costText } : undefined };
      this.push("consent-ask", { card });
      const decision = await consent(info);
      this.push("consent-answer", { peerOrigin: info.peerOrigin, decision: decision === "decline" ? "decline" : "allow" });
      return decision;
    };

    // The quotes the assistant recorded, and what the page said back.
    const recordQuote = page.recordQuote.bind(page);
    page.recordQuote = async (input) => {
      const at = this.events.length;
      this.push("quote", { input });
      const result = await recordQuote(input);
      this.events[at].verification = result && result.verification ? ReplayFormat.redact(JSON.parse(JSON.stringify(result.verification))) : null;
      return result;
    };

    // The shops' own answers to the page's re-check (each shop's quote_items, run in the browser).
    const verifier = page.verifier;
    if (verifier) {
      const read = verifier.read.bind(verifier);
      verifier.read = async (origin, name, args) => {
        try {
          const result = await read(origin, name, args);
          this.push("shop-read", { origin, name, args, result });
          return result;
        } catch (error) {
          this.push("shop-read", { origin, name, args, error: String(error && error.message ? error.message : error) });
          throw error;
        }
      };
    }
  }

  /** The finished recording as data. */
  build() {
    const { model, router, mock } = ReplayFormat.modelOf(this.events);
    const scripted = mock || Boolean(this.engine.mockLLM) || Boolean(this.engine.publisherFundedLLM);
    const replay = {
      format: ReplayFormat.FORMAT,
      recordedAt: new Date(Date.now() - (this.events.length ? this.events[this.events.length - 1].t : 0)).toISOString(),
      origin: location.origin,
      model,
      router,
      scripted,
      clock: { mode: DemoClock.mode, stamp: DemoClock.stamp() },
      list: this.list,
      partners: PARTNERS.map((shop) => ({ id: shop.id, name: shop.name, origin: shop.origin })),
      durationMs: this.events.length ? this.events[this.events.length - 1].t : 0,
      events: this.events,
    };
    return replay;
  }

  save() {
    const replay = this.build();
    const text = `${JSON.stringify(replay, null, 1)}\n`;
    const check = ReplayFormat.check(replay, text);
    this.note.textContent = check.ok
      ? `Saved ${ReplayFormat.fileName(replay)}. Next: node tools/replay-add.mjs <that file>`
      : `Saved, but it will be refused: ${check.problems.join("; ")}`;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    link.download = ReplayFormat.fileName(replay);
    link.click();
    URL.revokeObjectURL(link.href);
    return { replay, text, check };
  }

  panel() {
    const box = document.createElement("div");
    box.className = "replay-recorder";
    box.setAttribute("role", "status");
    const title = document.createElement("b");
    title.textContent = "Recording this run";
    this.count = document.createElement("span");
    this.count.textContent = "0 events";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-quiet";
    button.textContent = "Save recording";
    button.addEventListener("click", () => this.save());
    this.note = document.createElement("small");
    this.note.textContent = "Developer tool. Keys and headers are never recorded. The list, the PIN and what you type in the chat are, and the file is published: use the example list and PIN 560034.";
    box.append(title, this.count, button, this.note);
    document.body.append(box);
  }
}
