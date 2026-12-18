// The recorded-run file: what goes in, what is kept out, and how it is checked.
// Pure code with no DOM, shared by the recorder, the player, tools/replay-add.mjs and the tests.
//
// A replay is a record of one genuine run on the deployed sites: the list, each consent card and
// its answer, the runtime's trace events (agent steps, model calls by name only, each shop's tool
// calls and results), the quotes the assistant recorded, the shops' own answers to the page's
// re-check, the chat messages and the timings. It never holds a key, a token or a request header.

export class ReplayFormat {
  static FORMAT = "cornernet-replay/1";

  /** The only fields of a runtime trace event that are kept. Headers and request bodies are not among them. */
  static TRACE_FIELDS = ["phase", "id", "kind", "parent", "status", "agent", "origin", "peerOrigin", "tool", "toolKind",
    "model", "respModel", "verifiedReal", "routerHost", "mock", "brand", "network", "method", "url", "preview", "args", "result", "durationMs", "error", "input"];

  /** What a secret looks like. Each entry: a name and a pattern. */
  static SECRET_PATTERNS = [
    ["an API key (sk-…)", /\bsk-[A-Za-z0-9_-]{12,}/],
    ["a bearer token", /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/i],
    ["an authorization field", /["']?authorization["']?\s*[:=]/i],
    ["an API key field", /["']?(?:x-)?api[_-]?key["']?\s*[:=]\s*["'][^"']{6,}/i],
    ["a token field", /["'](?:access_|refresh_|id_|backend_)?token["']\s*:\s*["'][^"']{6,}/i],
    ["a JSON web token", /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
    ["a cookie", /\b(?:set-)?cookie["']?\s*[:=]/i],
    ["a long unbroken secret-like string", /(?<![A-Za-z0-9_-])(?=[A-Za-z0-9_-]*[0-9])(?=[A-Za-z0-9_-]*[A-Za-z])[A-Za-z0-9_-]{40,}(?![A-Za-z0-9_-])/],
  ];

  /**
   * Look for anything that reads like a key or token.
   *
   * :param text: The file's text.
   * :return: A list of what was found, each with the kind and a short masked sample. Empty when clean.
   */
  static findSecrets(text) {
    const found = [];
    for (const [kind, pattern] of ReplayFormat.SECRET_PATTERNS) {
      const match = pattern.exec(String(text));
      if (match) {
        found.push({ kind, sample: `${match[0].slice(0, 6)}… (${match[0].length} characters, at ${match.index})` });
      }
    }
    return found;
  }

  /** Replace anything secret-like inside a value (deep) with "[removed]". Keeps the shape. */
  static redact(value) {
    if (typeof value === "string") {
      let out = value;
      for (const [, pattern] of ReplayFormat.SECRET_PATTERNS) {
        out = out.replace(new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`), "[removed]");
      }
      return out;
    }
    if (Array.isArray(value)) {
      return value.map(ReplayFormat.redact);
    }
    if (value && typeof value === "object") {
      const out = {};
      for (const [key, inner] of Object.entries(value)) {
        if (/^(authorization|.*api[_-]?key|.*_token|token|(set-)?cookie|.*secret|password|headers)$/i.test(key)) continue;
        out[key] = ReplayFormat.redact(inner);
      }
      return out;
    }
    return value;
  }

  /** One trace event, cut down to the kept fields and redacted. Returns plain JSON data. */
  static scrubTrace(event) {
    const kept = {};
    for (const field of ReplayFormat.TRACE_FIELDS) {
      if (event[field] !== undefined) kept[field] = event[field];
    }
    let plain;
    try {
      plain = JSON.parse(JSON.stringify(kept));
    } catch {
      plain = { phase: event.phase, id: event.id, kind: event.kind, status: event.status };
    }
    return ReplayFormat.redact(plain);
  }

  /** The model and router the run used, from its model calls (the most used one). */
  static modelOf(events) {
    const counts = new Map();
    for (const entry of events) {
      const ev = entry.ev;
      // Count each call once, at its end, by the model the provider says answered (when it says).
      if (entry.type === "trace" && ev && ev.kind === "model_call" && ev.phase === "end" && (ev.respModel || ev.model)) {
        const key = `${ev.respModel || ev.model}\n${ev.routerHost || ""}\n${ev.mock ? "mock" : ""}`;
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    const top = [...counts].sort((a, b) => b[1] - a[1])[0];
    if (!top) return { model: "", router: "", mock: false };
    const [model, router, mock] = top[0].split("\n");
    return { model, router, mock: mock === "mock" };
  }

  /** True for a run that did not use a real model on real sites: the scripted test model or a local address. */
  static isScripted(replay) {
    const local = (origin) => /^(?!https:)|\/\/(localhost|127\.0\.0\.1|\[::1\])([:/]|$)/.test(String(origin || ""));
    return Boolean(replay.scripted) || /mock/i.test(replay.model || "") || !replay.model
      || /scripted-model|127\.0\.0\.1|localhost/.test(replay.router || "")
      || local(replay.origin) || (replay.partners || []).some((partner) => local(partner.origin));
  }

  /**
   * Check a replay before it is published or played.
   *
   * :param replay: The parsed file.
   * :param text: The file's exact text, for the secret scan.
   * :return: { ok, problems }: every reason it must not be used.
   */
  static check(replay, text) {
    const problems = [];
    if (!replay || replay.format !== ReplayFormat.FORMAT) problems.push(`format is not ${ReplayFormat.FORMAT}`);
    if (!replay || !Array.isArray(replay.events) || !replay.events.length) problems.push("no events");
    if (replay && !/^\d{4}-\d{2}-\d{2}T/.test(replay.recordedAt || "")) problems.push("no recording date");
    for (const hit of ReplayFormat.findSecrets(text)) problems.push(`looks like it holds ${hit.kind}: ${hit.sample}`);
    if (replay && Array.isArray(replay.events)) {
      let last = 0;
      for (const entry of replay.events) {
        if (typeof entry.t !== "number" || entry.t < last) {
          problems.push("events are not in time order");
          break;
        }
        last = entry.t;
      }
      if (!replay.events.some((entry) => entry.type === "quote")) problems.push("no quote was recorded, so there is no basket to show");
    }
    return { ok: problems.length === 0, problems };
  }

  /** A short file name for a run: 2026-12-20-nemotron-3-ultra.json */
  static fileName(replay) {
    const model = String(replay.model || "model").split("/").pop().replace(/:.*$/, "").replace(/[^a-z0-9.]+/gi, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 40);
    return `${String(replay.recordedAt).slice(0, 10)}-${model || "model"}.json`;
  }
}
