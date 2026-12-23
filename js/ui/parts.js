// Small HTML building blocks shared by every view.
import IMAGES, { BLEED } from '../data/images.js';
import { tierOf, NON_FOOD } from '../core/nutrition.js';
import { isAvailable, BREAKFAST } from '../core/availability.js';
import { state, t, fmt, fmtInt, nameOf, chainOf } from '../state.js';
import { userData } from '../store.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICON = {
  heart: svg('<path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.6 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  minus: svg('<path d="M5 12h14"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  grid: svg('<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'),
  list: svg('<rect x="4" y="5" width="16" height="5" rx="2"/><rect x="4" y="14" width="16" height="5" rx="2"/>'),
  bag: svg('<path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'),
  menu: svg('<path d="M4 11h16a8 8 0 0 0-16 0zM3 14h18M5 17h14l-1 2H6z"/>'),
  more: svg('<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>'),
  check: svg('<path class="tick" d="M5 12.5L9.5 17L19 7"/>'),
  trophy: svg('<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.2 4.8 3.7 5M16 6h3.5c0 3-1.2 4.8-3.7 5M12 14v3M8.5 20h7M10 20c0-2 .5-3 2-3s2 1 2 3"/>'),
  leaf: svg('<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 14z"/><path d="M5 19c3-5 6-7.500 10-9.500"/>'),
  calc: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.500 7h7M8.500 11.500h.01M12 11.500h.01M15.500 11.500h.01M8.500 16h.01M12 16h.01M15.500 16h.01"/>'),
  swap: svg('<path d="M4 8h15M15.500 4.500L19 8l-3.500 3.500M20 16H5M8.500 12.500L5 16l3.500 3.500"/>'),
  doc: svg('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'),
  target: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2"/>'),
  scale: svg('<path d="M12 4v16M7 20h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0L5 7zM19 7l-3 6a3 3 0 0 0 6 0l-3-6z"/>'),
  chev: svg('<path d="M9 6l6 6-6 6"/>'),
  down: svg('<path d="M6 9l6 6 6-6"/>'),
  shuffle: svg('<path d="M4 7h3c5 0 5 10 10 10h3M4 17h3c2 0 3-1.5 4-3.5M13 9.5c1-2 2-2.5 4-2.5h3M17 4l3 3-3 3M17 14l3 3-3 3"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  share: svg('<path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/>'),
  receipt: svg('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
  chat: svg('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>'),
  save: svg('<path d="M6 4h9l3 3v13H6z"/><path d="M9 4v5h6M9 20v-6h6v6"/>'),
  star: svg('<path d="M12 4l2.5 5 5.5.8-4 3.9.9 5.5L12 16.6 7.1 19.2l.9-5.5-4-3.9L9.5 9z"/>'),
  user: svg('<circle cx="12" cy="9" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>'),
  palette: svg('<path d="M12 4a8 8 0 1 0 0 16c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 14 15 14h2a3 3 0 0 0 3-3c0-4-3.6-7-8-7z"/><circle cx="8" cy="11" r="1"/><circle cx="11" cy="8" r="1"/><circle cx="15" cy="8.5" r="1"/>'),
  bolt: svg('<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'),
  tools: svg('<path d="M14 6a4 4 0 0 0 5 5l-8 8a2 2 0 0 1-3-3z"/>'),
  cog: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'),
  help: svg('<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5a2.5 2.5 0 0 1 5 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>'),
  cloud: svg('<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/><path d="M12 11v6M9.5 13.5L12 11l2.5 2.5"/>'),
  home: svg('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M12 8v6M9 11h6"/>'),
  shield: svg('<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>'),
  flag: svg('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'),
  clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>'),
  layers: svg('<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4"/>'),
};

// One drawn icon per kind of food, for items whose restaurant publishes no photo.
const FOOD = {
  burger: '<path d="M4 10.500h16a8 6.500 0 0 0-16 0zM3.500 14c1.700 1.600 2.900-1 4.300 0s2.700 1.300 4.200 0 2.700-1 4.200 0 2.600 1.600 4.300 0M5 17.500h14c0 1.700-1 2.500-2.500 2.500h-9C6 20 5 19.200 5 17.500z"/>',
  chicken: '<path d="M13.500 4.500c3.500-1.500 7 2 5.500 5.700-1.300 3.300-4.700 5.300-8 4.300-1.500-.5-2.300-1.700-2.300-3.300 0-2.800 2-5.500 4.800-6.700zM9.700 14.200l-3.200 3.200M6.500 17.400a1.700 1.700 0 1 0-2 2 1.700 1.700 0 1 0 2.600-1.400"/>',
  wrap: '<path d="M8 4.500c2-1.500 6-1.500 8 0l1.500 5-3.500 10.500h-4L6.500 9.500zM6.500 9.500l11 4M8 4.500c1.500 1.500 6 1.500 8 0"/>',
  leaf: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 14zM5 19c3-5 6-7.500 10-9.500"/>',
  wheat: '<path d="M12 21V8M12 8c-2-1.300-2-3.500 0-5 2 1.500 2 3.700 0 5zM12 13c-3 0-4.500-1.500-4.500-4C10.500 9 12 10.500 12 13zM12 13c3 0 4.500-1.500 4.500-4C13.500 9 12 10.500 12 13zM12 18c-3 0-4.500-1.500-4.500-4 3 0 4.500 1.500 4.500 4zM12 18c3 0 4.500-1.500 4.500-4-3 0-4.500 1.500-4.500 4z"/>',
  fries: '<path d="M6 10h12l-1.500 11h-9zM8 10V4.500h2.500V10M10.500 10V3h3v7M13.500 10V5H16v5"/>',
  salad: '<path d="M3.500 12h17c0 5-3.500 8-8.500 8s-8.500-3-8.500-8zM6 12c-.5-3 1.500-5 4-4.500C11 5 15 5 15.500 8c2-.3 3.300 1.500 2.500 4"/>',
  soup: '<path d="M3.500 12h17c0 5-3.500 8-8.500 8s-8.500-3-8.500-8zM9 9c-1.500-1.500 1.500-2.500 0-4.500M14 9c-1.500-1.500 1.500-2.500 0-4.500"/>',
  dessert: '<path d="M7.500 11h9L12 21.500zM7.500 11a4.500 4.500 0 1 1 9 0"/>',
  hot: '<path d="M5 9h11v6.500a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h1.500a2.500 2.500 0 0 1 0 5H16M8.500 6V4M12.500 6V4"/>',
  cold: '<path d="M6.500 8h11l-1.300 13H7.800zM5.500 8h13M12 8l1.500-5H16"/>',
  sauce: '<path d="M7 10h10v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM8.500 10V7h7v3M10.500 7l1.500-4 1.500 4M7 14h10"/>',
  pizza: '<path d="M4 6.500c5-3 11-3 16 0L12 21zM5.500 9c4-2 9-2 13 0M10.500 12.500h.01M13.500 11.500h.01M12 16h.01"/>',
  taco: '<path d="M3 17.500a9 9 0 0 1 18 0zM5 11c.5-2 2-1.500 2.500-3 1.500.8 2.500-1.500 4.500-1.500s3 2.300 4.500 1.500c.5 1.500 2 1 2.500 3M9.500 14h.01M14 13h.01"/>',
  bread: '<path d="M4.500 15.500C3 12 8 5.500 14 4.500c4.500-.7 6.500 3 4.500 6.500-3 5-11 9-14 4.500zM9 9.500l2 2.500M13 7l2 2.500"/>',
  kids: '<path d="M5 9h14l-1 12H6zM8.500 9a3.500 4.500 0 0 1 7 0M9.500 14h.01M14.500 14h.01M9.500 17c1.500 1.300 3.500 1.300 5 0"/>',
  extra: '<path d="M12 5v14M5 12h14"/>',
  star: '<path d="M12 4l2.500 5 5.500.8-4 3.900.9 5.500-4.900-2.600-4.900 2.600.9-5.500-4-3.900L9.500 9z"/>',
};
const CAT_FOOD = {
  burgers: 'burger', chicken: 'chicken', wraps: 'wrap', veggie: 'leaf', glutenfree: 'wheat', breakfast: 'hot', sides: 'fries', salads: 'salad',
  soups: 'soup', desserts: 'dessert', hotdrinks: 'hot', colddrinks: 'cold', sauces: 'sauce', kids: 'kids', pizza: 'pizza', pasta: 'salad',
  tacos: 'taco', burritos: 'wrap', quesadillas: 'pizza', nachos: 'pizza', sandwiches: 'bread', bakery: 'bread', toasts: 'bread', extras: 'extra', custom: 'star',
};
export const foodIcon = (cat) => svg(FOOD[CAT_FOOD[cat]] || FOOD.burger);

// Product photo, or a drawn placeholder (the food icon on a soft disc) when the chain publishes none.
export function visual(it, cls) {
  const src = IMAGES[it.key];
  if (src) return `<img class="${cls}-img${BLEED.has(src) ? ' bleed' : ''}" src="${src}" alt="" loading="lazy" decoding="async">`;
  return `<span class="${cls} ph" aria-hidden="true" title="${esc(t('noPhoto'))}"><span>${foodIcon(it.cat)}</span></span>`;
}

export function macroBar(it) {
  const pk = it.p * 4, fk = it.f * 9, ck = it.c * 4, tot = pk + fk + ck || 1;
  return `<div class="mbar" aria-hidden="true"><i class="mp" style="width:${(pk / tot) * 100}%"></i><i class="mf" style="width:${(fk / tot) * 100}%"></i><i class="mc" style="width:${(ck / tot) * 100}%"></i></div>`;
}

// `filter`: render as a button that filters the list to this grade (cards and rows in the list).
export function tierStamp(it, cls = '', filter = false) {
  const tr = tierOf(it);
  if (!tr) return '';
  const label = esc(t('tierTier', { t: tr }) + ' · ' + t('tier_' + tr));
  return filter
    ? `<button type="button" class="stamp stamp-${tr} ${cls}" data-tier="${tr}" data-from-stamp title="${label}" aria-label="${esc(t('tierFilterLabel', { t: tr }))}">${tr}</button>`
    : `<span class="stamp stamp-${tr} ${cls}" title="${label}">${tr}</span>`;
}

export function macroChips(it) {
  return `<div class="mchips"><span><i class="dot mp"></i>${t('P')} ${fmt(it.p)}g</span><span><i class="dot mf"></i>${t('F')} ${fmt(it.f)}g</span><span><i class="dot mc"></i>${t('C')} ${fmt(it.c)}g</span></div>`;
}

export function badges(it) {
  const b = [];
  if (it.breakfastOnly) b.push(`<span class="badge badge-b">${ICON.clock}${BREAKFAST.start}–${BREAKFAST.end}</span>`);
  if (it.p >= 25) b.push(`<span class="badge badge-p">${t('proteinBadge', { n: 25 })}</span>`);
  if (it.kcal <= 350 && !NON_FOOD.has(it.cat) && it.cat !== 'desserts' && it.kcal >= 100) b.push(`<span class="badge badge-l">${t('lowCal')}</span>`);
  return b.join('');
}

const offClass = (it) => (isAvailable(it, state.now) ? '' : ' off');

function favButton(it) {
  if (it.custom) return '';
  const fav = userData.isFav(it.key);
  return `<button class="fav ${fav ? 'on' : ''}" data-fav="${it.key}" type="button" aria-label="${esc(fav ? t('unfavourite') : t('favourite'))}" aria-pressed="${fav}">${ICON.heart}</button>`;
}

const padQty = (key) => userData.pad().find((m) => m.key === key)?.qty || 0;

// What the add button shows: + → a tick once the item is in the meal → how many, from two up.
const addFace = (n) => (n > 1 ? `<b>${n}</b>` : n ? ICON.check : ICON.plus);
const addLabel = (n) => (n ? t('addAnother', { n }) : t('addToMeal'));
export function addButton(key) {
  const n = padQty(key);
  return `<button class="add${n ? ' on' : ''}" data-add="${esc(key)}" data-n="${n}" type="button" aria-label="${esc(addLabel(n))}">${addFace(n)}</button>`;
}

// Updates the add buttons already on screen after the meal changes, without rebuilding the list.
export function syncAddButtons() {
  for (const b of document.querySelectorAll('.add[data-n]')) {
    const n = padQty(b.dataset.add), was = +b.dataset.n;
    if (n === was) continue;
    b.dataset.n = n;
    b.classList.toggle('on', n > 0);
    b.classList.toggle('morph', n === 1 && was === 0);
    b.setAttribute('aria-label', addLabel(n));
    b.innerHTML = addFace(n);
  }
}

export const disc = (kcal) => `<span class="disc"><b>${fmtInt(kcal)}</b><small>kcal</small></span>`;
const macroLine = (it) => `<p class="macro"><strong>${fmt(it.p)} g</strong> ${esc(t('protein').toLowerCase())}</p>`;
const minorLine = (it) => `<p class="minor">${esc(t('fat'))}&nbsp;${fmt(it.f)}&nbsp;· ${esc(t('carbs'))}&nbsp;${fmt(it.c)}</p>`;
const itemLabel = (it) => `${esc(nameOf(it))}, ${it.kcal} kcal`;
const breakfastBadge = (it) => (it.breakfastOnly ? `<span class="badge badge-b">${ICON.clock}${BREAKFAST.start}–${BREAKFAST.end}</span>` : '');

export function card(it, opts = {}) {
  return `<article class="card${offClass(it)}" data-key="${it.key}" tabindex="0" role="button" aria-label="${itemLabel(it)}">
    <div class="card-top">
      ${visual(it, 'food')}
      ${favButton(it)}
      ${disc(it.kcal)}
      ${breakfastBadge(it)}
    </div>
    <div class="card-body">
      <h3>${esc(nameOf(it))}</h3>
      ${opts.showChain ? `<p class="chain">${esc(chainOf(it).name)}</p>` : ''}
      <div class="card-nums">${macroLine(it)}${tierStamp(it, '', true)}</div>
      ${minorLine(it)}
    </div>
    ${addButton(it.key)}
  </article>`;
}

export function row(it, opts = {}) {
  return `<article class="row${offClass(it)}" data-key="${it.key}" tabindex="0" role="button" aria-label="${itemLabel(it)}">
    <span class="row-thumb">${visual(it, 'thumb')}</span>
    <div class="row-main">
      <h3>${esc(nameOf(it))}</h3>
      ${opts.showChain ? `<p class="chain">${esc(chainOf(it).name)}</p>` : ''}
      <div class="card-nums">${macroLine(it)}${tierStamp(it, '', true)}${breakfastBadge(it)}</div>
    </div>
    ${disc(it.kcal)}
    ${favButton(it)}
    ${addButton(it.key)}
  </article>`;
}

export function sheetHead(title, sub = '') {
  return `<div class="sheet-head"><div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div><button type="button" class="icon-round" data-close aria-label="${esc(t('close'))}">${ICON.close}</button></div>`;
}

export const countLabel = (n) => (n === 1 ? t('oneItem') : t('nItems', { n: fmtInt(n) }));

export function stepper(attr, key, qty) {
  return `<span class="qty"><button type="button" ${attr}="${esc(key)}" data-d="-1" aria-label="${esc(t('less'))}">${ICON.minus}</button><b>${qty}</b><button type="button" ${attr}="${esc(key)}" data-d="1" aria-label="${esc(t('more'))}">${ICON.plus}</button></span>`;
}

let toastTimer;
export function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t('copied'));
  } catch {
    toast(t('copyFailed'));
  }
}
