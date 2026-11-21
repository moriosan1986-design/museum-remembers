// Title, night intro (security log), result, archive, ending and pause screens (DOM only, text from i18n).

import { t, LANGS, getLang, isTouchText } from './i18n.js';
import { cardText, cardTag } from '../data/archive.js';
import { rooms } from '../data/rooms.js';
import { anomalyById, oldVariant } from '../data/anomalies.js';
import { art, hasNow, hasOld, exhibitSrc } from '../data/art-manifest.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Settings row "Reduce jump scares: ON / OFF" (title and pause)
function scareRowHtml(reduce) {
  const btns = [true, false]
    .map((v) => `<button class="btn small ${reduce === v ? 'selected' : 'ghost'}" data-scare="${v ? 'on' : 'off'}">${esc(t(v ? 'common.on' : 'common.off'))}</button>`)
    .join('');
  return `<div class="title-row"><span class="row-label wide">${esc(t('settings.reduceScare'))}</span>${btns}</div>`;
}

function bindScareRow(el, onReduceScare) {
  el.querySelectorAll('[data-scare]').forEach((b) => b.addEventListener('click', () => onReduceScare(b.dataset.scare === 'on')));
}

// Settings row "Volume: Low / Mid / High" (title and pause)
function volumeRowHtml(volume) {
  const btns = [0, 1, 2]
    .map((v) => `<button class="btn small ${volume === v ? 'selected' : 'ghost'}" data-volume="${v}">${esc(t(`volume.${v}`))}</button>`)
    .join('');
  return `<div class="title-row"><span class="row-label">${esc(t('settings.volume'))}</span>${btns}</div>`;
}

function bindVolumeRow(el, onVolume) {
  if (!onVolume) return;
  el.querySelectorAll('[data-volume]').forEach((b) => b.addEventListener('click', () => onVolume(Number(b.dataset.volume))));
}

// Pause: "Sound: ON / OFF"
function soundRowHtml(on) {
  const btns = [true, false]
    .map((v) => `<button class="btn small ${on === v ? 'selected' : 'ghost'}" data-psound="${v ? 'on' : 'off'}">${esc(t(v ? 'common.on' : 'common.off'))}</button>`)
    .join('');
  return `<div class="title-row"><span class="row-label">${esc(t('settings.sound'))}</span>${btns}</div>`;
}

// How to play: the museum's posted "Night Security: Rules" (three lines), then the controls, small.
// What an anomaly is, or which kinds there are, is not told: finding that out is the game.
// cls: extra class (where it is shown: title / pause).
// Touch layout: the controls by tapping (howto.controls.touch), and no Sticky Keys note (there are no keys).
export const HOWTO_RULES = ['howto.rule.1', 'howto.rule.2', 'howto.rule.3'];
export function howtoHtml(cls = '') {
  return (
    `<div class="rules-board ${cls}">` +
    `<div class="rules-title">${esc(t('howto.title'))}</div>` +
    `<ol class="rules-list">${HOWTO_RULES.map((k) => `<li>${esc(t(k))}</li>`).join('')}</ol>` +
    `<div class="rules-controls">${esc(t('howto.controls'))}</div>` +
    (isTouchText() ? '' : `<div class="rules-note">${esc(t('howto.sticky'))}</div>`) +
    `</div>`
  );
}

// Pictures on a card, without the camera colours: the exhibit now, and the old look of this card's
// anomaly ('old' / 'old2') when that picture exists. A plaque card shows the picture of now only.
export function cardArt(card, m = art) {
  const ex = rooms.flatMap((r) => r.exhibits).find((e) => e.nameKey === card.exhibitKey);
  if (!ex || !hasNow(ex.id, m)) return [];
  const v = oldVariant(anomalyById(card.id));
  return [exhibitSrc(ex.id), ...(v && hasOld(ex.id, m, v) ? [exhibitSrc(ex.id, v)] : [])];
}

