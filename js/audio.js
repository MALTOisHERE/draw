// Tiny Web Audio beep engine for timer cues, independent from word narration.

import { state } from "./state.js";

let audioCtx = null;

export function ensureAudio(){
  if (!state.sound) return null;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  } catch (e) {
    return null;
  }
}

export function beep(freq, durMs, gainVal){
  if (!state.sound) return;
  const ctx = audioCtx;
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.value = 0;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime;
    gain.gain.linearRampToValueAtTime(gainVal || 0.08, t + 0.02);
    gain.gain.linearRampToValueAtTime(0, t + durMs / 1000);
    osc.start(t);
    osc.stop(t + durMs / 1000 + 0.02);
  } catch (e) {}
}
