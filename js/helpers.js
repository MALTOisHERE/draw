// Small stateless/presentational utilities shared across screens.

import { t } from "./i18n.js";
import { state } from "./state.js";

export function iconSvg(name){
  return '<svg class="icon" aria-hidden="true"><use href="#icon-' + name + '"></use></svg>';
}

export function escapeHtml(s){
  const d = document.createElement("div");
  d.textContent = s == null ? "" : String(s);
  return d.innerHTML;
}

export function dotHtml(color){
  return '<span class="dot" style="background:' + color + '"></span>';
}

export function hexToRgb(hex){
  hex = hex.replace("#", "");
  return [parseInt(hex.substr(0, 2), 16), parseInt(hex.substr(2, 2), 16), parseInt(hex.substr(4, 2), 16)];
}

export function textColorFor(hex){
  const c = hexToRgb(hex);
  const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  return lum > 150 ? "#1f2a24" : "#ffffff";
}

export function hexToRgba(hex, alpha){
  const c = hexToRgb(hex);
  return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + alpha + ")";
}

export function clamp(v, lo, hi){
  return Math.max(lo, Math.min(hi, v));
}

export function shuffled(arr){
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

export function randomBetween(min, max){
  if (max < min){ const tmp = min; min = max; max = tmp; }
  const v = min + Math.random() * (max - min);
  return Math.round(v * 10) / 10;
}

export function formatSecs(s){
  const r = Math.round(Math.max(0, s) * 10) / 10;
  return (Number.isInteger(r) ? r : r.toFixed(1)) + " " + t(state.lang, "secUnit");
}

// requestAnimationFrame based countdown, pausable/resumable.
export function Countdown(totalMs, opts){
  this.total = totalMs;
  this.remaining = totalMs;
  this.onTick = opts.onTick || function(){};
  this.onDone = opts.onDone || function(){};
  this.onSecond = opts.onSecond || null;
  this.running = false;
  this._raf = null;
  this._lastSecond = Math.ceil(totalMs / 1000);
}
Countdown.prototype._frame = function(now){
  if (!this.running) return;
  const elapsed = now - this._start;
  this.remaining = Math.max(0, this.total - elapsed);
  this.onTick(this.remaining, this.total);
  const sec = Math.ceil(this.remaining / 1000);
  if (sec !== this._lastSecond){
    this._lastSecond = sec;
    if (this.onSecond) this.onSecond(sec);
  }
  if (this.remaining <= 0){
    this.running = false;
    this.onDone();
    return;
  }
  const self = this;
  this._raf = requestAnimationFrame(t => self._frame(t));
};
Countdown.prototype.start = function(){
  this.running = true;
  this._start = performance.now() - (this.total - this.remaining);
  const self = this;
  this._raf = requestAnimationFrame(t => self._frame(t));
};
Countdown.prototype.pause = function(){
  this.running = false;
  if (this._raf) cancelAnimationFrame(this._raf);
};
Countdown.prototype.resume = function(){ if (!this.running) this.start(); };
Countdown.prototype.stop = function(){
  this.running = false;
  if (this._raf) cancelAnimationFrame(this._raf);
};

export const RING_R = 100;
export const RING_C = 2 * Math.PI * RING_R;

export function ringSvg(){
  return '<svg viewBox="0 0 220 220">' +
    '<circle class="ring-track" cx="110" cy="110" r="' + RING_R + '"></circle>' +
    '<circle class="ring-bar" cx="110" cy="110" r="' + RING_R + '" stroke-dasharray="' + RING_C + '" stroke-dashoffset="0"></circle>' +
    '</svg>';
}

export function setRing(el, fraction, urgent){
  const bar = el.querySelector(".ring-bar");
  bar.style.strokeDashoffset = String(RING_C * (1 - fraction));
  bar.classList.toggle("urgent", !!urgent);
}
