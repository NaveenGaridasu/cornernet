// Mounts the assistant inside the existing page. Load it with:
//   <script type="module" src="site.js"></script>
// The page needs the mount markup from assistant-section.html.
// CornerNet has no irreversible actions of its own: ordering happens on a shop's site,
// so DIALOGS is empty. The page gets the runtime's action registry, so it can re-check
// quotes with the shops' shared reads after the visitor allowed them.
import { BasketPage } from "./js/basket-page.js";
import { BasketRules } from "./js/basket-rules.js";
import { QuoteVerifier } from "./js/quote-verifier.js";
import { PARTNERS } from "./js/partners.js";
import { openSheet, closeSheet, sendSeal } from "./js/consent-sheet.js";
import { inlineAnswer } from "./js/inline-answer.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * It points the runtime at this folder, so the manifest, network and actions load from
 * the same place as the page. Before each irreversible action, it shows its own
 * confirmation dialog, written for the visitor.
 */
export class AssistantMount {
  /**
   * The first chat message once the visitor has a key: what the assistant can do here.
   */
  static GREETING = "Hi! Paste your shopping list (for example \"2kg onion, 1L milk, toor dal 1kg, 6 eggs, bread\"), your PIN area and when you need it. I'll ask each shop that sells something on it, with your OK, and the page works out the cheapest split.";

  /**
   * The first chat message when no key is connected and the scripted test model answers
   * (scripted-model.js). It must say plainly that no AI is answering.
   */
  static SCRIPTED_GREETING = "Hi! No AI key is connected, so CornerNet's scripted test model is answering: a script, not an AI. It can do two things: work through a shopping list, and answer questions about CornerNet. Press \"Try the example list\" or paste your own list, then type \"get quotes for my list\". It asks each shop with your OK, and the page works out the cheapest split. Or ask a question, such as \"What does each shop see about me?\" To use a real AI model, add your key in AI model settings below.";

  /** What the "Ask the shops" button under the list sends: the same words a visitor can type. */
  static ASK = "get quotes for my list";

  /** The status line while the scripted test model answers. */
  static SCRIPTED_STATUS = "Running on the scripted test model: no AI, no key.";

