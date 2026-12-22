// "Speak your list": a mic button beside the list box. The browser's own speech service turns
// the voice into text; this file only receives that text and puts it in the list box, where the
// same reader as for typing takes over. Nothing here stores, records or sends audio: the level
// meter reads loudness numbers from the microphone and draws them, and that is all.
import { Motion } from "./motion.js";

const LANGS = [
  { code: "en-IN", label: "English (India)", example: "two kilos of onions, one litre of milk" },
  { code: "te-IN", label: "తెలుగు · Telugu", example: "రెండు కిలోల ఉల్లిపాయలు, ఒక లీటర్ పాలు" },
  { code: "hi-IN", label: "हिन्दी · Hindi", example: "दो किलो प्याज़, एक लीटर दूध" },
  { code: "kn-IN", label: "ಕನ್ನಡ · Kannada", example: "ಎರಡು ಕೆಜಿ ಈರುಳ್ಳಿ, ಒಂದು ಲೀಟರ್ ಹಾಲು" },
];
const KEY_LANG = "cornernet.voice.lang";
const KEY_NOTED = "cornernet.voice.noted";
const MAX_LISTEN_MS = 120000;
const ERRORS = {
  "not-allowed": "The microphone is blocked for this page. You can allow it in the address bar, or type your list.",
  "service-not-allowed": "This browser's speech service is turned off. You can type your list instead.",
  "audio-capture": "No microphone was found. You can type your list instead.",
  "no-speech": "I didn't hear anything. Press the mic and try again, or type your list.",
  network: "Your browser's speech service could not be reached. Check the connection, or type your list.",
  "language-not-supported": "Your browser's speech service does not offer this language. Pick another, or type your list.",
};
const byId = (id) => document.getElementById(id);
const remember = (key, value) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode or storage turned off: the choice lasts for this visit only.
  }
};
const recall = (key) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

export class VoiceInput {
  static current = null;

