import { CHAINS, CHAIN, ITEMS } from './data/index.js';
import { TIERS, density, tierOf } from './core/nutrition.js';
import { isAvailable, isBreakfastTime, BREAKFAST } from './core/availability.js';
import { decodeMeal } from './core/share.js';
import { buildMeal } from './core/matcher.js';
import { tdee } from './core/tdee.js';
import { userData, local } from './store.js';
import {
  state, t, setLang, SORTS, SKINS, hashChain, getItem, nameOf, catName, fmtInt, fmtDate, ALL_ITEMS, isAll, norm,
} from './state.js';
import { $, esc, ICON, card, row, toast, countLabel, syncAddButtons } from './ui/parts.js';
import { renderMealBar, flyToMeal } from './ui/mealbar.js';
import { padSheets, padActions, padForms, padPanel, padCount, addToPad } from './ui/pad.js';
import { collectionSheets, collectionActions, collectionForms, editorInput, editorQty } from './ui/collections.js';
import { browseSheets } from './ui/sheets.js';
import { moreSheet } from './ui/more.js';
import { reportSheet, submitReport, reportReset, reportInput, reportActions } from './ui/report.js';
import { startTour, maybeStartTour } from './ui/tour.js';
import { initSync, signIn, signOut, syncNow } from './sync.js';
import { initPwa, pwa } from './pwa.js';

// ---------- browsing ----------
// Add-ons and near-zero-calorie items say little about protein density, so they go last.
const sinks = (it) => (!tierOf(it) || it.cat === 'extras' ? 1 : 0);
const SORT_FN = {
  kcal: (a, b) => a.kcal - b.kcal,
  protein: (a, b) => b.p - a.p,
  density: (a, b) => sinks(a) - sinks(b) || density(b) - density(a) || b.p - a.p,
  fat: (a, b) => a.f - b.f,
  carbs: (a, b) => a.c - b.c,
  sugar: (a, b) => a.sug - b.sug,
  salt: (a, b) => a.salt - b.salt,
  az: (a, b) => nameOf(a).localeCompare(nameOf(b), state.lang),
};

const chainItems = () => (isAll() ? ALL_ITEMS : CHAIN[state.chain].items);

function visibleItems() {
  const q = norm(state.q.trim());
  let list = chainItems();
  if (state.cat !== 'all') list = list.filter((it) => it.cat === state.cat);
  if (q) list = list.filter((it) => norm(it.pt + ' ' + (it.en || '') + (isAll() ? ' ' + CHAIN[it.chain].name : '')).includes(q));
  if (state.tiers.size) list = list.filter((it) => state.tiers.has(tierOf(it)));
  return [...list].sort(SORT_FN[state.sort]);
}

function categories() {
  const counts = new Map();
  for (const it of chainItems()) counts.set(it.cat, (counts.get(it.cat) || 0) + 1);
  return [...counts.entries()];
}

function selectChain(id) {
  state.chain = CHAIN[id] ? id : 'all';
  state.cat = 'all';
  state.matchResult = null;
  // "/" is the all-restaurants home; a chain gets a shareable hash (#kfc).
  history.replaceState(null, '', location.pathname + location.search + (isAll() ? '' : '#' + state.chain));
}

// ---------- chrome ----------
function applySkin() {
  document.documentElement.dataset.skin = state.skin;
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--board').trim();
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#0967c9');
}

// Keeps the chosen button of a sideways-scrolling bar in view.
function reveal(bar) {
  const on = bar?.querySelector('.on');
  if (!on) return;
  const b = bar.getBoundingClientRect(), o = on.getBoundingClientRect();
  if (o.right > b.right - 12 || o.left < b.left + 12) bar.scrollLeft += o.left - b.left - (b.width - o.width) / 2;
}

function renderChains() {
  const el = $('#chains');
  const scroll = el.scrollLeft;
  el.setAttribute('aria-label', t('restaurant'));
  el.innerHTML = [{ id: 'all', name: t('all') }, ...CHAINS].map((c) => {
    const on = c.id === state.chain;
    return `<button type="button" data-chain="${c.id}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(c.name)}</button>`;
  }).join('');
  el.scrollLeft = scroll;
  reveal(el);
}

