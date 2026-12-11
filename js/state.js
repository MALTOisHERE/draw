// Persisted game state: players, round settings, language and toggles.
// Everything lives in localStorage only — there is no server, so each
// visitor's browser already has a fully private, isolated copy of this
// state the moment they load the page. No session/UUID scheme is needed.

import { t } from "./i18n.js";

export const PALETTE = [
  "#3a7ca5","#2f9e6e","#c2574b","#7c5ea3","#c98a2c","#4a908f",
  "#a85c8a","#6b6b6b","#4c6fd1","#9ca53a","#5a3f8a","#b5537a"
];

const STORAGE_KEY = "drawRemember.state";

export function makePlayer(i, lang){
  return {
    id: "p" + Date.now() + "_" + i + "_" + Math.floor(Math.random() * 1000),
    name: t(lang, "defaultPlayerName") + " " + (i + 1),
    color: PALETTE[i % PALETTE.length],
    total: 0,
    rounds: 0
  };
}

export const state = {
  lang: "ar",
  players: [makePlayer(0, "ar"), makePlayer(1, "ar")],
  roundLength: 16,
  mode: "sequential",
  timingMode: "fixed",
  perItemFixed: 5,
  perItemMin: 2,
  perItemMax: 8,
  studySecs: 30,
  drawMins: 2,
  shuffle: true,
  sound: true,
  voice: false,
  judgeMode: false,
  currentPlayerId: null
};

export function loadState(){
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved){
      for (const k in state) if (k in saved && k !== "players") state[k] = saved[k];
      if (Array.isArray(saved.players) && saved.players.length) state.players = saved.players;
    }
  } catch (e) {}

  state.players.forEach(p => {
    if (typeof p.total !== "number") p.total = 0;
    if (typeof p.rounds !== "number") p.rounds = 0;
  });
  if (!state.players.some(p => p.id === state.currentPlayerId)){
    state.currentPlayerId = state.players[0].id;
  }
}

export function saveState(){
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}