// One archive card, full text
export function cardHtml(card) {
  const c = cardText(card, getLang());
  const pics = cardArt(card);
  return (
    `<div class="card">` +
    `<div class="card-head"><div class="card-title">` +
    `<div class="card-name">${esc(t(card.exhibitKey))}${tagHtml(card, 'card-tag')}</div>` +
    `<div class="card-old">${esc(c.old)}</div>` +
    `</div>` +
    (pics.length ? `<div class="card-art">${pics.map((src) => `<img src="${esc(src)}" alt="" draggable="false">`).join('')}</div>` : '') +
    `</div>` +
    `<div class="card-sec"><div class="card-label">${esc(t('card.when'))}</div><div class="card-text">${esc(c.when)}</div></div>` +
    `<div class="card-sec"><div class="card-label">${esc(t('card.why'))}</div><div class="card-text">${esc(c.why)}</div></div>` +
    `</div>`
  );
}

// The one-line notice on the monitor when a card opens
export function cardLine(card) {
  return t('card.new', { name: t(card.exhibitKey), old: cardText(card, getLang()).old });
}

// Several cards, one at a time with ◀ ▶ (clear screen)
function cardPager(el, list) {
  const box = el.querySelector('.card-pager');
  if (!box || !list.length) return;
  let i = 0;
  const draw = () => {
    const nav =
      list.length > 1
        ? `<div class="title-row pager-nav"><button class="btn small ghost" data-pg="-1">◀ ${esc(t('hud.prev'))}</button>` +
          `<span class="progress">${esc(t('card.of', { i: i + 1, n: list.length }))}</span>` +
          `<button class="btn small ghost" data-pg="1">${esc(t('hud.next'))} ▶</button></div>`
        : '';
    box.innerHTML = cardHtml(list[i]) + nav;
    box.querySelectorAll('[data-pg]').forEach((b) =>
      b.addEventListener('click', () => {
        i = (i + Number(b.dataset.pg) + list.length) % list.length;
        draw();
      }),
    );
  };
  draw();
}

// The two endings in order: ENDING 1 / 2, ENDING 2 / 2
export const ENDINGS = ['restore', 'keep'];

// Title: "Endings: ◆ <name> ◇ ???" (both once one is seen; the unseen one as ???), then TRUE ENDING once seen.
// Nothing before the first ending.
export function endingMarksHtml(endings = [], trueEnding = false) {
  const seen = Array.isArray(endings) ? endings : [];
  if (!ENDINGS.some((k) => seen.includes(k)) && !trueEnding) return '';
  const items = ENDINGS.map((k) =>
    seen.includes(k)
      ? `<span class="mark mark-${k}">◆ ${esc(t(`ending.mark.${k}`))}</span>`
      : `<span class="mark mark-unseen">◇ ${esc(t('ending.unseen'))}</span>`,
  );
  if (trueEnding) items.push(`<span class="mark mark-true">★ ${esc(t('ending.true'))}</span>`);
  return `<span class="progress endings">${esc(t('title.endings'))}: ${items.join(' ')}</span>`;
}

