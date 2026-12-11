// All game screens: setup, sequential/classic play, quiz and results.
// Owns the single `board` container and the current round's `game` state.

import { t, tf, wordPool } from "./i18n.js";
import { state, saveState, makePlayer, PALETTE } from "./state.js";
import {
  iconSvg, escapeHtml, dotHtml, hexToRgba, textColorFor,
  clamp, shuffled, randomBetween, formatSecs, Countdown, ringSvg, setRing
} from "./helpers.js";
import { ensureAudio, beep } from "./audio.js";
import { speakWord, speakWords, stopSpeech } from "./speech.js";

const board = document.getElementById("board");

let game = null;
let lastRender = renderSetup;

/** Stops any running round timer/speech and clears the active round. */
export function resetGame(){
  if (game && game.countdown) game.countdown.stop();
  stopSpeech();
  game = null;
}

/** Re-renders whichever screen is currently showing (used after a language switch). */
export function rerenderCurrentScreen(){
  lastRender();
}

function sampleWords(n){
  const pool = wordPool(state.lang);
  const idxs = shuffled(pool.map((_, i) => i)).slice(0, n);
  if (!state.shuffle) idxs.sort((a, b) => a - b);
  return idxs.map(i => pool[i]);
}

function leaderboardRowsHtml(highlightId){
  const sorted = state.players.slice().sort((a, b) => b.total - a.total);
  return sorted.map((p, i) => {
    const isTop = i === 0 && p.total > 0;
    const highlight = p.id === highlightId;
    return '<div class="lb-row' + (highlight ? " highlight" : "") + '"' +
        (highlight ? ' style="background:' + hexToRgba(p.color, 0.14) + '"' : "") + '>' +
      '<span class="lb-rank">' + (isTop ? iconSvg("trophy") : (i + 1)) + '</span>' +
      dotHtml(p.color) +
      '<span class="lb-name">' + escapeHtml(p.name) + '</span>' +
      '<span class="lb-score">' + p.total + '</span>' +
    '</div>';
  }).join("");
}