const topButton = (id, icon, label, n) => { $(id).innerHTML = `${icon}<span>${esc(label)}</span>${n ? `<em>${n}</em>` : ''}`; };

function renderChrome() {
  document.documentElement.lang = state.lang === 'pt' ? 'pt-PT' : 'en';
  const c = isAll() ? null : CHAIN[state.chain];
  document.title = c ? `${c.name} · Macro Meals` : 'Macro Meals';
  for (const b of $('#langSwitch').children) {
    b.classList.toggle('on', b.dataset.lang === state.lang);
    b.setAttribute('aria-pressed', b.dataset.lang === state.lang);
  }
  $('#langSwitch').setAttribute('aria-label', t('language'));
  const searching = state.searchOpen || !!state.q;
  $('#hero').classList.toggle('searching', searching);
  $('#searchIcon').innerHTML = ICON.search;
  const q = $('#q');
  q.placeholder = isAll() ? t('searchAll') : t('searchIn', { chain: c.name });
  q.setAttribute('aria-label', q.placeholder);
  if (q.value !== state.q) q.value = state.q;
  $('#btnSearch').innerHTML = searching ? ICON.close : ICON.search;
  $('#btnSearch').setAttribute('aria-label', searching ? t('closeSearch') : t('search'));
  $('#btnSearch').setAttribute('aria-expanded', searching);
  $('#padPanel').setAttribute('aria-label', t('yourMeal'));
  const favN = userData.favKeys().length;
  topButton('#btnMatcherTop', ICON.target, t('nav_match'));
  topButton('#btnCompareTop', ICON.scale, t('addToCompare'), state.compare.length);
  topButton('#btnFavsTop', ICON.heart, t('nav_favs'), favN);
  topButton('#btnMoreTop', ICON.more, t('nav_more'));
  const active = state.sheet || 'browse';
  $('#bottomNav').setAttribute('aria-label', 'Macro Meals');
  $('#bottomNav').innerHTML = [
    ['browse', ICON.menu, t('nav_browse')],
    ['favs', ICON.heart, t('nav_favs'), favN],
    ['matcher', ICON.target, t('nav_match')],
    ['more', ICON.more, t('nav_more')],
  ].map(([id, ic, label, k]) => `<button type="button" data-open="${id}" class="${active === id ? 'on' : ''}" ${active === id ? 'aria-current="page"' : ''}>${ic}<span>${label}</span>${k ? `<em>${k}</em>` : ''}</button>`).join('');
  $('#footer').innerHTML = `<p>${esc(t('footerMade'))} ${esc(t('aboutUnofficial'))}</p>
    <p><button type="button" class="link" data-open="about">${esc(t('tool_about'))}</button> · <button type="button" class="link" data-open="report">${esc(t('reportTitle'))}</button></p>`;
  renderMealBar();
}

// Categories: a side list on wide screens; phones use the select in the filter row.
function renderSidebar() {
  $('#sidebar').innerHTML = `<h2>${esc(t('categories'))}</h2>
    <div class="cats">${[['all', chainItems().length], ...categories()].map(([k, n]) => `<button type="button" class="${state.cat === k ? 'on' : ''}" data-cat="${k}" aria-pressed="${state.cat === k}"><span>${esc(k === 'all' ? t('all') : catName(k))}</span><small>${n}</small></button>`).join('')}</div>`;
}

function breakfastNotice() {
  const show = state.chain === 'mcdonalds' || (state.cat === 'breakfast' && isAll());
  if (!show) return '';
  const on = isBreakfastTime(state.now);
  return `<p class="notice ${on ? 'on' : ''}" role="status">${ICON.clock}<span>${esc(t('breakfastNote', { start: BREAKFAST.start, end: BREAKFAST.end }))} <b>${esc(on ? t('breakfastNow') : t('breakfastLater'))}</b></span></p>`;
}

// The list is built a page at a time: 600 cards at once made every re-render slow on phones.
const PAGE = 48;
let limit = PAGE, listSig = '', list = [];
const tile = (it) => (state.view === 'grid' ? card(it, { showChain: isAll() }) : row(it, { showChain: isAll() }));
const nearEnd = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) showMore(); }, { rootMargin: '900px' });

