// CornerNet's scripted test model: a script that stands in for an AI model when a visitor has no key.
//
// It is NOT an AI. It follows fixed steps and can do two things: work through a shopping list, and pass on
// CornerNet's published answer to a question about CornerNet (the answer_question read). It reads
// chat requests in the OpenAI format (messages and tools in, one answer or tool calls out), so the
// agent network runs on it exactly as it runs on a real model: the same agents, the same tools, the
// same approval cards. It never invents a number: every figure it repeats comes from a tool result.
//
// It plays three roles, picked from the tools in each request:
// - the CornerNet basket agent (has shop tools): read the page -> save the list if the message is one
//   -> ask every shop the page routes items to -> record each quote -> ask the substitution helper
//   -> summarise from the board the page worked out. A question goes to answer_question first;
// - a shop's assistant, run in this browser after the visitor allowed that shop (has website_quote_items):
//   read the "Quote: ..." request -> call the shop's own price tool -> answer with a QUOTE line;
// - the substitution helper: restate what the shops reported missing, word for word.
//
// The address is /scripted-model/v1 on this site (agent-manifest.json, llm_router.base_url, with
// mock: true). scripted-model-sw.js answers it inside the visitor's browser, so nothing is sent to any
// server. A visitor who adds an AI key moves to the real router (llm_router.byok_router).
//
// This file is a plain script, not a module, so that the service worker (importScripts), the page
// (import) and the tests (import) can all load the same code. It ports tools/mock_llm.py; the
// differences are listed in basket/tests/scripted-model.test.mjs.
(function (root) {
  "use strict";

  /**
   * The scripted test model. Every method is static and has no state: an answer depends only on the
   * request it is given.
   */
  class ScriptedModel {
    /** The address the manifest names, on this site. */
    static BASE = "/scripted-model/v1";

    /** The model name in every answer, so a trace can tell these answers from a real model's. */
    static MODEL = "cornernet-scripted-test-model";

    /** Closes every answer the basket agent gives, so a copied or pictured answer still says what wrote it. */
    static NOTE = "Scripted test run: no AI wrote this answer. Every figure comes from the shops' own price tools.";

    /** Closes a published answer it passes on. */
    static ANSWER_NOTE = "Scripted test run: no AI wrote this answer. It is CornerNet's own published answer.";

    /** The one reply to anything that is not a shopping list, a request for quotes or a question CornerNet has answered. */
    static ONLY = "I'm CornerNet's scripted test model, not an AI, so I can do two things: work through a shopping list, and answer questions about CornerNet. Press \"Try the example list\" or paste your own list, then type \"get quotes for my list\". For any other question, add your AI key in AI model settings below.";

    /** A message that starts like this asks about the list on the page; it is not a list itself. */
    static ASK_STARTS = ["get quotes", "ask the shop", "ask shops", "ask them", "find", "compare", "which"];

    /** Words that ask for quotes on the list the page already has. */
    static ASKS = /\b(quotes?|split|compare|cheapest|prices?)\b/i;

    /** A message that starts like this is a question or a greeting, never a list. */
    static TALK = /^(who|what|why|how|when|where|can|could|would|will|do|does|did|is|are|am|hi|hello|hey|thanks|thank you|please tell|tell me|i'd|i would|i want to know)\b/i;

    /** An amount with a unit, or a count before a word: the mark of a one-line list with no comma. */
    static AMOUNT = /\d\s?(kg|g|l|ml|litres?|liters?|dozen|bunch(es)?|packs?|packets?|loaf|loaves|pieces?|pcs|eggs?)\b|^\s*\d+\s+[a-z]/i;

    /**
     * True when this address belongs to the scripted model.
     *
     * :param pathname: A URL's path.
     * :return: True for BASE and everything under it.
     */
    static owns(pathname) {
      return pathname === ScriptedModel.BASE || String(pathname).startsWith(`${ScriptedModel.BASE}/`);
    }

    /**
     * A message's text. The OpenAI format allows a string or a list of parts.
     *
     * :param content: A message's content.
     * :return: Its text.
     */
    static text(content) {
      if (typeof content === "string") return content;
      if (Array.isArray(content)) {
        return content.map((part) => (typeof part === "string" ? part : part && typeof part.text === "string" ? part.text : "")).join("");
      }
      return content === null || content === undefined ? "" : String(content);
    }

    /**
     * Split a request at the visitor's last message.
     *
     * :param messages: The request's messages.
     * :return: [the last user message's text, the messages after it].
     * :raises Error: When the request has no user message.
     */
    static turn(messages) {
      let last = -1;
      (messages || []).forEach((message, index) => { if (message && message.role === "user") last = index; });
      if (last < 0) throw new Error("the request has no user message");
      return [ScriptedModel.text(messages[last].content), messages.slice(last + 1)];
    }

    /**
     * The tool results of this turn, by tool name.
     *
     * :param after: The messages after the visitor's last message.
     * :return: An object from tool name to the list of its result strings, oldest first.
     */
    static toolResults(after) {
      const out = {};
      const names = {};
      for (const message of after) {
        if (message.role === "assistant") {
          for (const toolCall of message.tool_calls || []) names[toolCall.id] = toolCall.function.name;
        }
        if (message.role === "tool") {
          const name = names[message.tool_call_id] || message.name || "?";
          (out[name] = out[name] || []).push(ScriptedModel.text(message.content));
        }
      }
      return out;
    }

    /**
     * Read a tool result. The runtime wraps an action's answer as {action, status, result}.
     *
     * :param text: A tool result string.
     * :return: The wrapped result when there is one, else the parsed object, else {}.
     */
    static firstJson(text) {
      let data = {};
      try {
        data = JSON.parse(text);
      } catch {
        const match = /\{[\s\S]*\}/.exec(String(text));
        try { data = match ? JSON.parse(match[0]) : {}; } catch { data = {}; }
      }
      if (data && typeof data === "object" && !Array.isArray(data) && "result" in data) return data.result;
      return data;
    }

    /** One tool call in the OpenAI format. */
    static call(name, args, index = 0) {
      return { id: `call_${name}_${index}`, type: "function", function: { name, arguments: JSON.stringify(args) } };
    }

    /** The tools that are shops: not this page's own actions, and not the helper. */
    static shopTools(tools) {
      return tools.filter((tool) => !tool.startsWith("website_") && tool !== "render_cruse" && tool !== "substitution_helper");
    }

    /**
     * Find the JSON object after the word QUOTE in a shop's answer.
     *
     * :param text: A shop's answer, plain or as the runtime wrapped it (with its quotes escaped).
     * :return: The quote object, or null when the answer has none.
     */
    static quoteLine(text) {
      const sources = [];
      const wrapped = ScriptedModel.firstJson(text);
      if (wrapped && typeof wrapped.text === "string") sources.push(wrapped.text);
      sources.push(String(text).replace(/\\"/g, '"'));
      for (const source of sources) {
        const start = source.indexOf("QUOTE {");
        if (start < 0) continue;
        const from = start + "QUOTE ".length;
        let depth = 0;
        let inString = false;
        for (let i = from; i < source.length; i += 1) {
          const ch = source[i];
          if (inString) {
            if (ch === "\\") i += 1;
            else if (ch === '"') inString = false;
          } else if (ch === '"') {
            inString = true;
          } else if (ch === "{") {
            depth += 1;
          } else if (ch === "}") {
            depth -= 1;
            if (depth === 0) {
              try { return JSON.parse(source.slice(from, i + 1)); } catch { break; }
            }
          }
        }
      }
      return null;
    }

    /**
     * What a visitor's message asks for.
     *
     * :param user: The visitor's message.
     * :return: "list" for a shopping list, "quotes" for a request to quote the list on the page,
     *   "other" for anything else.
     */
    static intent(user) {
      const text = String(user).trim();
      const lower = text.toLowerCase();
      const asksAtStart = ScriptedModel.ASK_STARTS.some((start) => lower.startsWith(start));
      const talk = ScriptedModel.TALK.test(text) || text.endsWith("?");
      if (text.includes(",") && !asksAtStart && !talk) return "list";
      if (asksAtStart || ScriptedModel.ASKS.test(lower)) return "quotes";
      if (!talk && ScriptedModel.AMOUNT.test(text)) return "list";
      return "other";
    }

    /**
     * True when a message may be a question about CornerNet itself, so the published answers are looked at first.
     * A question about the visitor's own list is not one.
     *
     * :param user: The visitor's message.
     * :param kind: What intent() made of it.
     */
    static mayAskAboutUs(user, kind) {
      const text = String(user).trim();
      if (kind === "other") return true;
      const question = ScriptedModel.TALK.test(text) || text.endsWith("?") || /^which\b/i.test(text);
      return kind === "quotes" && question && !/\bmy (shopping )?(list|basket|items)\b/i.test(text);
    }

    /**
     * The basket agent's next step.
     *
     * :param user: The visitor's message.
     * :param after: The messages after it.
     * :param tools: The names of the tools in the request.
     * :return: [text, calls]: an answer, or the tool calls to make next.
     */
    static basket(user, after, tools) {
      const kind = ScriptedModel.intent(user);
      const signed = (text) => `${text}\n\n${ScriptedModel.NOTE}`;
      const res = ScriptedModel.toolResults(after);
      if (tools.includes("website_answer_question") && ScriptedModel.mayAskAboutUs(user, kind)) {
        const got = res.website_answer_question;
        if (!got) return [null, [ScriptedModel.call("website_answer_question", { question: String(user).trim().slice(0, 300) })]];
        const said = ScriptedModel.firstJson(got[got.length - 1]);
        if (said && said.answered) {
          return [`**${said.question}**\n\n${said.answer}\n\nProof: [${said.proof.label}](${said.proof.url}) · [This answer on its page](${said.page})\n\n${ScriptedModel.ANSWER_NOTE}`, []];
        }
      }
      if (kind === "other") return [ScriptedModel.ONLY, []];
      const shops = ScriptedModel.shopTools(tools);
      const last = (name) => res[name][res[name].length - 1];
      if (!res.website_get_basket_state) return [null, [ScriptedModel.call("website_get_basket_state", {})]];
      const state = ScriptedModel.firstJson(last("website_get_basket_state"));
      if (!state || !state.list) return [signed("I could not read the list on this page, so nothing was asked."), []];
      if (kind === "list" && !res.website_save_list && String(state.list.text || "").trim() !== user.trim()) {
        return [null, [ScriptedModel.call("website_save_list", { text: user })]];
      }
      if (res.website_save_list) {
        const saved = ScriptedModel.firstJson(last("website_save_list")) || {};
        // The page kept its list: the message was not one it could read as a shopping list.
        if (saved.ok === false) return [signed(`${saved.reason || "The page could not read that as a shopping list."} To ask the shops about the list on the page, type "get quotes for my list".`), []];
        state.requests = saved.requests;
      }
      const requests = Array.isArray(state.requests) ? state.requests : [];
      const byTool = {};
      for (const request of requests) byTool[String(request.tool).replace(/\/+$/, "").split("/").pop()] = request;
      const wanted = shops.filter((tool) => byTool[tool]);
      if (!wanted.length) {
        return [signed("No shop here sells anything on your list yet. Add items or fix the lines the page could not read."), []];
      }
      if (!wanted.some((tool) => res[tool])) {
        return [null, wanted.map((tool, index) => ScriptedModel.call(tool, { request: byTool[tool].request }, index))];
      }
      if (!res.website_record_quote) {
        const calls = [];
        wanted.forEach((tool, index) => {
          const quote = ScriptedModel.quoteLine((res[tool] || []).join(" "));
          if (!quote) return;
          quote.shop = byTool[tool].shop;
          calls.push(ScriptedModel.call("website_record_quote", quote, index));
        });
        if (calls.length) return [null, calls];
        return [signed("No shop answered, so there is nothing to split yet."), []];
      }
      const recs = res.website_record_quote.map((text) => ScriptedModel.firstJson(text));
      const good = recs.filter((rec) => rec && rec.ok && rec.recorded);
      let board = null;
      for (const rec of recs) if (rec && rec.ok && rec.board) board = rec.board;
      if (!board) {
        // Quotes that were recorded but could not be re-checked are never used, so there may be no basket to show.
        const unchecked = good.filter((rec) => rec.verification && rec.verification.note).map((rec) => rec.verification.note);
        if (unchecked.length) {
          return [signed(`There is no basket yet: the shops' prices could not be re-checked, so none of them is used. ${unchecked.join(" ")} Ask again to retry.`), []];
        }
        return [signed(`The quotes could not be recorded: ${recs.map((rec) => String(rec && rec.reason ? rec.reason : "no reason given")).join("; ")}`), []];
      }
      const substitutions = board.winner.substitutions || [];
      const needsHelper = substitutions.length > 0 || (board.uncovered || []).length > 0
        || good.some((rec) => (rec.recorded.unavailable || []).length > 0);
      if (needsHelper && tools.includes("substitution_helper") && !res.substitution_helper) {
        const request = `Items: ${(state.list.items || []).map((item) => item.name).join(", ")}. Substitutions: ${(substitutions.length ? substitutions : ["none"]).join("; ")}. `
          + good.map((rec) => `${rec.recorded.shopName}: ${(rec.recorded.unavailable || []).join("; ") || "nothing missing"}.`).join(" ");
        return [null, [ScriptedModel.call("substitution_helper", { request: request.slice(0, 1500) })]];
      }
      const lines = [board.notDelivered
        ? `**Prices only: ${board.winner.total} from ${board.winner.shops} shop(s).** ${board.notDelivered}`
        : `**Best split: ${board.winner.total} from ${board.winner.shops} shop(s).** ${board.why}`];
      for (const basket of board.winner.baskets || []) {
        // Every part of the total is named, so the line adds up: items, delivery, packing, and any top-up to the shop's minimum.
        const extras = `${basket.packing ? `; packing ${basket.packing}` : ""}${basket.topUp ? `; still to add at the shop ${basket.topUp} to reach its minimum order` : ""}`;
        lines.push(`- ${basket.shop}: ${basket.items.join(", ")}; delivery ${basket.delivery}${extras}; slot ${basket.slot}; total ${basket.total}. Order: ${basket.cartLink}`);
      }
      lines.push(`Fees you avoided: ${board.feesAvoided}.`);
      for (const gone of board.withoutShops || []) {
        const left = gone.leftOut && gone.leftOut.length ? ` Left out: ${gone.leftOut.join(", ").toLowerCase()}.` : "";
        lines.push(`${gone.shop}: ${gone.reason}, so this basket is built without it.${left}`);
      }
      if (board.singleShop) {
        lines.push(`One shop only: ${board.singleShop.shopName} ${board.singleShop.total} for ${board.singleShop.covers} items.`);
      }
      for (const rec of good) {
        if (rec.verification) lines.push(`- ${rec.recorded.shopName}: ${rec.verification.note}`);
      }
      const notes = (res.substitution_helper || []).map((text) => {
        const data = ScriptedModel.firstJson(text);
        return data && typeof data === "object" && !Array.isArray(data) ? String("text" in data ? data.text : text) : text;
      }).join(" ").slice(0, 300);
      if (notes) lines.push(`Substitutions: ${notes}`);
      return [signed(lines.join("\n")), []];
    }

    /**
     * The substitution helper's note. It restates what the shops reported, word for word, and adds
     * nothing of its own.
     *
     * :param user: The basket agent's request: "Items: a, b. Substitutions: x. Shop: what is missing. ..."
     * :return: [text, calls].
     */
    static helper(user) {
      const parts = String(user).replace(/^Items:[^.]*\.\s*/, "").split(/\.(?:\s+|$)/).map((part) => part.trim()).filter(Boolean);
      const swaps = parts.filter((part) => part.startsWith("Substitutions:") && part !== "Substitutions: none")
        .map((part) => `In this basket: ${part.slice("Substitutions:".length).trim()}.`);
      const gaps = parts.filter((part) => !part.startsWith("Substitutions:") && !part.endsWith(": nothing missing")).map((part) => `${part}.`);
      const note = [...gaps, ...swaps].join(" ");
      return [note || "Nothing is missing and nothing was swapped.", []];
    }

    /**
     * A shop assistant's next step: call the shop's own price tool, then report its answer.
     *
     * :param user: The request CornerNet sent: "Quote: item 1kg, item x6. Now Sat 14:00. Deliver to 560 by 19:00?"
     * :param after: The messages after it.
     * :return: [text, calls].
     */
    static shop(user, after) {
      const res = ScriptedModel.toolResults(after);
      if (!res.website_quote_items) {
        const items = [];
        let body = user.includes("Quote:") ? user.slice(user.indexOf("Quote:") + "Quote:".length) : user;
        // The list ends at the first full stop that ends a sentence ("0.5kg" has none).
        body = body.split(/\.(?:\s|$)/)[0];
        for (const part of body.split(",")) {
          const match = /^\s*([a-z-]+)\s+(?:x(\d+)|(\d+(?:\.\d+)?)(kg|g|L|ml))/.exec(part);
          if (!match) continue;
          if (match[2]) items.push({ item: match[1], qty: Number(match[2]), unit: "piece" });
          else items.push({ item: match[1], qty: Number(match[3]), unit: match[4].toLowerCase() });
        }
        const args = { items };
        const pin = /Deliver to (\d{3,6})/.exec(user);
        if (pin) args.pin = pin[1];
        const by = /by (\d\d:\d\d)/.exec(user);
        if (by) args.needBy = by[1];
        const now = /Now ([A-Z][a-z]{2} \d\d:\d\d)/.exec(user);
        if (now) args.now = now[1];
        return [null, [ScriptedModel.call("website_quote_items", args)]];
      }
      const answer = ScriptedModel.firstJson(res.website_quote_items[res.website_quote_items.length - 1]);
      if (!answer || !answer.ok) return [`I could not quote that: ${answer && answer.reason ? answer.reason : "the price tool gave no answer"}`, []];
      const summary = (answer.lines || []).map((line) => `${line.name} ${line.lineTotal}`).join(", ") || "nothing in stock";
      const out = (answer.unavailable || []).map((entry) => entry.note).join("; ");
      return [`${answer.shop}: ${summary}. ${out} Delivery ${answer.deliveryFee}, total ${answer.total}. QUOTE ${JSON.stringify(answer.quote)}`, []];
    }

    /**
     * Answer one chat request.
     *
     * :param body: The request, in the OpenAI chat format.
     * :return: {role, text, calls}: which role answered, and its answer or tool calls.
     */
    static answer(body) {
      const tools = ((body && body.tools) || []).map((tool) => tool && tool.function && tool.function.name).filter(Boolean);
      let role = "other";
      try {
        const [user, after] = ScriptedModel.turn(body && body.messages);
        if (tools.includes("website_quote_items")) role = "shop";
        else if (tools.includes("website_get_basket_state") && ScriptedModel.shopTools(tools).length) role = "basket";
        else if (/^Items:/.test(user)) role = "helper";
        let text = ScriptedModel.ONLY;
        let calls = [];
        if (role === "shop") [text, calls] = ScriptedModel.shop(user, after);
        if (role === "basket") [text, calls] = ScriptedModel.basket(user, after, tools);
        if (role === "helper") [text, calls] = ScriptedModel.helper(user);
        return { role, text, calls };
      } catch (error) {
        // Say so in the chat; never leave the visitor waiting.
        return { role, text: `The scripted test model could not follow that step (${error && error.message ? error.message : error}). Nothing was made up; ask again, or add your AI key in AI model settings.`, calls: [] };
      }
    }

    /**
     * Answer one HTTP request to the scripted model's address.
     *
     * :param method: The request's method.
     * :param pathname: The request's path.
     * :param bodyText: The request's body as text.
     * :return: {status, headers, body}, or null when the address is not the scripted model's.
     */
    static handle(method, pathname, bodyText) {
      if (!ScriptedModel.owns(pathname)) return null;
      const rest = String(pathname).slice(ScriptedModel.BASE.length).replace(/\/+$/, "");
      const json = (status, data) => ({ status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, body: JSON.stringify(data) });
      const plain = (status, text) => ({ status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }, body: text });
      const verb = String(method || "GET").toUpperCase();
      if (verb === "OPTIONS") return { status: 204, headers: { Allow: "GET, POST, OPTIONS" }, body: null };
      if (rest === "" && verb === "GET") {
        return json(200, {
          name: "CornerNet scripted test model",
          what: "A script, not an AI. It stands in for an AI model when a visitor has no key, and can only work through a shopping list or pass on CornerNet's published answers. It runs inside the visitor's browser; this address reaches no server.",
          source: "/scripted-model.js",
          chat: `${ScriptedModel.BASE}/chat/completions`,
        });
      }
      if (rest === "/models" && verb === "GET") {
        return json(200, { object: "list", data: [{ id: ScriptedModel.MODEL, object: "model", owned_by: "cornernet" }] });
      }
      if (rest !== "/chat/completions") return json(404, { error: { message: `The scripted test model has nothing at ${pathname}.` } });
      if (verb !== "POST") return plain(405, "The scripted test model takes chat requests by POST.");
      let body = null;
      try {
        body = JSON.parse(bodyText);
      } catch {
        return plain(400, "The scripted test model could not read that request: it is not JSON.");
      }
      const { text, calls } = ScriptedModel.answer(body);
      const finish = calls.length ? "tool_calls" : "stop";
      if (body && body.stream === false) {
        const message = { role: "assistant", content: text || null };
        if (calls.length) message.tool_calls = calls;
        return json(200, { object: "chat.completion", model: ScriptedModel.MODEL, choices: [{ index: 0, message, finish_reason: finish }] });
      }
      const delta = { role: "assistant" };
      if (text) delta.content = text;
      if (calls.length) delta.tool_calls = calls.map((toolCall, index) => ({ ...toolCall, index }));
      const chunk = { object: "chat.completion.chunk", model: ScriptedModel.MODEL, choices: [{ index: 0, delta, finish_reason: finish }] };
      return { status: 200, headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store" }, body: `data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n` };
    }
  }

  root.CornerNetScriptedModel = ScriptedModel;
})(typeof self !== "undefined" ? self : globalThis);