// ======================================================================
// SETUP SCREEN
// ======================================================================
export function renderSetup(){
  lastRender = renderSetup;
  board.classList.remove("narrow");
  const maxWords = wordPool(state.lang).length;
  board.innerHTML =
    '<div class="setup-grid">' +
    '<div class="setup-col">' +

    '<div class="field">' +
      '<div class="section-head">' +
        '<h2 class="section-title">' + t(state.lang, "playersTitle") + '</h2>' +
        '<div class="stepper">' +
          '<button type="button" class="stepper-btn" id="decPlayers" aria-label="' + t(state.lang, "decPlayersLabel") + '">' + iconSvg("minus") + '</button>' +
          '<span class="stepper-count" id="playerCount"></span>' +
          '<button type="button" class="stepper-btn" id="incPlayers" aria-label="' + t(state.lang, "incPlayersLabel") + '">' + iconSvg("plus") + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="player-list" id="playerList"></div>' +
      '<button type="button" class="ghost-btn" id="resetScores" style="font-size:13px; padding:9px">' + t(state.lang, "resetScoresBtn") + '</button>' +
    '</div>' +

    '<button class="primary-btn" id="startBtn" type="button">' + t(state.lang, "startBtn") + '</button>' +

    '</div>' +
    '<div class="setup-col">' +

    '<h2 class="section-title">' + t(state.lang, "settingsTitle") + '</h2>' +
    '<div class="settings-body" id="settingsBody">' +

      '<div class="field">' +
        '<label for="roundLenRange">' + t(state.lang, "roundLenLabel") + '</label>' +
        '<div class="slider-row">' +
          '<input type="range" id="roundLenRange" min="4" max="' + maxWords + '" step="1">' +
          '<input type="number" id="roundLenNum" class="num-input" min="2" max="' + maxWords + '" step="1" inputmode="numeric">' +
          '<span class="unit">' + t(state.lang, "wordUnit") + '</span>' +
        '</div>' +
      '</div>' +

      '<div class="field">' +
        '<label>' + t(state.lang, "modeLabel") + '</label>' +
        '<div class="segmented" id="modeSeg">' +
          '<button type="button" data-mode="sequential">' + t(state.lang, "modeSequential") + '</button>' +
          '<button type="button" data-mode="classic">' + t(state.lang, "modeClassic") + '</button>' +
        '</div>' +
      '</div>' +

      '<div class="field" id="seqOptions">' +
        '<label>' + t(state.lang, "timingLabel") + '</label>' +
        '<div class="segmented" id="timingSeg">' +
          '<button type="button" data-timing="fixed">' + t(state.lang, "timingFixed") + '</button>' +
          '<button type="button" data-timing="random">' + t(state.lang, "timingRandom") + '</button>' +
        '</div>' +
        '<div class="slider-row" id="fixedTimingRow">' +
          '<input type="range" id="perItemRange" min="0.5" max="20" step="0.5">' +
          '<input type="number" id="perItemNum" class="num-input" min="0.5" max="120" step="0.5" inputmode="decimal">' +
          '<span class="unit">' + t(state.lang, "secUnit") + '</span>' +
        '</div>' +
        '<div id="randomTimingRow" hidden style="display:flex; flex-direction:column; gap:8px">' +
          '<div class="slider-row">' +
            '<span class="unit" style="min-width:2.6em">' + t(state.lang, "fromLabel") + '</span>' +
            '<input type="range" id="perItemMinRange" min="0.5" max="20" step="0.5">' +
            '<input type="number" id="perItemMinNum" class="num-input" min="0.5" max="120" step="0.5" inputmode="decimal">' +
            '<span class="unit">' + t(state.lang, "secUnit") + '</span>' +
          '</div>' +
          '<div class="slider-row">' +
            '<span class="unit" style="min-width:2.6em">' + t(state.lang, "toLabel") + '</span>' +
            '<input type="range" id="perItemMaxRange" min="0.5" max="20" step="0.5">' +
            '<input type="number" id="perItemMaxNum" class="num-input" min="0.5" max="120" step="0.5" inputmode="decimal">' +
            '<span class="unit">' + t(state.lang, "secUnit") + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="field" id="classicOptions" hidden>' +
        '<label for="studyRange">' + t(state.lang, "studyLabel") + '</label>' +
        '<div class="slider-row">' +
          '<input type="range" id="studyRange" min="5" max="60" step="5">' +
          '<input type="number" id="studyNum" class="num-input" min="1" max="600" step="1" inputmode="numeric">' +
          '<span class="unit">' + t(state.lang, "secUnit") + '</span>' +
        '</div>' +
        '<label for="drawRange" style="margin-top:4px">' + t(state.lang, "drawLabel") + '</label>' +
        '<div class="slider-row">' +
          '<input type="range" id="drawRange" min="1" max="5" step="1">' +
          '<input type="number" id="drawNum" class="num-input" min="1" max="60" step="1" inputmode="numeric">' +
          '<span class="unit">' + t(state.lang, "minUnit") + '</span>' +
        '</div>' +
      '</div>' +

      '<div class="field">' +
        '<div class="switch-row">' +
          '<label for="shuffleToggle">' + t(state.lang, "shuffleLabel") + '</label>' +
          '<span class="switch"><input type="checkbox" id="shuffleToggle"><span class="track"></span><span class="knob"></span></span>' +
        '</div>' +
      '</div>' +

      '<div class="field">' +
        '<div class="switch-row">' +
          '<label for="judgeModeToggle">' + t(state.lang, "judgeModeLabel") + '</label>' +
          '<span class="switch"><input type="checkbox" id="judgeModeToggle"><span class="track"></span><span class="knob"></span></span>' +
        '</div>' +
        '<p class="muted" style="font-size:12px">' + t(state.lang, "judgeModeHint") + '</p>' +
      '</div>' +

    '</div>' +

    '</div>' +
    '</div>';

  // ---- players ----
  const playerListEl = document.getElementById("playerList");
  const playerCountEl = document.getElementById("playerCount");

  function buildPlayerRows(){
    playerListEl.innerHTML = "";
    playerCountEl.textContent = state.players.length;
    state.players.forEach((p, idx) => {
      const isTurn = p.id === state.currentPlayerId;
      const row = document.createElement("div");
      row.className = "player-row" + (isTurn ? " active" : "");
      if (isTurn) row.style.background = hexToRgba(p.color, 0.16);

      const top = document.createElement("div");
      top.className = "player-row-top";

      const nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.value = p.name;
      nameInput.maxLength = 18;
      nameInput.setAttribute("aria-label", t(state.lang, "playerNameAria") + " " + (idx + 1));
      nameInput.addEventListener("input", () => {
        p.name = nameInput.value || p.name;
        saveState();
      });

      const scoreBadge = document.createElement("span");
      scoreBadge.className = "player-score";
      scoreBadge.textContent = p.total;

      const turnBtn = document.createElement("button");
      turnBtn.type = "button";
      turnBtn.className = "turn-btn";
      turnBtn.innerHTML = isTurn ? (iconSvg("check") + t(state.lang, "turnBtnActive")) : t(state.lang, "turnBtnInactive");
      turnBtn.setAttribute("aria-pressed", String(isTurn));
      turnBtn.style.borderColor = p.color;
      if (isTurn){ turnBtn.style.background = p.color; turnBtn.style.color = textColorFor(p.color); }
      turnBtn.addEventListener("click", () => {
        state.currentPlayerId = p.id;
        saveState();
        buildPlayerRows();
      });

      top.appendChild(nameInput);
      top.appendChild(scoreBadge);
      top.appendChild(turnBtn);

      const swatchWrap = document.createElement("div");
      swatchWrap.className = "player-swatches";
      PALETTE.forEach(color => {
        const sw = document.createElement("button");
        sw.type = "button";
        sw.className = "swatch";
        sw.style.background = color;
        sw.setAttribute("aria-label", t(state.lang, "swatchAria"));
        sw.setAttribute("aria-pressed", String(p.color === color));
        sw.addEventListener("click", () => {
          p.color = color;
          saveState();
          buildPlayerRows();
        });
        swatchWrap.appendChild(sw);
      });

      row.appendChild(top);
      row.appendChild(swatchWrap);
      playerListEl.appendChild(row);
    });
  }

  buildPlayerRows();

  document.getElementById("decPlayers").addEventListener("click", () => {
    if (state.players.length <= 1) return;
    const removed = state.players.pop();
    if (state.currentPlayerId === removed.id) state.currentPlayerId = state.players[0].id;
    saveState();
    buildPlayerRows();
  });
  document.getElementById("incPlayers").addEventListener("click", () => {
    if (state.players.length >= PALETTE.length) return;
    state.players.push(makePlayer(state.players.length, state.lang));
    saveState();
    buildPlayerRows();
  });
  document.getElementById("resetScores").addEventListener("click", () => {
    state.players.forEach(p => { p.total = 0; p.rounds = 0; });
    saveState();
    buildPlayerRows();
  });

  // ---- mode ----
  const modeSeg = document.getElementById("modeSeg");
  const seqOptions = document.getElementById("seqOptions");
  const classicOptions = document.getElementById("classicOptions");
  function applyMode(){
    modeSeg.querySelectorAll("button").forEach(b => {
      b.setAttribute("aria-pressed", String(b.dataset.mode === state.mode));
    });
    seqOptions.hidden = state.mode !== "sequential";
    classicOptions.hidden = state.mode !== "classic";
  }
  modeSeg.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => { state.mode = b.dataset.mode; saveState(); applyMode(); });
  });
  applyMode();

  // ---- timing mode ----
  const timingSeg = document.getElementById("timingSeg");
  const fixedRow = document.getElementById("fixedTimingRow");
  const randomRow = document.getElementById("randomTimingRow");
  function applyTiming(){
    timingSeg.querySelectorAll("button").forEach(b => {
      b.setAttribute("aria-pressed", String(b.dataset.timing === state.timingMode));
    });
    fixedRow.hidden = state.timingMode !== "fixed";
    randomRow.hidden = state.timingMode !== "random";
  }
  timingSeg.querySelectorAll("button").forEach(b => {
    b.addEventListener("click", () => { state.timingMode = b.dataset.timing; saveState(); applyTiming(); });
  });
  applyTiming();

  // Links a slider to an editable number box: either one can set the value,
  // and typing a custom number (even below the slider's own minimum) wins.
  function linkSliderAndNumber(rangeId, numId, stateKey, precision){
    precision = precision || 0;
    const range = document.getElementById(rangeId);
    const num = document.getElementById(numId);
    const rangeMin = Number(range.min), rangeMax = Number(range.max);
    const numMin = Number(num.min), numMax = Number(num.max);
    function roundP(v){ const f = Math.pow(10, precision); return Math.round(v * f) / f; }

    function sync(value){
      state[stateKey] = value;
      num.value = value;
      range.value = clamp(value, rangeMin, rangeMax);
      saveState();
    }

    range.value = clamp(state[stateKey], rangeMin, rangeMax);
    num.value = state[stateKey];

    range.addEventListener("input", () => sync(Number(range.value)));
    num.addEventListener("input", () => {
      const v = Number(num.value);
      if (!num.value || isNaN(v)) return;
      state[stateKey] = v;
      range.value = clamp(v, rangeMin, rangeMax);
      saveState();
    });
    num.addEventListener("blur", () => {
      let v = roundP(Number(num.value));
      if (isNaN(v) || v < numMin) v = numMin;
      if (v > numMax) v = numMax;
      sync(v);
    });
  }

  linkSliderAndNumber("roundLenRange", "roundLenNum", "roundLength", 0);
  linkSliderAndNumber("perItemRange", "perItemNum", "perItemFixed", 1);
  linkSliderAndNumber("perItemMinRange", "perItemMinNum", "perItemMin", 1);
  linkSliderAndNumber("perItemMaxRange", "perItemMaxNum", "perItemMax", 1);
  linkSliderAndNumber("studyRange", "studyNum", "studySecs", 0);
  linkSliderAndNumber("drawRange", "drawNum", "drawMins", 0);

  function reconcileMinMax(){
    if (state.perItemMin > state.perItemMax){
      const tmp = state.perItemMin; state.perItemMin = state.perItemMax; state.perItemMax = tmp;
      document.getElementById("perItemMinNum").value = state.perItemMin;
      document.getElementById("perItemMinRange").value = clamp(state.perItemMin, 0.5, 20);
      document.getElementById("perItemMaxNum").value = state.perItemMax;
      document.getElementById("perItemMaxRange").value = clamp(state.perItemMax, 0.5, 20);
      saveState();
    }
  }
  document.getElementById("perItemMinNum").addEventListener("blur", reconcileMinMax);
  document.getElementById("perItemMaxNum").addEventListener("blur", reconcileMinMax);
  document.getElementById("perItemMinRange").addEventListener("change", reconcileMinMax);
  document.getElementById("perItemMaxRange").addEventListener("change", reconcileMinMax);

  const shuffleToggle = document.getElementById("shuffleToggle");
  shuffleToggle.checked = state.shuffle;
  shuffleToggle.addEventListener("change", () => {
    state.shuffle = shuffleToggle.checked; saveState();
  });

  const judgeModeToggle = document.getElementById("judgeModeToggle");
  judgeModeToggle.checked = state.judgeMode;
  judgeModeToggle.addEventListener("change", () => {
    state.judgeMode = judgeModeToggle.checked; saveState();
  });

  document.getElementById("startBtn").addEventListener("click", () => {
    ensureAudio();
    startGame();
  });
}