// opts: { lang, sound, volume, reduceScare, clearedNight, startNight, nights, onPickNight, cards, cardTotal,
//         endings, trueEnding, onArchive, onStart, onLang, onSound, onVolume, onReduceScare }
export function renderTitle(el, opts) {
  const soundBtns = ['on', 'off']
    .map((s) => `<button class="btn ${opts.sound === s ? 'selected' : 'ghost'}" data-sound="${s}">${esc(t(`sound.${s}`))}</button>`)
    .join('');
  const langBtns = LANGS.map(
    (l) => `<button class="btn small ${opts.lang === l ? 'selected' : 'ghost'}" data-lang="${l}">${esc(t(`lang.${l}`))}</button>`,
  ).join('');
  const startLabel = opts.startNight > 1 ? t('title.startNight', { n: opts.startNight }) : t('title.start');
  const nights = opts.nights || [1];
  const nightRow =
    nights.length > 1
      ? `<div class="title-row"><span class="row-label">${esc(t('title.night'))}</span>` +
        nights
          .map((n) => `<button class="btn small ${n === opts.startNight ? 'selected' : 'ghost'}" data-night="${n}">${n}</button>`)
          .join('') +
        `</div>`
      : '';
  const marks = endingMarksHtml(opts.endings, opts.trueEnding);
  const startBtn = `<button class="btn big start-btn">${esc(startLabel)}</button>`;
  const prompt = `<p class="title-prompt">${esc(t('title.soundPrompt'))}</p>`;
  const soundRow = `<div class="title-row"><span class="row-label">${esc(t('title.sound'))}</span>${soundBtns}</div>`;
  const volumeRow = opts.sound === 'on' ? volumeRowHtml(opts.volume) : '';
  const langRow = `<div class="title-row"><span class="row-label">${esc(t('title.language'))}</span>${langBtns}</div>`;
  const scareRow = scareRowHtml(!!opts.reduceScare);
  // Touch layout: two settings per line (sound + volume, language + scares) and the nights beside Start,
  // so the whole title fits in 720 px without scrolling (TOUCH.title in src/camera.js). PC: one per line, as before.
  const touch = isTouchText();
  const pair = (html) => `<div class="title-pair">${html}</div>`;
  const head = !opts.sound ? prompt : touch ? `<div class="title-pair title-start">${startBtn}${nightRow}</div>` : startBtn + nightRow;
  const settings = touch ? pair(soundRow + volumeRow) + pair(langRow + scareRow) : soundRow + volumeRow + langRow + scareRow;

  el.innerHTML =
    `<div class="title-wrap">` +
    `<div class="title-rec"><span class="rec-dot"></span> REC</div>` +
    `<h1 class="title-name">${esc(t('title.name'))}</h1>` +
    `<p class="title-tag">${esc(t('title.tagline'))}</p>` +
    head +
    settings +
    `<div class="title-row"><button class="btn small ghost howto-btn">${esc(t('title.howto'))}</button>` +
    `<button class="btn small ghost archive-btn">${esc(t('title.archive', { n: (opts.cards || []).length, total: opts.cardTotal || 0 }))}</button>` +
    (opts.clearedNight > 0 ? `<span class="progress">${esc(t('title.progress', { n: opts.clearedNight }))}</span>` : '') +
    `</div>` +
    (marks ? `<div class="title-row endings-row">${marks}</div>` : '') +
    `<p class="title-notice">${esc(t('title.scareNotice'))}</p>` +
    `<div class="howto hidden">${howtoHtml()}<button class="btn small howto-close">${esc(t('title.close'))}</button></div>` +
    `<div class="title-foot">GitHub Game Off 2026</div>` +
    `</div>`;

  const start = el.querySelector('.start-btn');
  if (start) start.addEventListener('click', () => opts.onStart());
  el.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => opts.onSound(b.dataset.sound)));
  bindScareRow(el, opts.onReduceScare);
  bindVolumeRow(el, opts.onVolume);
  el.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => opts.onLang(b.dataset.lang)));
  el.querySelectorAll('[data-night]').forEach((b) => b.addEventListener('click', () => opts.onPickNight(Number(b.dataset.night))));
  el.querySelector('.archive-btn').addEventListener('click', () => opts.onArchive && opts.onArchive());
  const howto = el.querySelector('.howto');
  el.querySelector('.howto-btn').addEventListener('click', () => howto.classList.remove('hidden'));
  el.querySelector('.howto-close').addEventListener('click', () => howto.classList.add('hidden'));
}

// Night start: NIGHT n and the night's page of the security log (log: data/logs.js entry or null).
// No list of what to look for: the log's own words hint at it.
// The page can be skipped: the button, a click outside the page, Enter or Space start the night.
// Without a log the screen goes on by itself after a moment.
export function renderIntro(el, n, onDone, log = null) {
  const text = log && !log.blank ? log[getLang()] || log.en : '';
  const page = log
    ? `<div class="log-page${log.blank ? ' blank' : ''}">` +
      `<div class="log-head">${esc(t('intro.log', { n }))}</div>` +
      `<div class="log-text">${esc(text)}</div>` +
      `</div>` +
      `<button class="btn begin-btn">${esc(t('intro.begin'))}</button>`
    : `<div class="intro-time">00:00</div>`;
  el.innerHTML = `<div class="intro-wrap${log ? ' with-log' : ''}"><div class="intro-night">${esc(t('intro.night', { n }))}</div>${page}</div>`;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    el.removeEventListener('click', onClick);
    onDone();
  };
  const onClick = (e) => {
    if (e.target.closest('.log-page')) return; // reading, not skipping
    finish();
  };
  const timer = log ? 0 : setTimeout(finish, 2500);
  el.addEventListener('click', onClick);
  return finish;
}

