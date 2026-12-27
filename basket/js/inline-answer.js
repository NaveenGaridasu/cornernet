// The small answers beside a feature ("Why only this?"), for the parts of the page a script draws. The words come
// from questions.json through inline-data.js. Each is a plain fold-out, closed until asked for.
import { INLINE } from "./inline-data.js";

const opened = new Set();

/**
 * :param id: The answer's id in questions.json "inline".
 * :param values: Words for the {places} in its text.
 * :param key: Names this one fold-out, so it is still open after the page redraws the part it sits in.
 * :param body: Nodes to show under the text, such as the steps of a sum.
 * :return: The fold-out.
 */
export function inlineAnswer(id, { values = {}, key = id, body = [] } = {}) {
  const entry = INLINE[id];
  const fold = document.createElement("details");
  fold.className = "why";
  fold.open = opened.has(key);
  fold.addEventListener("toggle", () => (fold.open ? opened.add(key) : opened.delete(key)));
  const label = document.createElement("summary");
  label.textContent = entry.label;
  const text = document.createElement("p");
  text.append(`${entry.text.replace(/\{(\w+)\}/g, (_, name) => values[name])} `);
  const more = document.createElement("a");
  more.href = `questions/#${entry.question}`;
  more.textContent = "Full answer";
  text.append(more);
  fold.append(label, text, ...body);
  return fold;
}