function showMore() {
  const more = $('.show-more');
  if (!more) return;
  $('.grid, .rows').insertAdjacentHTML('beforeend', list.slice(limit, limit + PAGE).map(tile).join(''));
  limit += PAGE;
  nearEnd.disconnect();
  if (limit >= list.length) more.remove();
  else nearEnd.observe(more); // observing again re-checks a button that is still in range
}

function filterRow() {
  const picked = TIERS.map((x) => x.t).filter((x) => state.tiers.has(x));
  const other = state.view === 'grid' ? 'list' : 'grid';
  return `<div class="filters">
      <label class="pick pick-cat"><span class="sr">${esc(t('categories'))}</span><select id="catSel">
        <option value="all">${esc(t('allCategories'))}</option>
        ${categories().map(([k, n]) => `<option value="${k}" ${state.cat === k ? 'selected' : ''}>${esc(catName(k))} (${n})</option>`).join('')}</select>${ICON.down}</label>
      <label class="pick"><span class="sr">${esc(t('sortBy'))}</span><select id="sortSel">
        ${SORTS.map((s) => `<option value="${s}" ${state.sort === s ? 'selected' : ''}>${esc(t('sort_' + s))}</option>`).join('')}</select>${ICON.down}</label>
      <button type="button" class="pick pick-tier${picked.length ? ' on' : ''}" data-open="tiers">${esc(picked.length ? picked.join(' ') : t('tiers'))}</button>
      <div class="tiers" role="group" aria-label="${esc(t('tiers'))}">
        ${TIERS.map((x) => `<button type="button" class="stamp stamp-${x.t} ${state.tiers.has(x.t) ? 'on' : ''}" data-tier="${x.t}" aria-pressed="${state.tiers.has(x.t)}" title="${esc(t('tier_' + x.t))}">${x.t}</button>`).join('')}
        <button type="button" class="info" data-open="tiers" aria-label="${esc(t('tiersWhat'))}">${ICON.help}</button>
      </div>
      <button type="button" class="pick view-btn" data-view="${other}" aria-label="${esc(t(other + 'View'))}">${ICON[other]}</button>
    </div>`;
}

function renderMain() {
  list = visibleItems();
  const sig = [state.chain, state.cat, state.q, [...state.tiers], state.sort, state.view].join('|');
  if (sig !== listSig) { listSig = sig; limit = PAGE; }
  const focused = $('#main').contains(document.activeElement) ? document.activeElement.id : '';
  const c = isAll() ? null : CHAIN[state.chain];
  $('#main').innerHTML = `
    <h1 class="board-title">${esc(c ? c.name : t('allRestaurants'))} <small>${countLabel(chainItems().length)}</small></h1>
    ${filterRow()}
    ${breakfastNotice()}
    ${list.length && (state.q.trim() || state.tiers.size || state.cat !== 'all') ? `<p class="found" role="status">${esc(countLabel(list.length))}<button type="button" class="link" data-clear-filters>${esc(t('clearFilters'))}</button></p>` : ''}
    ${list.length
      ? `<div class="${state.view === 'grid' ? 'grid' : 'rows'}">${list.slice(0, limit).map(tile).join('')}</div>
        ${list.length > limit ? `<button type="button" class="btn wide show-more" data-show-more>${esc(t('showMore'))}</button>` : ''}`
      : `<div class="empty"><p>${esc(t('noMatches'))}</p><button type="button" class="btn" data-clear-filters>${esc(t('clearFilters'))}</button></div>`}
    <div class="legend">
      <p>${esc(t('legend'))}</p>
      <p class="src">${c
        ? `${esc(t('figuresFrom', { src: c.sourceName[state.lang], date: fmtDate(c.checked) }))} <a href="${c.sourceUrl}" target="_blank" rel="noopener">${esc(t('viewSource'))}</a>`
        : `${esc(t('figuresAll'))} <button type="button" class="link" data-open="about">${esc(t('tool_about'))}</button>`}</p>
    </div>`;
  nearEnd.disconnect();
  const more = $('.show-more');
  if (more) nearEnd.observe(more);
  if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
}