// result: { cleared, night, found, missed, falseReports, cards: [card], last }, handlers: { onNext, onRetry, onTitle }
//   cards: archive cards opened this night (full text shown), last: no "Next night"
// Touch layout with cards: two columns (heading, stats and buttons on the left, always in view; the cards on the
// right, only the card text scrolls), TOUCH.result in src/camera.js. PC, and touch without cards: one column, as before.
export function renderResult(el, result, handlers) {
  if (result.cleared) {
    const cards = result.cards || [];
    const stats = [t('clear.found', { n: result.found }), t('clear.missed', { n: result.missed }), t('clear.false', { n: result.falseReports })];
    const head =
      `<h2>${esc(t('clear.title'))}</h2>` +
      `<p>${esc(t('clear.sub', { n: result.night }))}</p>` +
      `<ul class="stats">${stats.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>`;
    const cardsHtml = cards.length ? `<div class="side-title cards-title">${esc(t('clear.cards'))}</div><div class="card-pager"></div>` : '';
    const cols = cards.length > 0 && isTouchText();
    const btns =
      `<div class="title-row${cols ? ' result-btns' : ''}">${result.last ? '' : `<button class="btn next-btn">${esc(t('clear.next'))}</button>`}<button class="btn ghost title-btn">${esc(
        t('common.toTitle'),
      )}</button></div>`;
    el.innerHTML =
      `<div class="result-wrap clear${cards.length ? ' with-cards' : ''}">` +
      (cols
        ? `<div class="result-cols"><div class="result-side">${head}${btns}</div><div class="result-cards">${cardsHtml}</div></div>`
        : head + cardsHtml + btns) +
      `</div>`;
    cardPager(el, cards);
    const next = el.querySelector('.next-btn');
    if (next) next.addEventListener('click', handlers.onNext);
  } else {
    el.innerHTML =
      `<div class="result-wrap fail">` +
      `<h2>${esc(t('fail.title'))}</h2>` +
      `<div class="title-row"><button class="btn retry-btn">${esc(t('fail.retry', { n: result.night }))}</button><button class="btn ghost title-btn">${esc(
        t('common.toTitle'),
      )}</button></div>` +
      `</div>`;
    el.querySelector('.retry-btn').addEventListener('click', handlers.onRetry);
  }
  el.querySelector('.title-btn').addEventListener('click', handlers.onTitle);
}

// R's last entry on paper (true ending, and the archive). log: { en, ja } (data/logs.js lastLog)
export function lastLogHtml(log) {
  return (
    `<div class="log-page last-log">` +
    `<div class="log-head">${esc(t('lastlog.head'))}</div>` +
    `<div class="log-text">${esc(log[getLang()] || log.en)}</div>` +
    `</div>`
  );
}

// The card's one-word tag ("what theory"), small beside the exhibit name; '' without one
function tagHtml(card, cls) {
  const tag = cardTag(card, getLang());
  return tag ? `<span class="${cls}">${esc(tag)}</span>` : '';
}

// The archive screen on PC (logical 1280 x 720, as style.css draws it): the head, then the list rows.
// rows (15) fit without scrolling: rows * rowH + (rows - 1) * rowGap <= listH(). More rows (the 17 cards)
// scroll in the list's own frame (20261118-museum-20: up to 20 cards). The security log tab uses the same rows.
export const ARCHIVE = { h: 720, padY: 34, headH: 52, gap: 20, rowH: 34, rowGap: 4, rows: 15 };
export const archiveListH = (A = ARCHIVE) => A.h - A.padY * 2 - A.headH - A.gap;

// The archive's theory card list: every card. (R's last entry is in the security log list since
// 20261118-museum-28.) An opened card shows its tag after the name (none on a '? ? ?' row).
export function archiveListHtml(cards, opened) {
  const isOpen = (c) => opened.includes(c.id);
  return cards
    .map(
      (c, i) =>
        `<button class="archive-item${isOpen(c) ? '' : ' locked'}" data-row="${i}">` +
        `<span class="cam-no">${String(i + 1).padStart(2, '0')}</span><span class="archive-name">${esc(isOpen(c) ? t(c.exhibitKey) : '? ? ?')}</span>` +
        (isOpen(c) ? tagHtml(c, 'archive-tag') : '') +
        `</button>`,
    )
    .join('');
}

// The archive's security log list (20261118-museum-28): nights 1-5, then R's last entry.
// readable(n): night n's page has been shown (storage.logReadable). trueEnding: R's last entry has been shown.
// Each entry: { night (null for the last entry), open, log }.
export function logEntries(logs, lastLog, { readable = () => false, trueEnding = false } = {}) {
  return [
    ...logs.map((l) => ({ night: l.night, open: !!readable(l.night), log: l })),
    { night: null, open: !!trueEnding && !!lastLog, log: lastLog },
  ];
}

