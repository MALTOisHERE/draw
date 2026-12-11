// Bootstraps the app: masthead wiring, language switching, rules modal,
// global keyboard shortcuts, then renders the first screen.

import { t } from "./i18n.js";
import { state, loadState, saveState } from "./state.js";
import { iconSvg } from "./helpers.js";
import { stopSpeech } from "./speech.js";
import { renderSetup, resetGame, rerenderCurrentScreen } from "./screens.js";

const soundBtn = document.getElementById("soundBtn");
const voiceBtn = document.getElementById("voiceBtn");
const rulesBtn = document.getElementById("rulesBtn");
const rulesModal = document.getElementById("rulesModal");
const rulesModalBody = document.getElementById("rulesModalBody");
const homeBtn = document.getElementById("homeBtn");
const langSwitch = document.getElementById("langSwitch");
const titleEl = document.getElementById("titleEl");
const tagEl = document.getElementById("tagEl");
const footerEl = document.getElementById("footerEl");

rulesBtn.addEventListener("click", () => { rulesModal.hidden = false; });
rulesModal.addEventListener("click", e => { if (e.target === rulesModal) rulesModal.hidden = true; });

homeBtn.addEventListener("click", () => {
  resetGame();
  renderSetup();
});

function renderRulesModalContent(){
  rulesModalBody.innerHTML =
    '<h3 id="rulesTitle">' + t(state.lang, "rulesTitle") + '</h3>' +
    '<ul>' +
      '<li>' + t(state.lang, "rule1") + '</li>' +
      '<li>' + t(state.lang, "rule2") + '</li>' +
      '<li>' + t(state.lang, "rule3") + '</li>' +
      '<li>' + t(state.lang, "rule4") + '</li>' +
      '<li>' + t(state.lang, "rule5") + '</li>' +
    '</ul>' +
    '<p class="muted" style="margin-bottom:14px">' + t(state.lang, "rulesIntro") + '</p>' +
    '<h3>' + t(state.lang, "shortcutsTitle") + '</h3>' +
    '<ul class="shortcuts-list">' +
      '<li><kbd>?</kbd><span>' + t(state.lang, "sc_help") + '</span></li>' +
      '<li><kbd>H</kbd><span>' + t(state.lang, "sc_home") + '</span></li>' +
      '<li><kbd>M</kbd><span>' + t(state.lang, "sc_mute") + '</span></li>' +
      '<li><kbd>V</kbd><span>' + t(state.lang, "sc_voice") + '</span></li>' +
      '<li><kbd>Enter</kbd><span>' + t(state.lang, "sc_primary") + '</span></li>' +
      '<li><kbd>Space</kbd><span>' + t(state.lang, "sc_pause") + '</span></li>' +
      '<li><kbd>→</kbd> <kbd>←</kbd><span>' + t(state.lang, "sc_nav") + '</span></li>' +
      '<li><kbd>Backspace</kbd><span>' + t(state.lang, "sc_end") + '</span></li>' +
      '<li><kbd>1</kbd>-<kbd>9</kbd><span>' + t(state.lang, "sc_pick") + '</span></li>' +
      '<li><kbd>0</kbd><span>' + t(state.lang, "sc_idk") + '</span></li>' +
      '<li><kbd>Esc</kbd><span>' + t(state.lang, "sc_close") + '</span></li>' +
    '</ul>' +
    '<button class="ghost-btn" id="closeRules" type="button">' + t(state.lang, "closeRulesBtn") + '</button>';
  document.getElementById("closeRules").addEventListener("click", () => { rulesModal.hidden = true; });
}

