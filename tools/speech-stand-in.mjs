// A stand-in for the browser's speech service, for checks and review recordings (headless browsers have none). Add it to
// a page with addInitScript(STAND_IN), then window.__speak(text, final). It proves nothing about real voices.
export const STAND_IN = () => {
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