const wide = matchMedia('(min-width: 1280px)');
function renderPadPanel() {
  const el = $('#padPanel');
  if (!wide.matches) { el.innerHTML = ''; return; }
  el.innerHTML = padPanel();
}

function render() {
  applySkin();
  renderChrome();
  renderChains();
  renderSidebar();
  renderMain();
  renderPadPanel();
  if (state.sheet) renderSheet();
}

// ---------- sheets ----------
function openSheet(name, arg = null) {
  if (name === 'browse') { closeSheet(); return; }
  if (name === 'meal' && wide.matches && !state.sheet) { $('#padPanel')?.scrollIntoView({ behavior: 'smooth' }); return; }
  if (name === 'report') reportReset();
  if (name !== 'editor') state.editor = null;
  state.sheet = name;
  state.sheetArg = arg;
  renderSheet(true);
  const bd = $('#sheetBackdrop');
  bd.hidden = false;
  requestAnimationFrame(() => bd.classList.add('open'));
  document.body.classList.add('locked');
  renderChrome();
}

function closeSheet() {
  state.sheet = null;
  state.editor = null;
  state.customEdit = null;
  const bd = $('#sheetBackdrop');
  bd.classList.remove('open');
  document.body.classList.remove('locked');
  setTimeout(() => { if (!state.sheet) bd.hidden = true; }, 200);
  renderChrome();
}

const SHEETS = {
  ...padSheets,
  ...collectionSheets,
  ...browseSheets,
  more: moreSheet,
  report: reportSheet,
};

// Re-render the open sheet, keeping scroll position and the focused field.
function renderSheet(fresh = false) {
  const fn = SHEETS[state.sheet];
  if (!fn) return;
  const el = $('#sheet');
  const body = el.querySelector('.sheet-body');
  const scroll = fresh ? 0 : body?.scrollTop || 0;
  const active = !fresh && el.contains(document.activeElement) ? document.activeElement : null;
  const focusSel = active?.id ? '#' + active.id : active?.name ? `[name="${active.name}"]` : null;
  const caret = active && 'selectionStart' in active ? active.selectionStart : null;
  el.className = 'sheet sheet-' + state.sheet;
  el.innerHTML = fn(state.sheetArg);
  el.setAttribute('aria-label', el.querySelector('h2')?.textContent || '');
  const nb = el.querySelector('.sheet-body');
  if (nb) nb.scrollTop = scroll;
  if (focusSel) {
    const f = el.querySelector(focusSel);
    if (f) { f.focus(); if (caret != null && f.setSelectionRange) try { f.setSelectionRange(caret, caret); } catch { /* not a text field */ } }
  }
  if (state.sheet === 'tdee') updateTdee();
  reveal(el.querySelector('.more-nav'));
}

const refresh = () => { renderChrome(); syncAddButtons(); renderPadPanel(); if (state.sheet) renderSheet(); };
const ctx = { openSheet, closeSheet, render, refresh };

// ---------- matcher ----------
function runMatcher(form, reshuffle = false) {
  const fd = new FormData(form);
  const prefs = { chain: fd.get('chain'), kcal: +fd.get('kcal') || 700, protein: +fd.get('protein') || 0, max: +fd.get('max') || 3, desserts: !!fd.get('desserts'), drinks: !!fd.get('drinks') };
  local.set('matcher', prefs);
  state.matchResult = buildMeal((CHAIN[prefs.chain] || CHAINS[0]).items, prefs, state.now, Math.random, reshuffle);
}

// ---------- TDEE ----------
function updateTdee() {
  const form = $('#tdeeForm');
  if (!form) return null;
  const fd = new FormData(form);
  const p = { sex: fd.get('sex'), age: +fd.get('age'), h: +fd.get('h'), w: +fd.get('w'), act: +fd.get('act'), goal: fd.get('goal') };
  local.set('tdee', p);
  const r = tdee(p);
  $('#tdeeResult').innerHTML = `<b>${esc(t('tdeeResult', { m: fmtInt(r.maintenance) }))}</b><span>${esc(t('tdeeTarget', { k: fmtInt(r.kcal), p: r.protein }))}</span>`;
  return { kcal: r.kcal, protein: r.protein };
}