function applyStaticTranslations(){
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  document.title = t(state.lang, "title");
  titleEl.textContent = t(state.lang, "title");
  tagEl.textContent = t(state.lang, "tagline");
  footerEl.textContent = t(state.lang, "footerCredit");
  homeBtn.setAttribute("aria-label", t(state.lang, "homeLabel"));
  homeBtn.title = t(state.lang, "homeLabel");
  soundBtn.setAttribute("aria-label", t(state.lang, "soundLabel"));
  soundBtn.title = t(state.lang, "soundLabel");
  voiceBtn.setAttribute("aria-label", t(state.lang, "voiceLabel"));
  voiceBtn.title = t(state.lang, "voiceLabel");
  rulesBtn.setAttribute("aria-label", t(state.lang, "rulesLabel"));
  rulesBtn.title = t(state.lang, "rulesLabel");
  langSwitch.setAttribute("aria-label", t(state.lang, "langLabel"));
  langSwitch.querySelectorAll("button").forEach(b => {
    b.setAttribute("aria-pressed", String(b.dataset.lang === state.lang));
  });
  renderRulesModalContent();
}

langSwitch.querySelectorAll("button").forEach(b => {
  b.addEventListener("click", () => {
    if (state.lang === b.dataset.lang) return;
    state.lang = b.dataset.lang;
    saveState();
    const openPickerModal = document.querySelector(".picker-modal");
    if (openPickerModal) openPickerModal.parentElement.remove();
    applyStaticTranslations();
    rerenderCurrentScreen();
  });
});

function renderSoundBtn(){ soundBtn.innerHTML = iconSvg(state.sound ? "volume" : "volume-x"); }
function renderVoiceBtn(){ voiceBtn.innerHTML = iconSvg(state.voice ? "voice" : "voice-x"); }

soundBtn.addEventListener("click", () => {
  state.sound = !state.sound;
  renderSoundBtn();
  saveState();
});

voiceBtn.addEventListener("click", () => {
  state.voice = !state.voice;
  renderVoiceBtn();
  saveState();
  if (!state.voice) stopSpeech();
});

// ---------- full keyboard control ----------
function isTyping(){
  const el = document.activeElement;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT");
}
function clickId(id){ const el = document.getElementById(id); if (el) el.click(); }

document.addEventListener("keydown", e => {
  if (e.key === "Escape"){
    const pickerModal = document.querySelector(".picker-modal");
    if (pickerModal){ pickerModal.parentElement.remove(); return; }
    if (!rulesModal.hidden){ rulesModal.hidden = true; }
    return;
  }

  if (isTyping()) return;

  if (e.key === "?"){ e.preventDefault(); rulesModal.hidden = !rulesModal.hidden; return; }
  if (e.key === "m" || e.key === "M"){ soundBtn.click(); return; }
  if (e.key === "v" || e.key === "V"){ voiceBtn.click(); return; }
  if (e.key === "h" || e.key === "H"){ homeBtn.click(); return; }

  const pickerGrid = document.getElementById("pickerGrid");
  if (pickerGrid){
    if (e.key >= "1" && e.key <= "9"){
      const chip = pickerGrid.children[Number(e.key) - 1];
      if (chip) chip.click();
    } else if (e.key === "0"){
      const idk = pickerGrid.querySelector(".picker-chip.idk");
      if (idk) idk.click();
    }
    return;
  }

  if (document.getElementById("activeCell")){
    if (e.key === "Enter" || e.key === " "){ e.preventDefault(); clickId("activeCell"); }
    return;
  }

  if (document.getElementById("pauseBtn")){
    if (e.key === " "){ e.preventDefault(); clickId("pauseBtn"); }
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft"){ clickId("nextBtn"); }
    else if (e.key === "Backspace"){ clickId("endEarly"); }
    return;
  }

  if (document.getElementById("pauseDraw")){
    if (e.key === " "){ e.preventDefault(); clickId("pauseDraw"); }
    else if (e.key === "Enter"){ clickId("finishDraw"); }
    return;
  }

  if (document.getElementById("skipStudy")){
    if (e.key === " " || e.key === "Enter"){ e.preventDefault(); clickId("skipStudy"); }
    return;
  }

  if (document.getElementById("retryBtn")){
    if (e.key === "Enter"){ clickId("retryBtn"); }
    else if (e.key === "Backspace"){ clickId("setupBtn"); }
    return;
  }

  if (document.getElementById("startBtn")){
    if (e.key === "Enter"){ clickId("startBtn"); }
    return;
  }
});

// ---------- boot ----------
loadState();
applyStaticTranslations();
renderSoundBtn();
renderVoiceBtn();
renderSetup();
