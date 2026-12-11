// Reads revealed words aloud via the browser's built-in speech synthesis,
// independent from the beep sound effects (see audio.js). Off by default;
// the player turns it on from the masthead voice toggle.

import { state } from "./state.js";

const SPEECH_LANG = { ar: "ar-SA", fr: "fr-FR", en: "en-US" };

let voicesCache = [];

function loadVoices(){
  try { voicesCache = window.speechSynthesis ? window.speechSynthesis.getVoices() : []; }
  catch (e) { voicesCache = []; }
}

if (window.speechSynthesis){
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function pickVoice(lang){
  const prefix = lang.split("-")[0];
  const candidates = voicesCache.filter(v => v.lang === lang || (v.lang && v.lang.indexOf(prefix) === 0));
  if (!candidates.length) return null;
  // Cloud/network voices (localService === false, e.g. Chrome's "Google …" voices)
  // sound far more natural than the robotic offline OS voices, so prefer them.
  const network = candidates.filter(v => !v.localService);
  const pool = network.length ? network : candidates;
  const exact = pool.filter(v => v.lang === lang);
  return (exact.length ? exact : pool)[0];
}

export function stopSpeech(){
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
}

export function speakWords(words){
  if (!state.voice || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const lang = SPEECH_LANG[state.lang] || "en-US";
    const voice = pickVoice(lang);
    words.forEach(w => {
      const u = new SpeechSynthesisUtterance(w);
      u.lang = lang;
      u.rate = 1;
      u.pitch = 1;
      if (voice) u.voice = voice;
      window.speechSynthesis.speak(u);
    });
  } catch (e) {}
}

export function speakWord(word){ speakWords([word]); }