// ======================================================================
// GAME
// ======================================================================
function startGame(){
  const wide = state.mode === "sequential" && state.judgeMode;
  board.classList.toggle("narrow", !wide);
  const n = clamp(Math.round(state.roundLength), 2, wordPool(state.lang).length);
  const words = sampleWords(n);
  const player = state.players.find(p => p.id === state.currentPlayerId) || state.players[0];
  game = {
    player,
    words,
    mode: state.mode,
    index: 0,
    quizQueue: [],
    quizResults: [],
    countdown: null
  };
  if (game.mode === "sequential") renderSequentialItem();
  else renderClassicStudy();
}

function playerTag(player){
  return dotHtml(player.color) + '<span class="pname">' + escapeHtml(player.name) + '</span>';
}

// Full, in-order answer list (not shuffled) for a judge/host who controls the
// screen and reads words aloud to players who can't see it themselves.
function wordListHtml(currentIndex){
  const items = game.words.map((w, idx) => (
    '<li' + (idx === currentIndex ? ' class="current"' : '') + '>' + escapeHtml(w) + '</li>'
  )).join("");
  return '<aside class="word-list" aria-label="' + t(state.lang, "wordListTitle") + '">' +
    '<h3>' + t(state.lang, "wordListTitle") + '</h3>' +
    '<ol>' + items + '</ol>' +
  '</aside>';
}