// ---------- actions (data-act) and forms (data-form) ----------
const ACTIONS = {
  ...padActions,
  ...collectionActions,
  ...reportActions,
  search() {
    state.searchOpen = !(state.searchOpen || state.q);
    if (state.searchOpen) { renderChrome(); $('#q').focus(); return; }
    if (state.q) { state.q = ''; renderMain(); }
  },
  clearTarget() { userData.setPref('target', null); openSheet('meal'); },
  clearCompare() { state.compare = []; local.set('compare', state.compare); renderMain(); },
  shuffle() { runMatcher($('#matcherForm'), true); },
  addCombo() {
    for (const it of state.matchResult.combo) addToPad(it.key);
    toast(t('added'));
    openSheet('meal');
  },
  moreTab(tab) { state.moreTab = tab; },
  skin(s) {
    if (!SKINS.includes(s)) return;
    state.skin = s;
    userData.setPref('skin', s);
    applySkin();
  },
  view(v) { state.view = v; userData.setPref('view', v); renderMain(); },
  signIn() { signIn(); },
  allowDrive() { signIn(true); },
  // Retry after an error; if the sign-in has lapsed this switches to "Reconnect".
  syncRetry() { syncNow(); },
  signOut() { if (confirm(t('confirmSignOut'))) signOut(); },
  syncNow() { syncNow(); },
  async install() { await pwa.prompt(); },
  tour() { startTour(ctx); },
};

const FORMS = {
  ...padForms,
  ...collectionForms,
  target(form) {
    const fd = new FormData(form);
    const kcal = +fd.get('kcal'), protein = +fd.get('protein');
    if (!(kcal >= 800 && kcal <= 6000 && protein >= 0 && protein <= 400)) { form.reportValidity(); return; }
    userData.setPref('target', { kcal, protein });
    openSheet('meal');
  },
  tdee() {
    userData.setPref('target', updateTdee());
    openSheet('meal');
  },
  matcher(form) {
    runMatcher(form);
    renderSheet();
    $('#sheet .match, #sheet .empty-note')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  },
  report(form) { submitReport(form, () => renderSheet()); },
};