  /**
   * The confirmation dialog's words for each irreversible action. Name each button after
   * what it does, so that "Cancel" never has two meanings. With no irreversible action,
   * leave this empty.
   */
  static DIALOGS = {};

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    try {
      return await AssistantMount.boot();
    } finally {
      AssistantMount.holdChat(false);
    }
  }

  /** Switch the chat's box and Send button off while the assistant starts, and on again after. */
  static holdChat(on) {
    for (const id of ["#ns-input", "#ns-send"]) {
      const control = document.querySelector(id);
      if (!control) continue;
      if (on) { control.disabled = true; control.dataset.starting = "true"; }
      else if (control.dataset.starting) { control.disabled = false; delete control.dataset.starting; }
    }
  }

  static async boot() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Load the runtime here, so a missing or broken runtime is reported too.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      // A message sent in the first moments would reach a model that is not there yet.
      AssistantMount.holdChat(true);
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      BasketPage.page.verifier = new QuoteVerifier(booted.engine.actions);
      AssistantMount.watchTurns();
      AssistantMount.flowButtons();
      AssistantMount.replays(booted);
      AssistantMount.reachable();
      // Without a key the chat cannot answer yet. This is the same test as the
      // runtime's "API key required" badge in runtime/ui.js.
      const needsKey = !booted.engine.mockLLM && !booted.engine.publisherFundedLLM
        && (!booted.engine.byokKey || booted.engine.byokKey === "demo");
      // No key, and the manifest names the scripted test model as the default: start it, and say so.
      if (booted.engine.mockLLM && await AssistantMount.scripted(siteBase, booted.engine)) {
        status.textContent = AssistantMount.SCRIPTED_STATUS;
        AssistantMount.greet(AssistantMount.SCRIPTED_GREETING);
        return booted.engine;
      }
      status.textContent = needsKey || booted.engine.mockLLM
        ? "Assistant needs your AI provider key. Add it in AI model settings below."
        : "Assistant connected to this page.";
      if (!needsKey && !booted.engine.mockLLM) {
        AssistantMount.greet();
      }
      return booted.engine;
    } catch (error) {
      // The page must keep working without the assistant.
      status.textContent = "The assistant could not load. You can still use the page directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Start the scripted test model for a visitor with no key, and label the page: the Best basket,
   * the data receipt and the privacy panel each say that a script, not an AI, ran this.
   *
   * :param siteBase: The folder this site is served from.
   * :param engine: The runtime engine, for the address its model calls go to.
   * :return: True when the scripted model's address answers in this browser.
   */
  static async scripted(siteBase, engine) {
    try {
      const { ScriptedModelClient } = await import("./js/scripted-model-client.js");
      const how = await ScriptedModelClient.ready(siteBase, engine.top?.llm?.baseUrl);
      document.documentElement.dataset.model = "scripted";
      document.documentElement.dataset.modelAnswers = how;
      BasketPage.page.setScriptedModel(true);
      return true;
    } catch (error) {
      console.error("The scripted test model did not start", error);
      return false;
    }
  }

  /**
   * The recorded-run player, and for the developer the recorder (address ends in ?record=1).
   * Both are optional: the page works the same if either fails to load.
   */
  static async replays(booted) {
    try {
      if (new URLSearchParams(location.search).get("record") === "1") {
        const { RunRecorder } = await import("./js/run-recorder.js");
        RunRecorder.start(booted.engine, booted.trace, BasketPage.page);
      }
      const { RunReplay } = await import("./js/run-replay.js");
      await RunReplay.mount({ engine: booted.engine, trace: booted.trace, defaultConsent: AssistantMount.defaultConsent });
    } catch (error) {
      console.warn("Replay tools did not load", error);
    }
  }

  /**
   * Tell the page when the assistant's turn ends, so a shop that never answered stops
   * showing "Asking…". The runtime marks a running turn with the class "busy" on its
   * status line. The class can blink off between steps, so wait a moment before deciding.
   */
  static watchTurns() {
    const status = document.querySelector("#agent-app #ns-status");
    if (!status) return;
    let wasBusy = status.classList.contains("busy");
    let timer = 0;
    new MutationObserver(() => {
      const busy = status.classList.contains("busy");
      clearTimeout(timer);
      if (wasBusy && !busy) {
        timer = setTimeout(() => { if (!status.classList.contains("busy")) BasketPage.page.turnEnded(); }, 2500);
      }
      wasBusy = busy;
    }).observe(status, { attributes: true, attributeFilter: ["class"] });
  }

  /**
   * The runtime's message area scrolls but takes no keyboard focus, so someone without a mouse or touch could not
   * read back up a long answer (axe: scrollable-region-focusable, on phones). Give it a tab stop and the section's
   * own heading as its name. No live region is added: the status line and the cards already speak for themselves.
   */
  static reachable() {
    const messages = document.querySelector("#ns-msgs");
    if (!messages) return;
    messages.setAttribute("tabindex", "0");
    // A log: each new reply is announced, politely, without moving the reader.
    messages.setAttribute("role", "log");
    messages.setAttribute("aria-live", "polite");
    messages.setAttribute("aria-relevant", "additions");
    messages.setAttribute("aria-label", "Conversation");
  }

  /**
   * The two buttons that carry a visitor through the flow without hunting for the chat:
   * "Ask the shops" under the list, and "See your Best basket" once the answer is in.
   */
  static flowButtons() {
    document.querySelector("#list-ask")?.addEventListener("click", AssistantMount.askShops);
    const bar = document.querySelector("#agent-app .ns-inputbar");
    if (!bar) return;
    new MutationObserver(() => { if (bar.dataset.turnActive === "false") AssistantMount.offerBoard(); }).observe(bar, { attributes: true, attributeFilter: ["data-turn-active"] });
  }

  /** Send the page's own request for quotes, as if typed, and take the visitor to the approval card. */
  static askShops() {
    const note = document.querySelector("#list-ask-note");
    const say = (text) => { if (note) { note.textContent = text; note.hidden = !text; } };
    const input = document.querySelector("#ns-input");
    const send = document.querySelector("#ns-send");
    if (!BasketPage.page.getState().list.items.length) {
      say("Add your list first, or press \"Try the example list\".");
      document.querySelector("#list-text")?.focus();
      return;
    }
    if (!input || !send || input.disabled || send.disabled) {
      say("The assistant is still starting. Try again in a moment.");
      return;
    }
    say("");
    // The approval card appears in the chat: go there, and keep the keyboard there too.
    document.querySelector("#agent-app")?.scrollIntoView({ block: "center" });
    input.focus({ preventScroll: true });
    // A run is already on: its card is waiting in the chat, and nothing is sent twice.
    if (document.querySelector("#agent-app .ns-inputbar")?.dataset.turnActive === "true") return;
    input.value = AssistantMount.ASK;
    // The page has just moved under the pointer: a double-click on this button must not answer the first card.
    AssistantMount.settle();
    send.click();
  }

  /** The page version the "See your Best basket" button was last offered for. */
  static offeredVersion = -1;

  /** The answer is in and there is a basket: one button in the chat goes to it. */
  static offerBoard() {
    const msgs = document.querySelector("#ns-msgs");
    const board = document.querySelector("#board");
    const winner = document.querySelector("#board-winner");
    if (!msgs || !board || !winner || winner.hidden) return;
    // Offered once for each new basket, not again after every later question.
    if (AssistantMount.offeredVersion === BasketPage.page.version && msgs.querySelector(".ns-see-board")) return;
    AssistantMount.offeredVersion = BasketPage.page.version;
    msgs.querySelector(".ns-see-board")?.remove();
    // A control of the page, not something the assistant said, so it does not carry the chat's message class.
    const note = document.createElement("div");
    note.className = "ns-see-board";
    const go = document.createElement("button");
    go.type = "button";
    go.className = "btn btn-primary";
    go.textContent = "See your Best basket";
    go.addEventListener("click", () => {
      board.scrollIntoView({ block: "start" });
      const heading = board.querySelector("h2");
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    });
    note.append(go);
    msgs.append(note);
    msgs.scrollTop = msgs.scrollHeight;
    // A visitor still at the chat sees the button without scrolling; one who has moved on is left alone.
    const box = msgs.getBoundingClientRect();
    if (box.bottom > 0 && box.top < innerHeight) go.scrollIntoView({ block: "nearest" });
  }

  /**
   * Replace the runtime's general first chat message with GREETING. "New chat" keeps the
   * first message, so the greeting stays for the whole visit.
   */
  static greet(text = AssistantMount.GREETING) {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = text;
    }
  }

  /**
   * Ask the visitor to confirm actions before they run. One of this page's actions listed
   * in DIALOGS gets this page's dialog. Anything else, such as a partner site's action,
   * gets the runtime's own dialog.
   *
   * :param items: The actions waiting for confirmation, each with action, origin, effect
   *   and arguments.
   * :return: True when the visitor confirms.
   * :raises Error: The site's reason, when its own check refuses the action, or when a
   *   chat form bundles one of this page's DIALOGS actions with other actions.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    // This page's dialog shows one action with its details and runs the site's own check.
    // A chat form that bundles such an action with others would skip both, so nothing
    // runs.
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    // A partner's action can have the same name as one of this page's. It gets the
    // runtime's dialog, which names the partner's origin, and this page's check never runs.
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        // A dialog would offer a button that cannot work. The runtime runs nothing
        // and gives the agent this reason as an "Error from tool" message.
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Ask the visitor, with the runtime's consent card, whether to contact a partner site.
   * Focus the card while it waits, then put focus back in the chat.
   *
   * :param info: What the card shows, such as the partner's label and host and the request.
   * :return: The card's answer, unchanged: "allow", "always" or "decline". The runtime
   *   allows the call when this returns nothing.
   */
  static async consent(info) {
    // The page decides what a shop may be sent, not the model. A request that says more
    // than the one this page prepared for that shop is stopped here: no card, no contact.
    const stopped = AssistantMount.requestProblem(info);
    if (stopped) {
      BasketPage.page.logContact({ shop: info.peerLabel, host: info.peerOrigin, what: `request stopped by this page: ${stopped}`, request: String(info.requestText || "").slice(0, 300), decision: "stopped" });
      AssistantMount.sayStopped(info.peerLabel, stopped);
      return "decline";
    }
    // defaultConsent() adds the card at once. The card has no role, and the stylesheet
    // hides the status line while it waits, so name the card and focus its title.
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const card = [...document.querySelectorAll("#ns-msgs .ns-consent")].pop();
    if (card) {
      AssistantMount.oneAnswerPerCard(card);
      // Under the two buttons, closed until asked for. It goes when the card is answered.
      card.append(inlineAnswer("say-no", { key: `say-no-${Date.now()}` }));
      openSheet(card);
    }
    const given = await answer;
    // As in the runtime, only a plain yes is a yes: any other answer sends nothing.
    const decision = given === "allow" || given === "always" ? "allow" : "decline";
    card?.querySelector(".why")?.remove();
    AssistantMount.settle();
    closeSheet();
    // The data receipt records every shop contact and the visitor's answer.
    BasketPage.page.logContact({ shop: info.peerLabel, host: info.peerOrigin, what: "asked its assistant", request: info.requestText, decision: decision === "decline" ? "declined" : "allowed" });
    if (decision !== "decline") sendSeal(card, [...document.querySelectorAll("#receipt-list .seal")].pop(), card?.dataset.shopId ? `var(--shop-${card.dataset.shopId})` : "");
    // Answering the card removes its buttons, so focus may fall to the page body.
    AssistantMount.keepFocusInChat();
    // Every request to a shop gets its own card and its own receipt line, so an "always"
    // answer is never handed to the runtime, which would stop asking for that shop.
    return decision;
  }

  /** A second click this soon after an answer belongs to the card before, not to this one. */
  static DOUBLE_CLICK_MS = 600;

  /** How much of DOUBLE_CLICK_MS is still to run, and the buttons waiting for it. */
  static settleLeft = 0;
  static settleTimer = null;
  static heldButtons = [];

  /**
   * Start the wait again: called on every answer. Only time the page was awake for counts, at most
   * 100 ms a tick. When a busy phone stalls the page, clicks made in the stall are handled late, and
   * a plain timer would already have switched the next card's buttons on for them.
   */
  static settle() {
    AssistantMount.settleLeft = AssistantMount.DOUBLE_CLICK_MS;
    if (AssistantMount.settleTimer) return;
    let last = performance.now();
    AssistantMount.settleTimer = setInterval(() => {
      const now = performance.now();
      AssistantMount.settleLeft -= Math.min(now - last, 100);
      last = now;
      if (AssistantMount.settleLeft > 0) return;
      clearInterval(AssistantMount.settleTimer);
      AssistantMount.settleTimer = null;
      for (const button of AssistantMount.heldButtons.splice(0)) button.disabled = false;
    }, 50);
  }

  /**
   * Why a request to a partner must not go out, or null when it may be shown on a card.
   *
   * :param info: The runtime's consent details: peerOrigin (a host) and requestText.
   */
  static requestProblem(info) {
    const shop = PARTNERS.find((candidate) => new URL(candidate.origin).host === info.peerOrigin);
    if (!shop) return "this page does not ask that site";
    const mine = BasketPage.page.getState().requests.find((entry) => entry.shop === shop.id);
    const check = BasketRules.sameRequest(mine ? mine.request : null, info.requestText);
    return check.ok ? null : check.reason;
  }

  /** Tell the visitor, in the chat, that a request was stopped and why. */
  static sayStopped(label, reason) {
    const msgs = document.querySelector("#ns-msgs");
    if (!msgs) return;
    const note = document.createElement("div");
    note.className = "ns-msg bot ns-stopped";
    note.setAttribute("role", "status");
    note.textContent = `CornerNet stopped a request to ${label}: ${reason}. Nothing was sent. Ask again to retry.`;
    msgs.append(note);
    msgs.scrollTop = msgs.scrollHeight;
  }

  /**
   * One card, one deliberate answer. The runtime's card offers "Always allow"; here every
   * request shows its own card, so that button is taken away. A card that appears within
   * DOUBLE_CLICK_MS of the answer to the card before keeps its buttons switched off until
   * that time has passed: the second click of a double-click on the card before lands on
   * a button that does nothing, so a shop is never allowed by a click meant for another.
   */
  static oneAnswerPerCard(card) {
    card.querySelector('button[data-d="always"]')?.remove();
    card.addEventListener("click", AssistantMount.dropStrayClick, true);
    if (AssistantMount.settleLeft <= 0) return;
    for (const button of card.querySelectorAll("button[data-d]")) {
      button.disabled = true;
      AssistantMount.heldButtons.push(button);
    }
  }

  /** The second click of a double-click never answers a card, whichever card it lands on. */
  static dropStrayClick(event) {
    if (event.detail > 1 && event.target.closest?.("button[data-d]")) {
      event.stopPropagation();
      event.preventDefault();
    }
  }

  /**
   * Name the newest consent card after its title, for screen readers. Move focus to that
   * title when focus is in the chat or on the page body, not from the page's own form.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent.replace(/^\W+/u, ""));
    // What will be sent is read out with the question, before the buttons.
    const request = card.querySelector(".ns-consent-req");
    if (request) {
      request.id = request.id || `consent-request-${cards.length}`;
      card.setAttribute("aria-describedby", request.id);
    }
    // The sheet wears the shop's colour and initial in place of the runtime's link emoji.
    const shop = PARTNERS.find((candidate) => candidate.name === title.querySelector("b")?.textContent);
    if (shop && !card.dataset.shopId) {
      card.dataset.shopId = shop.id;
      const lead = title.firstChild;
      if (lead && lead.nodeType === 3) lead.textContent = lead.textContent.replace(/^\W+/u, "");
      const mark = document.createElement("span");
      mark.className = `av av-${shop.id}`;
      mark.setAttribute("aria-hidden", "true");
      mark.textContent = shop.short.slice(0, 1).toUpperCase();
      title.prepend(mark);
    }
    // A visitor typing in the page's own form keeps focus, and their keystrokes.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    // tabIndex -1 lets the title take focus. Enter cannot activate a title, so a stray
    // Enter answers nothing.
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Work out what the dialog says for one action: its words from DIALOGS, the readable
   * details and the exact call. This is plain data, so tests can check it.
   *
   * :param item: An action waiting for confirmation, with action, origin, effect and
   *   arguments.
   * :return: The title, sentence, button labels, details, exact call text and the
   *   site's refusal, if any.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      // The dialog then opens the exact call, and the visitor decides.
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Give the readable details of one irreversible action, such as items, total, name,
   * email and what undoing it would cost, from the page's own read-only operations, so
   * no rule is copied here. When the operation's own check refuses the call, return
   * {refusal: reason}, and review() opens no dialog.
   *
   * :param action: The action name.
   * :param args: The action's arguments.
   * :return: Details by label, {refusal: reason}, or {} when the action has none.
   */
  static reviewDetails(action, args) {
    return {};
  }

  /**
   * Open the confirmation dialog: a question, a plain sentence, the readable details,
   * the exact call under "Technical details", and two buttons.
   *
   * :param content: What the dialog says, from dialogContent().
   * :param resolve: Receives true when the visitor confirms, and false otherwise.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    // Start on the heading, which Enter cannot activate, so a stray Enter confirms nothing.
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      // Without readable details, open the exact call, so the visitor still sees it.
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    // Escape also closes the dialog, without "confirm".
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Remove the closed dialog and report the visitor's choice.
   *
   * :param dialog: The dialog that just closed.
   * :param resolve: Receives true when the visitor pressed the confirm button.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Put focus back in the chat input when a dialog or the consent card left it on the
   * page body. A chat form disables its controls when it is sent, so focus can fall to
   * the body, and the next Tab would start at the top of the page.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  await AssistantMount.start();
}