// ---------------- sequential mode: one item at a time ----------------
function renderSequentialItem(){
  lastRender = renderSequentialItem;
  const i = game.index;
  const word = game.words[i];
  const total = game.words.length;

  const mainHtml =
    '<div class="play-main">' +
    '<div class="play-head">' +
      '<button class="ghost-btn" id="endEarly" type="button" style="padding:8px 14px; font-size:13px">' + t(state.lang, "endBtn") + '</button>' +
      '<span class="count">' + playerTag(game.player) + ' · ' + (i + 1) + ' / ' + total + '</span>' +
    '</div>' +
    '<div class="dots" id="dots"></div>' +
    '<div class="ring-wrap" id="ring">' + ringSvg() +
      '<div class="ring-center">' +
        '<div class="reveal-sub">' + iconSvg("pencil") + t(state.lang, "drawNowLabel") + '</div>' +
        '<div class="reveal-word" id="revealWord">' + escapeHtml(word) + '</div>' +
        '<div class="reveal-secs" id="revealSecs"></div>' +
      '</div>' +
    '</div>' +
    '<div class="btn-row">' +
      '<button class="ghost-btn" id="pauseBtn" type="button">' + t(state.lang, "pauseBtn") + '</button>' +
      '<button class="ghost-btn" id="nextBtn" type="button">' + t(state.lang, "nextBtn") + iconSvg("chevron") + '</button>' +
    '</div>' +
    '</div>';

  board.innerHTML = state.judgeMode
    ? '<div class="play-layout">' + mainHtml + wordListHtml(game.index) + '</div>'
    : mainHtml;

  const dots = document.getElementById("dots");
  game.words.forEach((_, di) => {
    const dot = document.createElement("i");
    if (di < i) dot.className = "done";
    else if (di === i) dot.className = "now";
    dots.appendChild(dot);
  });

  const ring = document.getElementById("ring");
  const secsEl = document.getElementById("revealSecs");
  const durationSec = Math.max(0.3, state.timingMode === "random" ? randomBetween(state.perItemMin, state.perItemMax) : state.perItemFixed);
  const durationMs = Math.round(durationSec * 1000);

  beep(880, 90, 0.07);
  speakWord(word);

  const cd = new Countdown(durationMs, {
    onTick: (remaining, total) => {
      setRing(ring, 1 - remaining / total, remaining <= 3000);
      secsEl.textContent = formatSecs(remaining / 1000);
    },
    onSecond: sec => {
      if (sec > 0 && sec <= 3) beep(440, 70, 0.05);
    },
    onDone: () => advanceSequential()
  });
  game.countdown = cd;
  secsEl.textContent = formatSecs(durationSec);
  cd.start();

  let paused = false;
  document.getElementById("pauseBtn").addEventListener("click", e => {
    paused = !paused;
    e.target.textContent = paused ? t(state.lang, "resumeBtn") : t(state.lang, "pauseBtn");
    if (paused) cd.pause(); else cd.resume();
  });
  document.getElementById("nextBtn").addEventListener("click", () => {
    cd.stop();
    advanceSequential();
  });
  document.getElementById("endEarly").addEventListener("click", () => {
    cd.stop();
    startQuiz();
  });
}