// The row's name: "Night n" / "R's last entry", or ??? while it cannot be read
export function logRowName(entry) {
  if (!entry.open) return t('archive.log.unknown');
  return entry.night === null ? t('lastlog.title') : t('archive.log.night', { n: entry.night });
}

export function logListHtml(entries) {
  return entries
    .map(
      (e, i) =>
        `<button class="archive-item log-item${e.open ? '' : ' locked'}${e.open && e.night === null ? ' last-log-item' : ''}" data-row="${i}">` +
        `<span class="archive-name">${esc(logRowName(e))}</span></button>`,
    )
    .join('');
}

// The chosen log on the right, on the paper of the night start (.log-page). Not read yet: one line only.
// Night 5 (blank): the paper with a small note in the middle.
export function logDetailHtml(entry) {
  if (!entry || !entry.open) return `<div class="card locked"><div class="card-name">${esc(t('archive.log.unread'))}</div></div>`;
  if (entry.night === null) return lastLogHtml(entry.log);
  if (entry.log.blank) return `<div class="log-page blank"><div class="log-blank">${esc(t('archive.log.blank'))}</div></div>`;
  return (
    `<div class="log-page">` +
    `<div class="log-head">${esc(t('intro.log', { n: entry.night }))}</div>` +
    `<div class="log-text">${esc(entry.log[getLang()] || entry.log.en)}</div>` +
    `</div>`
  );
}

// The two tabs at the top of the archive, in order (ArrowLeft / ArrowRight move between them)
export const ARCHIVE_TABS = ['cards', 'logs'];

// The tab chosen with ArrowLeft / ArrowRight from tab (stops at the ends); null for other keys
export function archiveTabStep(code, tab) {
  const i = ARCHIVE_TABS.indexOf(tab);
  if (code === 'ArrowLeft') return ARCHIVE_TABS[Math.max(0, i - 1)];
  if (code === 'ArrowRight') return ARCHIVE_TABS[Math.min(ARCHIVE_TABS.length - 1, i + 1)];
  return null;
}

// The list's scrollTop that brings a row into view, moving as little as possible
// (scrollIntoView({ block: 'nearest' }) inside the list only, so the stage around it never moves).
// top / h: the row in the list's content, scrollTop / viewH: the list now.
export function nearestScroll(top, h, scrollTop, viewH) {
  if (top < scrollTop) return top;
  if (top + h > scrollTop + viewH) return Math.min(top, top + h - viewH);
  return scrollTop;
}

// The row chosen with ArrowUp / ArrowDown from row sel among n rows (stops at the ends); null for other keys
export function archiveStep(code, sel, n) {
  if (code === 'ArrowUp') return Math.max(0, sel - 1);
  if (code === 'ArrowDown') return Math.min(n - 1, sel + 1);
  return null;
}

// The archive's head and body for a tab: the tabs after the title; the card count ("m of n cards", theory cards
// only) on the cards tab.
export function archiveHtml(tab, { cards, opened, logs = [] }) {
  const isOpen = (c) => opened.includes(c.id);
  const tabs = ARCHIVE_TABS.map(
    (k) => `<button class="btn small ${k === tab ? 'selected' : 'ghost'}" data-tab="${k}">${esc(t(`archive.tab.${k}`))}</button>`,
  ).join('');
  return (
    `<div class="archive-wrap">` +
    `<div class="archive-head"><h2>${esc(t('archive.title'))}</h2>` +
    `<div class="archive-tabs">${tabs}</div>` +
    (tab === 'cards' ? `<span class="archive-count">${esc(t('archive.count', { n: cards.filter(isOpen).length, total: cards.length }))}</span>` : '') +
    `<button class="btn small ghost archive-close">${esc(t('title.close'))}</button></div>` +
    `<div class="archive-body"><div class="archive-list">${tab === 'cards' ? archiveListHtml(cards, opened) : logListHtml(logs)}</div><div class="archive-detail"></div></div>` +
    `</div>`
  );
}

