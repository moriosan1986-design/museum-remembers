// Title, night intro (security log), result, archive, ending and pause screens (DOM only, text from i18n).

import { t, LANGS, getLang } from './i18n.js';
import { cardText } from '../data/archive.js';
import { rooms } from '../data/rooms.js';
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

// "Watch for tonight" / "Tonight's anomalies": the kinds of this night, NEW on the ones added tonight.
// list: data/nights.js typesNotice(n). cls: extra class (where it is shown).
export function noticeHtml(list, titleKey = 'intro.notice', cls = '') {
  if (!list || !list.length) return '';
  const items = list
    .map((it) => `<li class="notice-item${it.isNew ? ' is-new' : ''}">${esc(t(`type.${it.type}`))}${it.isNew ? `<span class="new-mark">${esc(t('notice.new'))}</span>` : ''}</li>`)
    .join('');
  return `<div class="notice ${cls}"><div class="notice-title">${esc(t(titleKey))}</div><ul class="notice-list">${items}</ul></div>`;
}

// How to play: every kind of anomaly with one line each (not tied to a night)
export function howtoTypesHtml(types) {
  return (
    `<div class="howto-types"><div class="notice-title">${esc(t('howto.types'))}</div><ul>` +
    types.map((type) => `<li><span class="type-name">${esc(t(`type.${type}`))}</span>${esc(t(`howto.type.${type}`))}</li>`).join('') +
    `</ul></div>`
  );
}

// Pictures on a card, without the camera colours: the exhibit now, and its old look when that picture exists
export function cardArt(card, m = art) {
  const ex = rooms.flatMap((r) => r.exhibits).find((e) => e.nameKey === card.exhibitKey);
  if (!ex || !hasNow(ex.id, m)) return [];
  return [exhibitSrc(ex.id), ...(hasOld(ex.id, m) ? [exhibitSrc(ex.id, 'old')] : [])];
}

