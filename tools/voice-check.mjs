#!/usr/bin/env node
// Checks the "Speak your list" controls in a real browser, with a stand-in for the browser's
// speech service (headless browsers have none). It proves the page's side: the one-time note,
// the listening state, text into the list, chips with the spoken word, the remembered language,
// errors, the fallback where speech is missing, and that the page itself sends nothing and
// records nothing while listening. It does NOT prove that a real voice is understood: that
// needs a person at a microphone (see PROGRESS.md, "Voice: live tests").
// Usage: node tools/voice-check.mjs [--basket http://[::1]:8084] [--shots <dir>]
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);
const BASKET = arg("--basket", "http://[::1]:8084").replace(/\/$/, "");
const SHOTS = arg("--shots", null);
let failures = 0;
const check = (ok, label, detail = "") => {
  if (!ok) failures += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${label}${!ok && detail ? ` (${detail})` : ""}`);
};
const NOTE = "CornerNet doesn't record or keep your audio. Your browser turns speech into text, and in Chrome that uses Google's speech service. Only the text becomes your list.";

const STAND_IN = () => {
  const log = { made: 0, started: [], recorders: 0, micOpened: 0, tracks: [] };
  window.__speech = log;
  class StandInRecognition {
    constructor() { log.made += 1; log.last = this; }
    start() { log.started.push({ lang: this.lang, continuous: this.continuous, interim: this.interimResults }); setTimeout(() => this.onaudiostart && this.onaudiostart({}), 10); }
    stop() { setTimeout(() => this.onend && this.onend({}), 10); }
    abort() { this.stop(); }
  }
  window.__speak = (text, final) => {
    const result = [{ transcript: text }];
    result.isFinal = final;
    log.last.onresult({ resultIndex: 0, results: [result] });
  };
  window.__speechError = (error) => { log.last.onerror({ error }); log.last.onend({}); };
  if (!window.__noSpeech) {
    window.SpeechRecognition = StandInRecognition;
    window.webkitSpeechRecognition = StandInRecognition;
  } else {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
  }
  if (window.MediaRecorder) {
    const Real = window.MediaRecorder;
    window.MediaRecorder = class extends Real { constructor(...args) { super(...args); log.recorders += 1; } };
  }
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (...args) => {
      log.micOpened += 1;
      const stream = await real(...args);
      log.tracks.push(...stream.getTracks());
      return stream;
    };
  }
};

const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });

async function open(options = {}) {
  const context = await browser.newContext({
    viewport: options.viewport || { width: 1440, height: 900 },
    userAgent: options.userAgent,
    reducedMotion: options.reducedMotion || "no-preference",
    permissions: ["microphone"],
  });
  if (options.noSpeech) await context.addInitScript(() => { window.__noSpeech = true; });
  await context.addInitScript(STAND_IN);
  const page = await context.newPage();
  const errors = [];
  const sent = [];
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("request", (request) => sent.push(request.url()));
  await page.goto(`${BASKET}/`, { waitUntil: "networkidle" });
  await page.locator("#list-text").scrollIntoViewIfNeeded();
  return { context, page, errors, sent };
}
const chips = (page) => page.$$eval("#list-parsed .chip", (nodes) => nodes.map((chip) => ({
  item: chip.dataset.item,
  name: chip.querySelector(".chip-name")?.firstChild?.textContent || "",
  heard: chip.querySelector(".chip-heard")?.textContent || "",
  lang: chip.querySelector(".chip-heard")?.getAttribute("lang") || "",
  qty: chip.querySelector(".chip-qty")?.textContent || "",
})));
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const shot = async (page, name) => {
  if (!SHOTS) return;
  await mkdir(SHOTS, { recursive: true });
  await page.locator("#list-form").screenshot({ path: path.join(SHOTS, name) });
};

// ---------- desktop ----------
{
  console.log("\nDesktop, 1440 px (speech service: stand-in)");
  const { context, page, errors, sent } = await open();
  check(await page.isVisible("#voice-mic") && await page.isHidden("#voice-unsupported"), "the mic button shows, and the 'not in this browser' hint does not");
  check((await page.textContent("#voice-mic-label")) === "Speak your list" && (await page.getAttribute("#voice-mic", "aria-pressed")) === "false", "the button says what it does and is not pressed");
  const langs = await page.$$eval("#voice-lang option", (nodes) => nodes.map((node) => node.value));
  check(JSON.stringify(langs) === JSON.stringify(["en-IN", "te-IN", "hi-IN", "kn-IN"]), "four languages to pick from: English, Telugu, Hindi, Kannada", langs.join(","));

  check(await page.isVisible("#voice-type-row") && (await page.textContent("#voice-type-row")).trim() === "Type instead" && await page.isHidden("#voice-note"), "'Type instead' is offered beside the mic before anything is clicked");
  await page.click("#voice-mic");
  check(await page.isVisible("#voice-note") && (await page.textContent("#voice-note-text")).trim() === NOTE, "the first click shows the note about the browser's speech service, word for word");
  check(await page.evaluate(() => window.__speech.made === 0 && window.__speech.micOpened === 0), "the note comes before the mic: nothing listens and the microphone is not opened until the visitor chooses");
  check(await page.isVisible("#voice-type") && await page.isHidden("#voice-type-row"), "while the note is open it carries 'Type instead' itself, once");
  const looks = await page.$$eval(".voice-choice", (nodes) => nodes.map((node) => {
    const style = getComputedStyle(node);
    const box = node.getBoundingClientRect();
    return [style.backgroundColor, style.color, style.borderTopColor, style.fontWeight, style.fontSize, Math.round(box.width), Math.round(box.height)].join("|");
  }));
  check(looks.length === 2 && looks[0] === looks[1], "'Use voice' and 'Type instead' are the same size and style", looks.join(" vs "));
  await page.click("#voice-type");
  check(await page.isHidden("#voice-note") && await page.evaluate(() => document.activeElement.id === "list-text" && window.__speech.made === 0), "'Type instead' closes the note, puts the cursor in the list box and starts nothing");

  check(await page.isVisible("#voice-type-row"), "and 'Type instead' is back beside the mic");
  await page.click("#voice-mic");
  check(await page.isVisible("#voice-note"), "the note comes back until voice is accepted");
  const before = sent.length;
  await page.click("#voice-ok");
  await page.waitForFunction(() => document.getElementById("voice-wave").dataset.live === "on", null, { timeout: 5000 }).catch(() => {});
  const started = await page.evaluate(() => window.__speech.started[0]);
  check(started && started.lang === "en-IN" && started.interim === true && started.continuous === true, "'Use voice' starts listening in English (India), with words shown as they come", JSON.stringify(started));
  check((await page.getAttribute("#voice-mic", "aria-pressed")) === "true" && (await page.textContent("#voice-mic-label")) === "Stop listening", "the button turns into a clear Stop");
  check(/browser's speech service is turning your voice into text/.test(await page.textContent("#voice-status")), "the status line says who is turning the voice into text");
  check((await page.getAttribute("#voice-wave", "data-live")) === "on", "the level meter is drawing");
  await page.evaluate(() => window.__speak("two kilos of", false));
  check((await page.textContent("#voice-interim")) === "two kilos of" && (await page.inputValue("#list-text")) === "", "words in progress show beside the meter and are not yet in the list");
  await shot(page, "voice-desktop-listening.png");
  await page.evaluate(() => window.__speak("2 kg onion 1 litre milk half kg toor dal", true));
  check((await page.inputValue("#list-text")) === "2 kg onion 1 litre milk half kg toor dal", "the finished phrase goes into the list box as text");
  let got = await chips(page);
  check(JSON.stringify(got.map((chip) => chip.item)) === JSON.stringify(["onion", "milk", "toor-dal"]), "three items appear as chips", JSON.stringify(got));
  check((await page.getAttribute("#voice-heard", "aria-live")) === "polite" && (await page.textContent("#voice-heard")) === "Heard: 2 kg onion 1 litre milk half kg toor dal", "the phrase is read back in a polite live region");
  await page.evaluate(() => window.__speak("6 eggs", true));
  check((await page.inputValue("#list-text")) === "2 kg onion 1 litre milk half kg toor dal, 6 eggs", "a second phrase is added after a comma");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => document.getElementById("voice-mic").getAttribute("aria-pressed") === "false");
  check(true, "Esc stops listening");
  const audio = await page.evaluate(() => ({ recorders: window.__speech.recorders, opened: window.__speech.micOpened, live: window.__speech.tracks.filter((track) => track.readyState === "live").length }));
  check(audio.recorders === 0, "no audio recorder was ever created");
  check(audio.opened === 1 && audio.live === 0, "the meter's microphone is closed when listening stops", JSON.stringify(audio));
  check(sent.length === before, "the page sent no request at all while listening", sent.slice(before).join(", "));
  await page.click("#voice-mic");
  await page.waitForFunction(() => document.getElementById("voice-mic").getAttribute("aria-pressed") === "true");
  check(await page.isVisible("#voice-type-row"), "'Type instead' stays beside the mic while listening");
  await page.click("#voice-type-row");
  await page.waitForFunction(() => document.getElementById("voice-mic").getAttribute("aria-pressed") === "false");
  check(await page.evaluate(() => document.activeElement.id === "list-text"), "pressing it stops listening and puts the cursor in the list box");

  await page.selectOption("#voice-lang", "te-IN");
  await page.click("#voice-mic");
  check(await page.isHidden("#voice-note"), "the note is shown once, not again");
  check((await page.evaluate(() => window.__speech.started.at(-1).lang)) === "te-IN", "listening starts in Telugu after picking it");
  await page.evaluate(() => window.__speak("రెండు కిలోల బంగాళాదుంపలు ఒక కొత్తిమీర కట్ట", true));
  got = await chips(page);
  const potato = got.find((chip) => chip.item === "potato");
  const coriander = got.find((chip) => chip.item === "coriander");
  check(potato && potato.name === "Potato" && potato.heard === "బంగాళాదుంపలు" && potato.lang === "te", "the chip shows the English item with the spoken word beneath, marked as Telugu", JSON.stringify(potato));
  check(coriander && coriander.name === "Coriander" && coriander.heard.startsWith("కొత్తిమీర"), "a second Telugu item is matched too", JSON.stringify(coriander));
  await shot(page, "voice-desktop-telugu.png");
  await page.keyboard.press("Alt+Shift+V");
  await page.waitForFunction(() => document.getElementById("voice-mic").getAttribute("aria-pressed") === "false");
  await page.keyboard.press("Alt+Shift+V");
  check((await page.getAttribute("#voice-mic", "aria-pressed")) === "true", "Alt+Shift+V stops and starts listening");
  await page.evaluate(() => window.__speechError("not-allowed"));
  check(/microphone is blocked/.test(await page.textContent("#voice-status")) && (await page.getAttribute("#voice-mic", "aria-pressed")) === "false", "a blocked microphone is explained, with typing offered");
  check(await noSideScroll(page), "no sideways scroll");

  await page.reload({ waitUntil: "networkidle" });
  check((await page.inputValue("#voice-lang")) === "te-IN", "the language is remembered after a reload");
  await page.click("#voice-mic");
  check(await page.isHidden("#voice-note") && (await page.getAttribute("#voice-mic", "aria-pressed")) === "true", "and the note does not come back");
  check(errors.length === 0, "no console errors", errors.join(" | "));
  await context.close();
}

// ---------- phone ----------
for (const width of [390, 360]) {
  console.log(`\nAndroid phone, ${width} px (speech service: stand-in)`);
  const { context, page, errors } = await open({ viewport: { width, height: 800 }, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" });
  check(await page.isVisible("#voice-mic") && await noSideScroll(page), "the mic shows and the page does not scroll sideways");
  check(await page.isVisible("#voice-type-row"), "'Type instead' is offered beside the mic");
  await page.click("#voice-mic");
  check(await noSideScroll(page), "the note fits");
  await page.click("#voice-ok");
  await page.waitForTimeout(150);
  const state = await page.evaluate(() => ({ started: window.__speech.started[0], opened: window.__speech.micOpened }));
  check(state.started.continuous === false, "one phrase per tap on a phone");
  check(state.opened === 0, "the page does not open the microphone a second time on a phone (the browser's speech service has it)");
  check(await page.isVisible(".voice-dot"), "a listening dot shows in place of the meter");
  await page.evaluate(() => window.__speak("दो किलो प्याज़ और एक लीटर दूध", true));
  const got = await chips(page);
  check(got.length === 2 && got[0].name === "Onion" && got[0].heard === "प्याज़" && got[0].lang === "hi" && got[1].heard === "दूध", "Hindi words become English chips with the spoken word beneath", JSON.stringify(got));
  check(await noSideScroll(page), "still no sideways scroll with chips and the listening row");
  await shot(page, `voice-phone-${width}.png`);
  check(errors.length === 0, "no console errors", errors.join(" | "));
  await context.close();
}

// ---------- reduced motion ----------
{
  console.log("\nReduced motion");
  const { context, page } = await open({ reducedMotion: "reduce" });
  await page.click("#voice-mic");
  await page.click("#voice-ok");
  await page.waitForTimeout(200);
  const state = await page.evaluate(() => ({ opened: window.__speech.micOpened, live: document.getElementById("voice-wave").dataset.live || "", dot: getComputedStyle(document.querySelector(".voice-dot")).animationName }));
  check(state.opened === 0 && state.live === "" && state.dot === "none", "no moving meter and no pulsing dot; the words and the Stop button carry the state", JSON.stringify(state));
  await context.close();
}

// ---------- a browser with no speech recognition ----------
{
  console.log("\nA browser without speech recognition (as Firefox)");
  const { context, page, errors } = await open({ noSpeech: true });
  check(await page.isHidden("#voice") && await page.isHidden("#voice-mic"), "the mic is hidden");
  check(await page.isVisible("#voice-unsupported") && /type or paste/.test(await page.textContent("#voice-unsupported")), "a gentle hint says typing works here");
  await page.fill("#list-text", "ఉల్లిపాయలు 2 కిలోలు, పాలు 1 లీటర్");
  await page.dispatchEvent("#list-text", "change");
  const got = await chips(page);
  check(got.length === 2 && got[0].item === "onion" && got[1].item === "milk", "typed Telugu still works without the mic", JSON.stringify(got));
  check(errors.length === 0, "no console errors", errors.join(" | "));
  await context.close();
}

await browser.close();
console.log(failures ? `\n${failures} check(s) failed` : "\nall checks passed");
process.exit(failures ? 1 : 0);