  /**
   * Show the mic where the browser can listen, and a quiet hint where it cannot.
   *
   * :param options.onText: Called with each finished phrase, as text.
   */
  static mount(options) {
    if (typeof window === "undefined" || !byId("voice")) return null;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      byId("voice-unsupported").hidden = false;
      return null;
    }
    VoiceInput.current = new VoiceInput(Recognition, options);
    return VoiceInput.current;
  }

  constructor(Recognition, options) {
    this.Recognition = Recognition;
    this.onText = options.onText;
    this.listening = false;
    this.recognition = null;
    this.meter = null;
    this.noted = recall(KEY_NOTED) === "1";
    this.mic = byId("voice-mic");
    this.select = byId("voice-lang");
    this.select.replaceChildren(...LANGS.map((lang) => {
      const option = document.createElement("option");
      option.value = lang.code;
      option.textContent = lang.label;
      return option;
    }));
    const saved = recall(KEY_LANG);
    this.select.value = LANGS.some((lang) => lang.code === saved) ? saved : "en-IN";
    this.select.addEventListener("change", () => {
      remember(KEY_LANG, this.select.value);
      if (this.listening) this.stop();
      this.say("");
    });
    this.mic.addEventListener("click", () => this.toggle());
    byId("voice-ok").addEventListener("click", () => {
      this.noted = true;
      remember(KEY_NOTED, "1");
      this.note(false);
      this.start();
    });
    // Typing is always offered: in the note while it is open, beside the mic the rest of the time.
    const typeInstead = () => {
      this.note(false);
      if (this.listening) this.stop();
      byId("list-text").focus();
    };
    byId("voice-type").addEventListener("click", typeInstead);
    byId("voice-type-row").addEventListener("click", typeInstead);
    document.addEventListener("keydown", (event) => {
      if (document.documentElement.dataset.replay === "on") return;
      if (event.altKey && event.shiftKey && event.code === "KeyV") {
        event.preventDefault();
        this.toggle();
      } else if (event.key === "Escape" && this.listening) {
        this.stop();
      }
    });
    byId("voice").hidden = false;
  }

  get lang() {
    return LANGS.find((lang) => lang.code === this.select.value) || LANGS[0];
  }

  say(text) {
    byId("voice-status").textContent = text;
  }

  /** Open or close the note about the browser's speech service. It carries its own "Type instead". */
  note(open) {
    byId("voice-note").hidden = !open;
    byId("voice-type-row").hidden = open;
  }

  toggle() {
    if (this.listening) {
      this.stop();
    } else if (!this.noted) {
      this.note(true);
      byId("voice-ok").focus();
    } else {
      this.start();
    }
  }

  start() {
    if (this.listening) return;
    const recognition = new this.Recognition();
    // Phones give one phrase per tap: listening on and on is unreliable there.
    const phone = /Android|iPhone|iPad/i.test(navigator.userAgent || "");
    recognition.lang = this.lang.code;
    recognition.interimResults = true;
    recognition.continuous = !phone;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      let interim = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const words = (result[0] && result[0].transcript ? result[0].transcript : "").trim();
        if (!words) continue;
        if (result.isFinal) {
          this.heard(words);
        } else {
          interim += `${words} `;
        }
      }
      VoiceInput.showInterim(interim);
    };
    recognition.onaudiostart = () => {
      if (!phone) this.startMeter();
    };
    recognition.onerror = (event) => {
      this.failed = event.error;
    };
    recognition.onend = () => this.ended();
    this.failed = null;
    this.gotWords = false;
    try {
      recognition.start();
    } catch {
      this.say("The microphone could not be started. You can type your list instead.");
      return;
    }
    this.recognition = recognition;
    this.listening = true;
    this.timer = setTimeout(() => this.stop(), MAX_LISTEN_MS);
    this.mic.setAttribute("aria-pressed", "true");
    byId("voice-mic-label").textContent = "Stop listening";
    byId("voice").dataset.listening = "on";
    byId("voice-live").hidden = false;
    byId("voice-heard").textContent = "";
    VoiceInput.showInterim("");
    this.say(`Listening in ${this.lang.label.split(" · ").pop()}. Say your list, for example “${this.lang.example}”. Your browser's speech service is turning your voice into text.`);
  }

  /** The words so far. Each new word fades in once; the ones already there stay as they are. */
  static showInterim(text) {
    const box = byId("voice-interim");
    const words = text.trim().split(/\s+/).filter(Boolean);
    words.forEach((word, i) => {
      let node = box.children[i];
      if (!node) {
        node = document.createElement("span");
        if (i) box.append(" ");
        box.append(node);
      }
      if (node.textContent !== word) node.textContent = word;
    });
    if (box.children.length > words.length) {
      while (box.children.length > words.length) box.lastElementChild.remove();
      while (box.lastChild && box.lastChild !== box.lastElementChild) box.lastChild.remove(); // the spaces between them
    }
  }

  /** A finished phrase: into the list box as text, and read back for screen readers. Its words become chips from where they stood. */
  heard(words) {
    this.gotWords = true;
    const live = byId("voice-interim");
    const said = live.children.length ? live.getBoundingClientRect() : null;
    byId("voice-heard").textContent = `Heard: ${words}`;
    this.onText(words, said || byId("voice-heard").getBoundingClientRect());
  }

  stop() {
    if (!this.recognition) return;
    try {
      this.recognition.stop();
    } catch {
      this.ended();
    }
  }

  ended() {
    if (!this.listening) return;
    this.listening = false;
    this.recognition = null;
    clearTimeout(this.timer);
    this.stopMeter();
    this.mic.setAttribute("aria-pressed", "false");
    byId("voice-mic-label").textContent = "Speak your list";
    delete byId("voice").dataset.listening;
    VoiceInput.showInterim("");
    byId("voice-live").hidden = !this.gotWords;
    if (this.failed && this.failed !== "aborted" && !(this.failed === "no-speech" && this.gotWords)) {
      this.say(ERRORS[this.failed] || "Listening stopped unexpectedly. You can try again, or type your list.");
    } else {
      this.say(this.gotWords ? "Stopped listening. Check the items below, and fix any word in the list box." : "Stopped listening.");
    }
  }

  /** Draw how loud the microphone is. Loudness numbers only: no audio is kept or sent. */
  async startMeter() {
    const canvas = byId("voice-wave");
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!canvas || !canvas.getContext || !AudioContextClass || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    if (Motion.reduced()) return;
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return;
    }
    if (!this.listening) {
      for (const track of stream.getTracks()) track.stop();
      return;
    }
    const context = new AudioContextClass();
    const analyser = context.createAnalyser();
    analyser.fftSize = 64;
    context.createMediaStreamSource(stream).connect(analyser);
    const levels = new Uint8Array(analyser.frequencyBinCount);
    canvas.width = 192; // twice its size on the page, both ways, so the round ends stay round
    canvas.height = 64;
    const paint = canvas.getContext("2d");
    const ink = getComputedStyle(canvas).color;
    const meter = { stream, context, frame: 0 };
    this.meter = meter;
    canvas.dataset.live = "on";
    const bars = 24;
    const step = canvas.width / bars;
    const heights = new Float32Array(bars);
    const draw = () => {
      if (this.meter !== meter) return;
      if (Motion.reduced()) { this.stopMeter(); return; } // the footer's switch, while listening
      analyser.getByteFrequencyData(levels);
      paint.clearRect(0, 0, canvas.width, canvas.height);
      paint.fillStyle = ink;
      paint.beginPath();
      for (let bar = 0; bar < bars; bar += 1) {
        // The voice's low notes in the middle, the high ones at both ends; a bar jumps up and falls back gently.
        const level = levels[Math.floor(Math.abs(bar - (bars - 1) / 2))] / 255;
        heights[bar] = Math.max(level, heights[bar] * 0.86);
        const height = Math.max(step - 4, heights[bar] * canvas.height);
        paint.roundRect(bar * step + 2, (canvas.height - height) / 2, step - 4, height, (step - 4) / 2);
      }
      paint.fill();
      meter.frame = requestAnimationFrame(draw);
    };
    draw();
  }

  stopMeter() {
    const meter = this.meter;
    this.meter = null;
    const canvas = byId("voice-wave");
    if (canvas) delete canvas.dataset.live;
    if (!meter) return;
    cancelAnimationFrame(meter.frame);
    for (const track of meter.stream.getTracks()) track.stop();
    meter.context.close().catch(() => {});
  }
}
