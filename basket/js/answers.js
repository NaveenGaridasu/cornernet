// Finds CornerNet's published answer to a question about CornerNet. Plain word matching on one fixed set of
// answers (questions-data.js, built from questions.json): no AI, no network, and nothing about the visitor is
// read. The page's assistant, any other site's agent (bridge/bridge-actions.js) and the tests use this same code.
import { QUESTIONS } from "./questions-data.js";

const SITE = new URL("../", import.meta.url);

// Words that say nothing about which question is meant. "Quotes", "cheapest" and "today" are here because they
// belong to the visitor's own shopping: a message about them alone must never be answered from this file.
const PLAIN = new Set(("a an the is are am was were be been being do does did done can could will would shall should may might must "
  + "i me my mine you your yours we us our ours it its this that these those they them their there here he she his her "
  + "what who whom which when where why how whats whos hows and or but if then than so as at by for from in into of on off to up with without about over "
  + "have has had having get gets got give gives tell please just really actually exactly any some all each every much many more most very too also "
  + "not no yes ok okay hi hello hey thanks thank cornernet site website page thing things one like want know say says said "
  + "quote quotes cheapest best today now compare find split go going make makes made let use using used").split(" "));

export class Answers {
  /** How much of a question's meaning must be found in an answer's words before it counts as the answer. */
  static COVER = 0.5;
  static LEAST = 3;

  /** A question's telling words, in a plain form: "prices" and "price" are the same word. */
  static words(text) {
    const all = String(text).toLowerCase().normalize("NFKC").replace(/['’]s\b/g, "").replace(/['’]/g, "").split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
    return [...new Set(all.filter((word) => !PLAIN.has(word)).map(Answers.plain))];
  }

  static plain(word) {
    if (word.length > 5 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
    if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3).replace(/e$/, "");
    if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2);
    if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1).replace(/e$/, "");
    return word.length > 3 ? word.replace(/e$/, "") : word;
  }

  /** Each question's words with a weight: its own words and keywords count in full, the answer's words a little. */
  static index() {
    if (Answers.built) return Answers.built;
    const rows = QUESTIONS.map((entry) => {
      const terms = new Map();
      for (const word of Answers.words(entry.a)) terms.set(word, 0.35);
      for (const word of Answers.words(`${entry.q} ${entry.keywords.join(" ")}`)) terms.set(word, 1);
      return { entry, terms, phrases: entry.keywords.filter((phrase) => phrase.includes(" ")) };
    });
    const count = new Map();
    for (const { terms } of rows) for (const [word, weight] of terms) if (weight === 1) count.set(word, (count.get(word) || 0) + 1);
    // A word many questions share ("shop") tells them apart less than a rare one ("ONDC"). A word none has is the
    // rarest of all: it counts against every answer, so a question about something else finds none.
    const worth = (word) => Math.log((QUESTIONS.length + 1) / ((count.get(word) || 0) + 0.5));
    return (Answers.built = { rows, worth });
  }

  /** Every question that shares a telling word with `text`, best first: {entry, score, cover}. */
  static rank(text) {
    const { rows, worth } = Answers.index();
    const asked = Answers.words(text);
    const spoken = ` ${String(text).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim()} `;
    const all = asked.reduce((sum, word) => sum + worth(word), 0);
    return rows.map(({ entry, terms, phrases }) => {
      const found = asked.reduce((sum, word) => sum + worth(word) * (terms.get(word) || 0), 0);
      const phrase = phrases.some((words) => spoken.includes(` ${words} `));
      return { entry, score: found + (phrase ? 3 : 0), cover: phrase ? 1 : all ? found / all : 0 };
    }).filter((row) => row.score > 0).sort((a, b) => b.score - a.score);
  }

  /** The question `text` asks, or null when none is close enough. An id ("shop-lies") or the exact words always match. */
  static find(text) {
    const same = (value) => String(value).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
    const asked = same(text);
    const exact = QUESTIONS.find((entry) => same(entry.id) === asked || same(entry.q) === asked);
    if (exact) return exact;
    const [top] = Answers.rank(text);
    return top && top.score >= Answers.LEAST && top.cover >= Answers.COVER ? top.entry : null;
  }

  /**
   * The answer_question read: public words only, the same for everyone.
   *
   * :param args: {question}.
   * :return: {ok, answered: true, id, question, answer, status, proof: {label, url}, page} or
   *   {ok, answered: false, reason, page, examples}.
   */
  static answer({ question }) {
    const entry = Answers.find(question);
    const page = new URL("questions/", SITE).href;
    if (!entry) {
      return { ok: true, answered: false, reason: "CornerNet has no published answer to that question.", page, examples: QUESTIONS.filter((row) => row.hard).map((row) => row.q) };
    }
    return {
      ok: true, answered: true, id: entry.id, question: entry.q, answer: entry.a, status: entry.status,
      proof: { label: entry.proof.label, url: new URL(entry.proof.href, SITE).href }, page: `${page}#${entry.id}`,
    };
  }

  /** The read as both the page and the bridge register it. */
  static action() {
    return {
      name: "answer_question",
      description: "Answer a question about CornerNet itself: what it is, what a shop sees, privacy, how prices are checked, what is real, what does not work yet, how a shop joins, how the totals are worked out. Returns CornerNet's published answer with a proof link, or answered false when it has none. Reads public words only: it contacts no shop and reads nothing about the visitor. Not for prices or items on a list.",
      effect: "read",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["question"],
        properties: { question: { type: "string", minLength: 1, maxLength: 300, description: "The question in plain English, or a question's id such as \"shop-sees\"." } },
      },
      execute: (args) => Answers.answer(args),
    };
  }
}