function advanceSequential(){
  game.index++;
  if (game.index >= game.words.length) startQuiz();
  else renderSequentialItem();
}

// ---------------- classic mode: study all, then draw blind ----------------
function renderClassicStudy(){
  lastRender = renderClassicStudy;
  const cells = game.words.map((w, i) => '<div class="cell"><b>' + (i + 1) + '</b>' + escapeHtml(w) + '</div>').join("");

  board.innerHTML =
    '<div class="play-head">' +
      '<span class="count">' + playerTag(game.player) + '</span>' +
      '<span class="count" id="studyCount"></span>' +
    '</div>' +
    '<div class="study-grid">' + cells + '</div>' +
    '<div class="btn-row">' +
      '<button class="ghost-btn" id="skipStudy" type="button">' + t(state.lang, "skipBtn") + '</button>' +
    '</div>';

  beep(880, 90, 0.07);
  speakWords(game.words);

  const countEl = document.getElementById("studyCount");
  const cd = new Countdown(state.studySecs * 1000, {
    onSecond: sec => {
      countEl.textContent = sec + " " + t(state.lang, "secUnit");
      if (sec > 0 && sec <= 3) beep(440, 70, 0.05);
    },
    onDone: () => renderClassicDraw()
  });
  countEl.textContent = state.studySecs + " " + t(state.lang, "secUnit");
  cd.start();
  game.countdown = cd;

  document.getElementById("skipStudy").addEventListener("click", () => {
    cd.stop();
    renderClassicDraw();
  });
}