// Archive: two tabs, the theory cards (first) and the security log (logEntries). opened: card ids opened.
// List on the left, the chosen card / page on the right; each scrolls in its own frame when it does not fit.
// A click or ArrowUp / ArrowDown picks a row; the row picked is scrolled into the list's view.
// A click on a tab or ArrowLeft / ArrowRight changes the tab (each tab keeps its row).
export function renderArchive(el, { cards, opened, logs = [], onClose }) {
  const isOpen = (c) => opened.includes(c.id);
  const first = (i) => (i < 0 ? 0 : i);
  const sel = { cards: first(cards.findIndex(isOpen)), logs: first(logs.findIndex((e) => e.open)) };
  let tab = 'cards';
  const lockedCard = `<div class="card locked"><div class="card-name">${esc(t('archive.locked'))}</div><div class="card-text">${esc(t('archive.lockedBody'))}</div></div>`;
  const show = () => {
    el.innerHTML = archiveHtml(tab, { cards, opened, logs });
    const wrap = el.querySelector('.archive-wrap');
    const detail = el.querySelector('.archive-detail');
    const list = el.querySelector('.archive-list');
    const items = [...el.querySelectorAll('.archive-item')];
    const draw = () => {
      const i = sel[tab];
      if (tab === 'logs') detail.innerHTML = logDetailHtml(logs[i]);
      else detail.innerHTML = cards[i] && isOpen(cards[i]) ? cardHtml(cards[i]) : lockedCard;
      detail.scrollTop = 0;
      items.forEach((b, k) => b.classList.toggle('active', k === i));
      // the list is position: relative, so offsetTop is measured in its own content
      const row = items[i];
      if (row) list.scrollTop = nearestScroll(row.offsetTop, row.offsetHeight, list.scrollTop, list.clientHeight);
    };
    items.forEach((b) =>
      b.addEventListener('click', () => {
        sel[tab] = Number(b.dataset.row);
        draw();
      }),
    );
    list.addEventListener('keydown', (e) => {
      const next = archiveStep(e.code, sel[tab], items.length);
      if (next === null) return;
      e.preventDefault(); // the row moves, not the list by itself
      sel[tab] = next;
      draw();
      items[sel[tab]].focus({ preventScroll: true });
    });
    const setTab = (k) => {
      if (!k || k === tab) return;
      tab = k;
      show();
    };
    el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
    wrap.addEventListener('keydown', (e) => {
      const k = archiveTabStep(e.code, tab);
      if (k === null) return;
      e.preventDefault();
      setTab(k);
    });
    el.querySelector('.archive-close').addEventListener('click', onClose);
    draw();
    // the keys work at once: focus on the chosen row (without scrolling the stage)
    if (items[sel[tab]]) items[sel[tab]].focus({ preventScroll: true });
  };
  show();
}

// Timings of the ending (real milliseconds): each part stays this long unless clicked on.
// 0: the part waits for a click (the duty record and R's last entry are read, not timed).
// later: the ending line's second sentence comes this long after the first (first: counted from then).
export const ENDING_TIMING = { later: 1500, first: 6000, common: 5000, name: 5000, duty: 0, onemore: 4500, lastLog: 0, trueName: 6000, credits: 7000, fade: 900 };

// "ENDING 1 / 2" (restore) or "ENDING 2 / 2" (keep, also when dawn came without a choice)
export function endingNo(choice) {
  const i = ENDINGS.indexOf(choice);
  return t('ending.no', { n: (i < 0 ? ENDINGS.length - 1 : i) + 1, total: ENDINGS.length });
}