// One archive card, full text
export function cardHtml(card) {
  const c = cardText(card, getLang());
  const pics = cardArt(card);
  return (
    `<div class="card">` +
    `<div class="card-head"><div class="card-title">` +
    `<div class="card-name">${esc(t(card.exhibitKey))}</div>` +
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

// opts: { lang, sound, volume, reduceScare, clearedNight, startNight, nights, onPickNight, cards, cardTotal,
//         endings, types, onArchive, onStart, onLang, onSound, onVolume, onReduceScare }
//   types: every kind of anomaly (data/nights.js ANOMALY_TYPES), listed in How to play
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
  const endings = opts.endings || [];
  const marks = endings.length
    ? `<span class="progress endings">${esc(t('title.endings'))}: ${['restore', 'keep']
        .filter((k) => endings.includes(k))
        .map((k) => `<span class="mark mark-${k}">◆ ${esc(t(`ending.mark.${k}`))}</span>`)
        .join(' ')}</span>`
    : '';

  el.innerHTML =
    `<div class="title-wrap">` +
    `<div class="title-rec"><span class="rec-dot"></span> REC</div>` +
    `<h1 class="title-name">${esc(t('title.name'))}</h1>` +
    `<p class="title-tag">${esc(t('title.tagline'))}</p>` +
    (opts.sound
      ? `<button class="btn big start-btn">${esc(startLabel)}</button>`
      : `<p class="title-prompt">${esc(t('title.soundPrompt'))}</p>`) +
    (opts.sound ? nightRow : '') +
    `<div class="title-row"><span class="row-label">${esc(t('title.sound'))}</span>${soundBtns}</div>` +
    (opts.sound === 'on' ? volumeRowHtml(opts.volume) : '') +
    `<div class="title-row"><span class="row-label">${esc(t('title.language'))}</span>${langBtns}</div>` +
    scareRowHtml(!!opts.reduceScare) +
    `<div class="title-row"><button class="btn small ghost howto-btn">${esc(t('title.howto'))}</button>` +
    `<button class="btn small ghost archive-btn">${esc(t('title.archive', { n: (opts.cards || []).length, total: opts.cardTotal || 0 }))}</button>` +
    (opts.clearedNight > 0 ? `<span class="progress">${esc(t('title.progress', { n: opts.clearedNight }))}</span>` : '') +
    marks +
    `</div>` +
    `<p class="title-notice">${esc(t('title.scareNotice'))}</p>` +
    `<div class="howto hidden"><div class="howto-body">${esc(t('howto.body'))}</div>${howtoTypesHtml(opts.types || [])}<button class="btn small howto-close">${esc(t('title.close'))}</button></div>` +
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

// Night start: NIGHT n, the night's page of the security log (log: data/logs.js entry or null) and,
// under it, "Watch for tonight" (notice: typesNotice(n), also on the blank page of night 5).
// The page can be skipped: the button, a click outside the page, Enter or Space start the night.
// Without a log the screen goes on by itself after a moment.
export function renderIntro(el, n, onDone, log = null, notice = []) {
  const text = log && !log.blank ? log[getLang()] || log.en : '';
  const page = log
    ? `<div class="log-page${log.blank ? ' blank' : ''}">` +
      `<div class="log-head">${esc(t('intro.log', { n }))}</div>` +
      `<div class="log-text">${esc(text)}</div>` +
      `</div>` +
      noticeHtml(notice, 'intro.notice', 'intro-notice') +
      `<button class="btn begin-btn">${esc(t('intro.begin'))}</button>`
    : `<div class="intro-time">00:00</div>` + noticeHtml(notice, 'intro.notice', 'intro-notice');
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
    if (e.target.closest('.log-page') || e.target.closest('.notice')) return; // reading, not skipping
    finish();
  };
  const timer = log ? 0 : setTimeout(finish, 2500);
  el.addEventListener('click', onClick);
  return finish;
}

// result: { cleared, night, found, missed, falseReports, cards: [card], last }, handlers: { onNext, onRetry, onTitle }
//   cards: archive cards opened this night (full text shown), last: no "Next night"
export function renderResult(el, result, handlers) {
  if (result.cleared) {
    const cards = result.cards || [];
    const stats = [t('clear.found', { n: result.found }), t('clear.missed', { n: result.missed }), t('clear.false', { n: result.falseReports })];
    el.innerHTML =
      `<div class="result-wrap clear${cards.length ? ' with-cards' : ''}">` +
      `<h2>${esc(t('clear.title'))}</h2>` +
      `<p>${esc(t('clear.sub', { n: result.night }))}</p>` +
      `<ul class="stats">${stats.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` +
      (cards.length ? `<div class="side-title cards-title">${esc(t('clear.cards'))}</div><div class="card-pager"></div>` : '') +
      `<div class="title-row">${result.last ? '' : `<button class="btn next-btn">${esc(t('clear.next'))}</button>`}<button class="btn ghost title-btn">${esc(
        t('common.toTitle'),
      )}</button></div>` +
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

// Archive: the ten cards. opened: card ids opened. List on the left, the chosen card on the right.
export function renderArchive(el, { cards, opened, onClose }) {
  const isOpen = (c) => opened.includes(c.id);
  let sel = cards.findIndex(isOpen);
  if (sel < 0) sel = 0;
  el.innerHTML =
    `<div class="archive-wrap">` +
    `<div class="archive-head"><h2>${esc(t('archive.title'))}</h2>` +
    `<span class="archive-count">${esc(t('archive.count', { n: cards.filter(isOpen).length, total: cards.length }))}</span>` +
    `<button class="btn small ghost archive-close">${esc(t('title.close'))}</button></div>` +
    `<div class="archive-body"><div class="archive-list">${cards
      .map(
        (c, i) =>
          `<button class="archive-item${isOpen(c) ? '' : ' locked'}" data-card="${i}">` +
          `<span class="cam-no">${String(i + 1).padStart(2, '0')}</span><span>${esc(isOpen(c) ? t(c.exhibitKey) : '? ? ?')}</span></button>`,
      )
      .join('')}</div><div class="archive-detail"></div></div>` +
    `</div>`;
  const detail = el.querySelector('.archive-detail');
  const draw = () => {
    const c = cards[sel];
    detail.innerHTML = isOpen(c)
      ? cardHtml(c)
      : `<div class="card locked"><div class="card-name">${esc(t('archive.locked'))}</div><div class="card-text">${esc(t('archive.lockedBody'))}</div></div>`;
    el.querySelectorAll('.archive-item').forEach((b, i) => b.classList.toggle('active', i === sel));
  };
  el.querySelectorAll('[data-card]').forEach((b) =>
    b.addEventListener('click', () => {
      sel = Number(b.dataset.card);
      draw();
    }),
  );
  el.querySelector('.archive-close').addEventListener('click', onClose);
  draw();
}

// Timings of the ending (real milliseconds): each line stays this long unless clicked on
export const ENDING_TIMING = { first: 5000, common: 5000, credits: 7000, fade: 900 };

// Ending after night 5: 6:00, the line for the choice, the shared line, the credits, then onDone.
// Click / Enter / Space moves to the next part. Returns { next, cancel }.
export function renderEnding(el, choice, onDone) {
  const T = ENDING_TIMING;
  const parts = [
    { cls: 'end-line', html: `<div class="end-clock">06:00</div><p>${esc(t(choice === 'restore' ? 'ending.restore' : 'ending.keep'))}</p>`, ms: T.first },
    { cls: 'end-line', html: `<p>${esc(t('ending.common'))}</p>`, ms: T.common },
    {
      cls: 'end-credits',
      html:
        `<div class="credit-small">${esc(t('credits.by'))}</div><div class="credit-big">${esc(t('credits.studio'))}</div>` +
        `<div class="credit-mid">${esc(t('credits.event'))}</div><div class="credit-small">${esc(t('credits.ai'))}</div>`,
      ms: T.credits,
    },
  ];
  el.innerHTML = `<div class="ending-wrap"><div class="ending-part"></div><div class="ending-hint">${esc(t('common.continue'))}</div></div>`;
  const box = el.querySelector('.ending-part');
  let i = -1;
  let timer = 0;
  let done = false;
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
    timer = setTimeout(show, p.ms);
  };
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    el.removeEventListener('click', next);
    onDone();
  };
  const next = () => {
    if (!done) show();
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
// sound: { on, volume } current sound settings, notice: typesNotice(n) of the night being played
export function renderPause(el, seed, handlers, reduceScare = false, sound = { on: false, volume: 1 }, notice = []) {
  el.innerHTML =
    `<div class="pause-wrap">` +
    `<h2>${esc(t('pause.title'))}</h2>` +
    `<div class="title-row"><button class="btn resume-btn">${esc(t('pause.resume'))}</button><button class="btn ghost quit-btn">${esc(
      t('pause.quit'),
    )}</button></div>` +
    soundRowHtml(!!sound.on) +
    volumeRowHtml(sound.volume) +
    scareRowHtml(reduceScare) +
    noticeHtml(notice, 'hud.tonight', 'pause-notice') +
    `<div class="howto-body small">${esc(t('howto.body'))}</div>` +
    `<div class="seed">${esc(t('pause.seed', { seed }))}</div>` +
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
