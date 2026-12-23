// The meal bar at the thumb (phones and tablets): running total and the way to the order script.
// On wide screens the meal panel is always open instead, so the bar stays hidden.
import { totals } from '../core/nutrition.js';
import { state, t, fmt, fmtInt, padEntries } from '../state.js';
import { $, esc, countLabel, disc } from './parts.js';
import { padCount } from './pad.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 1280px)');
let shown = 0; // calories currently printed on the bar

export function renderMealBar() {
  const bar = $('#mealBar');
  const n = padCount();
  bar.hidden = !n || wide.matches;
  document.body.classList.toggle('has-meal', !bar.hidden);
  const tt = totals(padEntries());
  const sig = [n, tt.kcal, tt.p, state.lang].join('|');
  if (bar.dataset.sig === sig) return;
  bar.dataset.sig = sig;
  bar.innerHTML = `<button type="button" class="mb-main" data-open="meal" aria-label="${esc(t('yourMeal'))}: ${fmtInt(tt.kcal)} kcal, ${esc(countLabel(n))}">
      <b><span class="mb-kcal">${fmtInt(tt.kcal)}</span> kcal</b><small>${esc(countLabel(n))} · ${fmt(tt.p)} g ${esc(t('protein').toLowerCase())}</small></button>
    <button type="button" class="btn act" data-open="howto">${esc(t('order'))}</button>`;
  countUp(bar.querySelector('.mb-kcal'), shown, tt.kcal);
  shown = tt.kcal;
}

function countUp(el, from, to) {
  if (calm.matches || from === to || !from) return;
  const start = performance.now() + 260; // when the flying disc lands
  const step = (now) => {
    const k = Math.min(1, Math.max(0, (now - start) / 260));
    el.textContent = fmtInt(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// The calorie disc drops from the item into the meal's total.
export function flyToMeal(from, kcal) {
  const goal = (wide.matches ? $('#padPanel .mt-row') : $('#mealBar'))?.getBoundingClientRect();
  if (calm.matches || !from || !goal?.width || !from.width) return;
  const el = document.createElement('div');
  el.className = 'fly';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = disc(kcal);
  Object.assign(el.style, { left: `${from.left}px`, top: `${from.top}px` });
  document.body.append(el);
  const dx = goal.left + 34 - from.left - from.width / 2;
  const dy = Math.min(goal.top + goal.height / 2, innerHeight) - from.top - from.height / 2;
  el.animate([
    { transform: 'none', easing: 'cubic-bezier(.3, 0, .6, 1)' },
    { transform: `translate(${dx * 0.35}px, ${dy * 0.3 - 40}px) scale(1.08)`, offset: 0.4, easing: 'cubic-bezier(.4, 0, .8, .6)' },
    { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: 0.9 },
  ], { duration: 420 }).finished.finally(() => el.remove());
}