function renderClassicDraw(){
  lastRender = renderClassicDraw;
  board.innerHTML =
    '<div class="draw-screen">' +
      '<span class="count">' + playerTag(game.player) + '</span>' +
      '<h2 class="section-title">' + t(state.lang, "drawMemoryTitle") + '</h2>' +
      '<div class="big-time" id="drawTime"></div>' +
      '<p class="note">' + iconSvg("pencil") + t(state.lang, "noWritingNote") + '</p>' +
      '<div class="btn-row">' +
        '<button class="ghost-btn" id="pauseDraw" type="button">' + t(state.lang, "pauseBtn") + '</button>' +
        '<button class="ghost-btn" id="finishDraw" type="button">' + t(state.lang, "finishBtn") + '</button>' +
      '</div>' +
    '</div>';

  const timeEl = document.getElementById("drawTime");
  function fmt(ms){
    let s = Math.ceil(ms / 1000);
    const m = Math.floor(s / 60); s = s % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  const totalMs = state.drawMins * 60 * 1000;
  timeEl.textContent = fmt(totalMs);
  const cd = new Countdown(totalMs, {
    onTick: remaining => { timeEl.textContent = fmt(remaining); },
    onSecond: sec => { if (sec > 0 && sec <= 3) beep(440, 70, 0.05); },
    onDone: () => startQuiz()
  });
  cd.start();
  game.countdown = cd;

  let paused = false;
  document.getElementById("pauseDraw").addEventListener("click", e => {
    paused = !paused;
    e.target.textContent = paused ? t(state.lang, "resumeBtn") : t(state.lang, "pauseBtn");
    if (paused) cd.pause(); else cd.resume();
  });
  document.getElementById("finishDraw").addEventListener("click", () => {
    cd.stop();
    startQuiz();
  });
}

// ---------------- quiz: random recall, auto-checked ----------------
function startQuiz(){
  stopSpeech();
  board.classList.remove("narrow");
  game.quizQueue = shuffled(game.words.map((_, i) => i));
  game.quizResults = [];
  game.quizChoices = shuffled(game.words.slice());
  renderQuizGrid();
}

function renderQuizGrid(){
  lastRender = renderQuizGrid;
  const total = game.quizQueue.length;
  const activeIdx = game.quizResults.length;
  if (activeIdx >= total){ renderResults(); return; }

  const dotsHtml = game.quizQueue.map((_, idx) => {
    const r = game.quizResults[idx];
    const cls = r ? (r.correct ? "correct" : "wrong") : (idx === activeIdx ? "now" : "");
    return "<i class=\"" + cls + "\"></i>";
  }).join("");

  const cellsHtml = game.quizQueue.map((wordIndex, idx) => {
    const position = wordIndex + 1;
    const result = game.quizResults[idx];
    const numHtml = '<span class="quiz-cell-num">' + position + '</span>';

    if (result){
      const bodyHtml = result.correct
        ? '<div class="quiz-cell-mark">' + iconSvg("check") + '</div>'
        : '<div class="quiz-cell-mark">' + iconSvg("x") + '</div>' +
          '<div class="quiz-cell-correct">' + escapeHtml(result.word) + '</div>';
      return '<div class="quiz-cell ' + (result.correct ? "good" : "bad") + '">' +
        numHtml + '<div class="quiz-cell-body">' + bodyHtml + '</div>' +
      '</div>';
    }
    if (idx === activeIdx){
      return '<button type="button" class="quiz-cell active" id="activeCell">' +
        numHtml +
        '<div class="quiz-cell-body"><span class="quiz-cell-hint">' + t(state.lang, "quizTapChoose") + '</span></div>' +
      '</button>';
    }
    return '<div class="quiz-cell locked">' + numHtml + '<div class="quiz-cell-body"></div></div>';
  }).join("");

  const mainHtml =
    '<div class="play-main">' +
    '<div class="quiz-progress">' + tf(state.lang, "quizAnsweredOf", { a: "<b>" + activeIdx + "</b>", b: "<b>" + total + "</b>" }) + '</div>' +
    '<div class="dots">' + dotsHtml + '</div>' +
    '<div class="quiz-grid">' + cellsHtml + '</div>' +
    '</div>';

  board.innerHTML = state.judgeMode
    ? '<div class="play-layout">' + mainHtml + wordListHtml(activeIdx < total ? game.quizQueue[activeIdx] : -1) + '</div>'
    : mainHtml;

  const activeCell = document.getElementById("activeCell");
  if (activeCell) activeCell.addEventListener("click", openPicker);
}

function openPicker(){
  const activeIdx = game.quizResults.length;
  const wordIndex = game.quizQueue[activeIdx];
  const position = wordIndex + 1;
  const correctWord = game.words[wordIndex];

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  function choose(given){
    const isCorrect = given !== null && given === correctWord;
    game.quizResults.push({ position, word: correctWord, given, correct: isCorrect });
    beep(isCorrect ? 660 : 220, isCorrect ? 120 : 160, 0.07);
    backdrop.remove();
    renderQuizGrid();
  }

  if (state.judgeMode){
    // The judge already knows the word (it's in the side list) and is
    // grading what the other players drew out loud, so skip the guessing
    // chips entirely and just record a correct/wrong call.
    backdrop.innerHTML =
      '<div class="modal picker-modal">' +
        '<h3>' + tf(state.lang, "judgeItemLabel", { n: position }) + '</h3>' +
        '<div class="judge-word">' + escapeHtml(correctWord) + '</div>' +
        '<div class="picker-grid" id="pickerGrid">' +
          '<button type="button" class="picker-chip correct">' + iconSvg("check") + t(state.lang, "judgeCorrectBtn") + '</button>' +
          '<button type="button" class="picker-chip idk wrong">' + iconSvg("x") + t(state.lang, "judgeWrongBtn") + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(backdrop);
    const grid = backdrop.querySelector("#pickerGrid");
    grid.querySelector(".correct").addEventListener("click", () => choose(correctWord));
    grid.querySelector(".wrong").addEventListener("click", () => choose(null));
    backdrop.addEventListener("click", e => { if (e.target === backdrop) backdrop.remove(); });
    return;
  }

  backdrop.innerHTML =
    '<div class="modal picker-modal">' +
      '<h3>' + tf(state.lang, "quizQuestion", { n: position }) + '</h3>' +
      '<div class="picker-grid" id="pickerGrid"></div>' +
    '</div>';
  document.body.appendChild(backdrop);
  const grid = backdrop.querySelector("#pickerGrid");

  game.quizChoices.forEach(w => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "picker-chip";
    btn.textContent = w;
    btn.addEventListener("click", () => choose(w));
    grid.appendChild(btn);
  });

  const idkBtn = document.createElement("button");
  idkBtn.type = "button";
  idkBtn.className = "picker-chip idk";
  idkBtn.textContent = t(state.lang, "idkChip");
  idkBtn.addEventListener("click", () => choose(null));
  grid.appendChild(idkBtn);

  backdrop.addEventListener("click", e => { if (e.target === backdrop) backdrop.remove(); });
}