// ---------- events ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('button, [data-key], a');
  if (!el) {
    if (e.target === $('#sheetBackdrop')) closeSheet();
    return;
  }
  const d = el.dataset;
  if (d.act && ACTIONS[d.act]) {
    e.stopPropagation();
    Promise.resolve(ACTIONS[d.act](d.arg, ctx, el)).then(refresh);
    return;
  }
  if ('showMore' in d) { showMore(); return; }
  if (d.lang) { setLang(d.lang); userData.setPref('lang', d.lang); render(); return; }
  if (d.chain) { selectChain(d.chain); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (d.cat) { state.cat = d.cat; render(); return; }
  if (d.view) { state.view = d.view; userData.setPref('view', d.view); renderMain(); return; }
  if (d.tier) {
    // A grade badge inside a sheet just opens its item; in the list it filters to that grade.
    if ('fromStamp' in d && el.closest('#sheet')) { openSheet('item', el.closest('[data-key]').dataset.key); return; }
    e.stopPropagation();
    const adding = !state.tiers.has(d.tier);
    adding ? state.tiers.add(d.tier) : state.tiers.delete(d.tier);
    renderMain();
    if (state.sheet === 'tiers') renderSheet();
    if ('fromStamp' in d) {
      toast(adding ? t('tierFiltered', { t: d.tier }) : t('tierUnfiltered'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }
  if ('clearFilters' in d) { state.q = ''; state.searchOpen = false; state.cat = 'all'; state.tiers.clear(); render(); return; }
  if (d.fav) { e.stopPropagation(); userData.toggleFav(d.fav); return; }
  if (d.add) {
    e.stopPropagation();
    const it = getItem(d.add);
    const from = el.closest('.card, .row, .detail')?.querySelector('.disc');
    const spot = from?.getBoundingClientRect();
    addToPad(d.add);
    const inSheet = !!el.closest('#sheet') && !('thenClose' in d);
    if (!isAvailable(it, state.now)) toast(t('addedBreakfast', { start: BREAKFAST.start, end: BREAKFAST.end }));
    else if (inSheet) toast(t('added') + ' · ' + nameOf(it));
    else $('#announce').textContent = t('added') + ' · ' + nameOf(it);
    if ('thenClose' in d) closeSheet();
    if (!inSheet) flyToMeal(spot, it.kcal);
    return;
  }
  if (d.qty) { addToPad(d.qty, +d.d); return; }
  if (d.edQty) { editorQty(d.edQty, +d.d); renderSheet(); return; }
  if (d.compare) {
    const i = state.compare.indexOf(d.compare);
    if (i >= 0) state.compare.splice(i, 1);
    else if (state.compare.length >= 4) { toast(t('compareFull')); return; }
    else state.compare.push(d.compare);
    local.set('compare', state.compare);
    renderMain(); renderSheet();
    return;
  }
  if ('close' in d) { closeSheet(); return; }
  if (d.open) { openSheet(d.open, d.arg ? { item: d.arg } : null); return; }
  if (d.key && el.matches('.card, .row')) { openSheet('item', d.key); }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (state.sheet) closeSheet();
    else if (e.target.id === 'q') { ACTIONS.search(); renderChrome(); $('#btnSearch').focus(); }
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.card, .row')) { e.preventDefault(); openSheet('item', e.target.dataset.key); }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'q') { state.q = e.target.value; renderMain(); return; }
  if (e.target.id === 'kjIn') { $('#kcalIn').value = Math.round(+e.target.value / 4.184); return; }
  if (e.target.id === 'kcalIn') { $('#kjIn').value = Math.round(+e.target.value * 4.184); return; }
  if (reportInput(e)) return;
  if (editorInput(e)) return;
  if (e.target.closest('#tdeeForm')) updateTdee();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'catSel') { state.cat = e.target.value; renderSidebar(); renderMain(); return; }
  if (e.target.id === 'sortSel') { state.sort = e.target.value; userData.setPref('sort', state.sort); renderMain(); return; }
  if (reportInput(e)) return; if (e.target.closest('#tdeeForm')) updateTdee(); });
document.addEventListener('focusin', (e) => { if (e.target.matches('[data-select-all]')) e.target.select(); });

document.addEventListener('submit', (e) => {
  const name = e.target.dataset.form;
  if (!name || !FORMS[name]) return;
  e.preventDefault();
  FORMS[name](e.target, ctx);
});

window.addEventListener('hashchange', () => {
  const id = hashChain();
  if (id !== state.chain) { selectChain(id); render(); }
});
wide.addEventListener('change', () => { renderPadPanel(); renderMealBar(); });

// Any change to saved user data (local or from sync) refreshes what shows it.
let favSig = userData.favKeys().join();
function onDataChanged() {
  const sig = userData.favKeys().join();
  if (sig !== favSig) { favSig = sig; renderMain(); }
  refresh();
}
userData.onChange(onDataChanged);

// Breakfast availability follows the clock; re-render when the window opens or closes.
setInterval(() => {
  const before = isBreakfastTime(state.now);
  state.now = new Date();
  if (before !== isBreakfastTime(state.now)) render();
}, 30000);

// ---------- start ----------
function readSharedMeal() {
  const params = new URLSearchParams(location.search);
  const raw = params.get('meal');
  if (!raw) return;
  params.delete('meal');
  const qs = params.toString();
  history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  state.incoming = decodeMeal(raw, (k) => ITEMS.has(k));
  if (state.incoming) openSheet('incoming');
  else toast(t('badLink'));
}

initSync({
  onStatus: () => { if (state.sheet === 'more') renderSheet(); },
  onData: () => {
    setLang(userData.pref('lang', state.lang));
    state.skin = SKINS.includes(userData.pref('skin')) ? userData.pref('skin') : state.skin;
    favSig = userData.favKeys().join();
    render();
  },
});
initPwa(() => { if (state.sheet === 'more') renderSheet(); });

render();
readSharedMeal();
maybeStartTour(ctx, () => !!state.sheet);