// The duty record after night 5: the totals of the five nights on a guard's sheet, numbers only.
// totals: storage.dutyTotals() (null -> "—"), archive: { n, total } theory cards open.
// Under it, while the archive is not complete, the hint about the drawer.
// foundPlaque: the guard's plaque was reported (one more row; no row otherwise)
export function dutyHtml(totals, archive, { foundPlaque = false } = {}) {
  const num = (v, key) => (v === null || v === undefined ? '—' : key ? t(key, { n: v }) : String(v));
  const rows = [
    ['duty.found', num(totals.found)],
    ['duty.missed', num(totals.missed)],
    ['duty.false', num(totals.falseReports)],
    ['duty.retries', num(totals.retries)],
    ['duty.archiveUses', num(totals.archiveUses)],
    ['duty.archive', `${archive.n} / ${archive.total}`],
  ];
  if (foundPlaque) rows.push(['duty.plaque', t('duty.plaque.read')]);
  return (
    `<div class="duty-sheet">` +
    `<div class="log-head">${esc(t('duty.title'))}</div>` +
    `<dl class="duty-rows">${rows.map(([k, v]) => `<div class="duty-row"><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` +
    `</div>` +
    (archive.n < archive.total ? `<p class="duty-drawer">${esc(t('ending.drawer', { n: archive.n, total: archive.total }))}</p>` : '')
  );
}

// The line under 06:00 for the choice: two sentences (the i18n text split at \n), the second one shown a moment
// later (renderEnding, class end-later)
export function endingLineHtml(choice) {
  const [first, ...rest] = t(choice === 'restore' ? 'ending.restore' : 'ending.keep').split('\n');
  return `<p>${esc(first)}</p>` + (rest.length ? `<p class="end-later">${esc(rest.join(' '))}</p>` : '');
}

// Reduced motion: the two sentences together
function reducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// The parts of the ending, in order: 6:00 + the line for the choice -> the shared line -> the ending's name
// -> the duty record -> (archive complete: "one more page" -> R's last entry -> TRUE ENDING) -> credits.
// opts: { totals, archive: { n, total }, lastLog: { en, ja } | null, foundPlaque }. lastLog is only used with the
// archive complete. foundPlaque: one more row in the duty record.
// Each part: { id, cls, html, ms }.
export function endingParts(choice, { totals, archive, lastLog = null, foundPlaque = false } = {}) {
  const T = ENDING_TIMING;
  const arch = archive || { n: 0, total: 0 };
  const parts = [
    { id: 'line', cls: 'end-line', html: `<div class="end-clock">06:00</div>${endingLineHtml(choice)}`, ms: T.first, later: true },
    { id: 'common', cls: 'end-line', html: `<p>${esc(t('ending.common'))}</p>`, ms: T.common },
    {
      id: 'name',
      cls: 'end-title',
      html: `<div class="end-label">${esc(endingNo(choice))}</div><div class="end-name">${esc(t(`ending.mark.${choice === 'restore' ? 'restore' : 'keep'}`))}</div>`,
      ms: T.name,
    },
    { id: 'duty', cls: 'end-duty', html: dutyHtml(totals || {}, arch, { foundPlaque: !!foundPlaque }), ms: T.duty },
  ];
  if (lastLog && arch.total > 0 && arch.n >= arch.total) {
    parts.push(
      { id: 'onemore', cls: 'end-line', html: `<p>${esc(t('ending.onemore'))}</p>`, ms: T.onemore },
      { id: 'lastLog', cls: 'end-log', html: lastLogHtml(lastLog), ms: T.lastLog },
      { id: 'true', cls: 'end-title', html: `<div class="end-label">${esc(t('ending.true'))}</div><div class="end-name">${esc(t('ending.true.name'))}</div>`, ms: T.trueName },
    );
  }
  parts.push({
    id: 'credits',
    cls: 'end-credits',
    html:
      `<div class="credit-small">${esc(t('credits.by'))}</div><div class="credit-big">${esc(t('credits.studio'))}</div>` +
      `<div class="credit-mid">${esc(t('credits.event'))}</div><div class="credit-small">${esc(t('credits.ai'))}</div>`,
    ms: T.credits,
  });
  return parts;
}

// Ending after night 5 (see endingParts), then onDone.
// opts: as endingParts, plus onTrueEnding: called once when R's last entry is shown (to remember it).
// Click / Enter / Space moves to the next part. Returns { next, cancel }.
export function renderEnding(el, choice, onDone, opts = {}) {
  const T = ENDING_TIMING;
  const parts = endingParts(choice, opts);
  el.innerHTML = `<div class="ending-wrap"><div class="ending-part"></div><div class="ending-hint">${esc(t('common.continue'))}</div></div>`;
  const box = el.querySelector('.ending-part');
  let i = -1;
  let timer = 0;
  let done = false;
  let waiting = false; // the part's second sentence is not shown yet (a click shows it first)
  // the second sentence in: then the part stays its time
  const reveal = () => {
    clearTimeout(timer);
    waiting = false;
    box.classList.remove('wait');
    const p = parts[i];
    if (p.ms > 0) timer = setTimeout(show, p.ms);
  };
  const show = () => {
    clearTimeout(timer);
    i++;
    if (i >= parts.length) {
      finish();
      return;
    }
    const p = parts[i];
    box.className = `ending-part ${p.cls}`;
    box.innerHTML = p.html;
    box.style.setProperty('--fade', `${T.fade}ms`);
    box.classList.remove('in');
    void box.offsetWidth; // restart the fade
    box.classList.add('in');
    if (p.later && !reducedMotion()) {
      waiting = true;
      box.classList.add('wait');
      timer = setTimeout(reveal, T.later);
    } else if (p.ms > 0) timer = setTimeout(show, p.ms);
    if (p.id === 'lastLog' && opts.onTrueEnding) opts.onTrueEnding();
  };
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    el.removeEventListener('click', next);
    onDone();
  };
  const next = () => {
    if (done) return;
    if (waiting) reveal();
    else show();
  };
  el.addEventListener('click', next);
  show();
  return {
    next,
    cancel: () => {
      done = true;
      clearTimeout(timer);
      el.removeEventListener('click', next);
    },
  };
}

// handlers: { onResume, onQuit, onReduceScare, onSound, onVolume }, reduceScare: current setting,
// sound: { on, volume } current sound settings
// Touch layout: two columns (buttons and settings on the left, the rules on the right) so it fits in 720 px
// without scrolling (TOUCH.pause in src/camera.js). PC: one column, as before.
export function renderPause(el, seed, handlers, reduceScare = false, sound = { on: false, volume: 1 }) {
  const controls =
    `<h2>${esc(t('pause.title'))}</h2>` +
    `<div class="title-row"><button class="btn resume-btn">${esc(t('pause.resume'))}</button><button class="btn ghost quit-btn">${esc(
      t('pause.quit'),
    )}</button></div>` +
    soundRowHtml(!!sound.on) +
    volumeRowHtml(sound.volume) +
    scareRowHtml(reduceScare);
  const seedHtml = `<div class="seed">${esc(t('pause.seed', { seed }))}</div>`;
  el.innerHTML =
    `<div class="pause-wrap">` +
    (isTouchText()
      ? `<div class="pause-cols"><div class="pause-side">${controls}${seedHtml}</div><div class="pause-rules">${howtoHtml('small')}</div></div>`
      : controls + howtoHtml('small') + seedHtml) +
    `</div>`;
  el.querySelector('.resume-btn').addEventListener('click', handlers.onResume);
  el.querySelector('.quit-btn').addEventListener('click', handlers.onQuit);
  bindScareRow(el, handlers.onReduceScare);
  bindVolumeRow(el, handlers.onVolume);
  if (handlers.onSound)
    el.querySelectorAll('[data-psound]').forEach((b) => b.addEventListener('click', () => handlers.onSound(b.dataset.psound)));
}

// Timings of the failure (real milliseconds, not sped up by ?fast)
export const FAIL_TIMING = {
  lightsOut: 800, // the security room goes dark (gradual)
  pause: 1000, // silence
  peek: 600, // the face rises from below into the camera
  hold: 500,
  blackout: 400, // fade to black
};

// Failure sequence over the monitor. artHtml: what looks into the camera (threat-art.js).
// reduced: no face, only the dark and the blackout. Calls onDone once, returns a cancel function.
export function playFail(el, { artHtml, reduced }, onDone) {
  const T = FAIL_TIMING;
  el.innerHTML = `<div class="fail-fx"><div class="fail-dim"></div>${reduced ? '' : `<div class="fail-peek">${artHtml || ''}</div>`}<div class="fail-black"></div></div>`;
  el.classList.remove('hidden');
  const fx = el.querySelector('.fail-fx');
  fx.style.setProperty('--lights', `${T.lightsOut}ms`);
  fx.style.setProperty('--peek', `${T.peek}ms`);
  fx.style.setProperty('--blackout', `${T.blackout}ms`);
  const timers = [];
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    el.classList.add('hidden');
    el.innerHTML = '';
    onDone();
  };
  requestAnimationFrame(() => fx.classList.add('dim'));
  let tBlack = T.lightsOut + T.pause;
  if (!reduced) {
    at(tBlack, () => fx.classList.add('peek'));
    tBlack += T.peek + T.hold;
  }
  at(tBlack, () => fx.classList.add('black'));
  at(tBlack + T.blackout, finish);
  return () => {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    el.classList.add('hidden');
    el.innerHTML = '';
  };
}
