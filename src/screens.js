// Title, night intro, result and pause screens (DOM only, text from i18n).

import { t, LANGS } from './i18n.js';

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

// opts: { lang, sound, volume, reduceScare, clearedNight, startNight, onStart, onLang, onSound, onVolume, onReduceScare }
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
    (opts.sound === 'on' ? volumeRowHtml(opts.volume) : '') +
    `<div class="title-row"><span class="row-label">${esc(t('title.language'))}</span>${langBtns}</div>` +
    scareRowHtml(!!opts.reduceScare) +
    `<div class="title-row"><button class="btn small ghost howto-btn">${esc(t('title.howto'))}</button>` +
    (opts.clearedNight > 0 ? `<span class="progress">${esc(t('title.progress', { n: opts.clearedNight }))}</span>` : '') +
    `</div>` +
    `<p class="title-notice">${esc(t('title.scareNotice'))}</p>` +
    `<div class="howto hidden"><div class="howto-body">${esc(t('howto.body'))}</div><button class="btn small howto-close">${esc(t('title.close'))}</button></div>` +
    `<div class="title-foot">GitHub Game Off 2026</div>` +
    `</div>`;

  const start = el.querySelector('.start-btn');
  if (start) start.addEventListener('click', () => opts.onStart());
  el.querySelectorAll('[data-sound]').forEach((b) => b.addEventListener('click', () => opts.onSound(b.dataset.sound)));
  bindScareRow(el, opts.onReduceScare);
  bindVolumeRow(el, opts.onVolume);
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
      `<div class="title-row"><button class="btn retry-btn">${esc(t('fail.retry', { n: result.night }))}</button><button class="btn ghost title-btn">${esc(
        t('common.toTitle'),
      )}</button></div>` +
      `</div>`;
    el.querySelector('.retry-btn').addEventListener('click', handlers.onRetry);
  }
  el.querySelector('.title-btn').addEventListener('click', handlers.onTitle);
}

// handlers: { onResume, onQuit, onReduceScare, onSound, onVolume }, reduceScare: current setting,
// sound: { on, volume } current sound settings
export function renderPause(el, seed, handlers, reduceScare = false, sound = { on: false, volume: 1 }) {
  el.innerHTML =
    `<div class="pause-wrap">` +
    `<h2>${esc(t('pause.title'))}</h2>` +
    `<div class="title-row"><button class="btn resume-btn">${esc(t('pause.resume'))}</button><button class="btn ghost quit-btn">${esc(
      t('pause.quit'),
    )}</button></div>` +
    soundRowHtml(!!sound.on) +
    volumeRowHtml(sound.volume) +
    scareRowHtml(reduceScare) +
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
