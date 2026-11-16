// Title, night intro, result and pause screens (DOM only, text from i18n).

import { t, LANGS } from './i18n.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// opts: { lang, sound, clearedNight, startNight, onStart, onLang, onSound }
export function renderTitle(el, opts) {
  const soundBtns = ['on', 'off']
    .map((s) => `<button class="btn ${opts.sound === s ? 'selected' : 'ghost'}" data-sound="${s}">${esc(t(`sound.${s}`))}</button>`)
    .join('');
  const langBtns = LANGS.map(
    (l) => `<button class="btn small ${opts.lang === l ? 'selected' : 'ghost'}" data-lang="${l}">${esc(t(`lang.${l}`))}</button>`,
  ).join('');
  const startLabel = opts.startNight > 1 ? t('title.startNight', { n: opts.startNight }) : t('title.start');

  el.innerHTML =
    `<div class="title-wrap">` +
    `<div class="title-rec"><span class="rec-dot"></span> REC</div>` +
    `<h1 class="title-name">${esc(t('title.name'))}</h1>` +
    `<p class="title-tag">${esc(t('title.tagline'))}</p>` +
    (opts.sound
      ? `<button class="btn big start-btn">${esc(startLabel)}</button>`
      : `<p class="title-prompt">${esc(t('title.soundPrompt'))}</p>`) +
    `<div class="title-row"><span class="row-label">${esc(t('title.sound'))}</span>${soundBtns}</div>` +
    `<div class="title-row"><span class="row-label">${esc(t('title.language'))}</span>${langBtns}</div>` +
    `<div class="title-row"><button class="btn small ghost howto-btn">${esc(t('title.howto'))}</button>` +
    (opts.clearedNight > 0 ? `<span class="progress">${esc(t('title.progress', { n: opts.clearedNight }))}</span>` : '') +
    `</div>` +
    `<div class="howto hidden"><div class="howto-body">${esc(t('howto.body'))}</div><button class="btn small howto-close">${esc(t('title.close'))}</button></div>` +
    `<div class="title-foot">GitHub Game Off 2026</div>` +
    `</div>`;

  const start = el.querySelector('.start-btn');
  if (start) start.addEventListener('click', () => opts.onStart());
  el.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => opts.onSound(b.dataset.sound)));
  el.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => opts.onLang(b.dataset.lang)));
  const howto = el.querySelector('.howto');
  el.querySelector('.howto-btn').addEventListener('click', () => howto.classList.remove('hidden'));
  el.querySelector('.howto-close').addEventListener('click', () => howto.classList.add('hidden'));
}

export function renderIntro(el, n, onDone) {
  el.innerHTML = `<div class="intro-wrap"><div class="intro-night">${esc(t('intro.night', { n }))}</div><div class="intro-time">00:00</div></div>`;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    el.removeEventListener('click', finish);
    onDone();
  };
  const timer = setTimeout(finish, 2500);
  el.addEventListener('click', finish);
  return finish;
}

// result: { cleared, night, found, missed, falseReports }, handlers: { onNext, onRetry, onTitle }
export function renderResult(el, result, handlers) {
  if (result.cleared) {
    el.innerHTML =
      `<div class="result-wrap clear">` +
      `<h2>${esc(t('clear.title'))}</h2>` +
      `<p>${esc(t('clear.sub', { n: result.night }))}</p>` +
      `<ul class="stats"><li>${esc(t('clear.found', { n: result.found }))}</li><li>${esc(t('clear.missed', { n: result.missed }))}</li><li>${esc(
        t('clear.false', { n: result.falseReports }),
      )}</li></ul>` +
      `<div class="title-row"><button class="btn next-btn">${esc(t('clear.next'))}</button><button class="btn ghost title-btn">${esc(
        t('common.toTitle'),
      )}</button></div>` +
      `</div>`;
    el.querySelector('.next-btn').addEventListener('click', handlers.onNext);
  } else {
    el.innerHTML =
      `<div class="result-wrap fail">` +
      `<h2>${esc(t('fail.title'))}</h2>` +
      `<p>${esc(t('fail.sub'))}</p>` +
      `<div class="title-row"><button class="btn retry-btn">${esc(t('fail.retry'))}</button><button class="btn ghost title-btn">${esc(
        t('common.toTitle'),
      )}</button></div>` +
      `</div>`;
    el.querySelector('.retry-btn').addEventListener('click', handlers.onRetry);
  }
  el.querySelector('.title-btn').addEventListener('click', handlers.onTitle);
}

export function renderPause(el, seed, handlers) {
  el.innerHTML =
    `<div class="pause-wrap">` +
    `<h2>${esc(t('pause.title'))}</h2>` +
    `<div class="title-row"><button class="btn resume-btn">${esc(t('pause.resume'))}</button><button class="btn ghost quit-btn">${esc(
      t('pause.quit'),
    )}</button></div>` +
    `<div class="howto-body small">${esc(t('howto.body'))}</div>` +
    `<div class="seed">${esc(t('pause.seed', { seed }))}</div>` +
    `</div>`;
  el.querySelector('.resume-btn').addEventListener('click', handlers.onResume);
  el.querySelector('.quit-btn').addEventListener('click', handlers.onQuit);
}