// ---------------- results ----------------
function renderResults(){
  lastRender = renderResults;
  board.classList.add("narrow");
  const total = game.quizResults.length;
  const score = game.quizResults.filter(r => r.correct).length;
  const pct = total ? score / total : 0;

  if (!game.scored){
    game.scored = true;
    game.player.total += score;
    game.player.rounds += 1;
    saveState();
  }

  let verdictIcon, verdictKey;
  if (pct >= 0.9) { verdictIcon = "trophy"; verdictKey = "verdict1"; }
  else if (pct >= 0.65) { verdictIcon = "thumb"; verdictKey = "verdict2"; }
  else if (pct >= 0.4) { verdictIcon = "refresh"; verdictKey = "verdict3"; }
  else { verdictIcon = "book"; verdictKey = "verdict4"; }

  const rows = game.quizResults
    .slice()
    .sort((a, b) => a.position - b.position)
    .map(r => (
      '<div class="recap-row ' + (r.correct ? "good" : "bad") + '">' +
        '<span class="pos">' + r.position + '</span>' +
        '<span class="word">' + escapeHtml(r.word) + '</span>' +
        '<span class="given">' + (r.given ? escapeHtml(r.given) : "-") + '</span>' +
        '<span class="mark">' + iconSvg(r.correct ? "check" : "x") + '</span>' +
      '</div>'
    )).join("");

  board.innerHTML =
    '<div class="score-hero">' +
      '<div class="player-tag">' + dotHtml(game.player.color) + escapeHtml(game.player.name) + '</div>' +
      '<div class="num">' + score + ' / ' + total + '</div>' +
      '<div class="verdict">' + iconSvg(verdictIcon) + t(state.lang, verdictKey) + '</div>' +
    '</div>' +
    '<div class="lb-list">' + leaderboardRowsHtml(game.player.id) + '</div>' +
    '<div class="recap">' + rows + '</div>' +
    '<div class="btn-row">' +
      '<button class="ghost-btn" id="retryBtn" type="button">' + t(state.lang, "retryBtn") + '</button>' +
      '<button class="primary-btn" id="setupBtn" type="button">' + t(state.lang, "setupBtn") + '</button>' +
    '</div>';

  document.getElementById("retryBtn").addEventListener("click", () => {
    ensureAudio();
    startGame();
  });
  document.getElementById("setupBtn").addEventListener("click", renderSetup);
}
