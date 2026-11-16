// Entry point: screens flow, input, game loop.

import { rooms } from '../data/rooms.js';
import { anomalies } from '../data/anomalies.js';
import { NIGHT_SECONDS, nightConfig } from '../data/nights.js';
import { t, setLang, getLang, detectLang } from './i18n.js';
import * as storage from './storage.js';
import { parseParams } from './params.js';
import { randomSeed } from './rng.js';
import { Night } from './night.js';
import { Monitor } from './camera.js';
import { renderTitle, renderIntro, renderResult, renderPause, playFail } from './screens.js';
import { peekArtHtml } from './threat-art.js';

const params = parseParams(window.location.search);
if (params.reset) storage.clear();
const saved = storage.load();

setLang(params.lang || saved.lang || detectLang(window.navigator));

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const screens = {
  title: $('screen-title'),
  intro: $('screen-intro'),
  monitor: $('screen-monitor'),
  result: $('screen-result'),
};
const pauseEl = $('pause');
// Failure sequence layer (over the monitor, under the pause overlay)
const failEl = document.createElement('div');
failEl.className = 'overlay fail-layer hidden';
stage.insertBefore(failEl, pauseEl);

const game = {
  screen: 'title',
  night: null,
  nightNo: params.night || 1,
  cam: 0,
  paused: false,
  last: 0,
  raf: 0,
  skipIntro: null,
  cancelFail: null,
};

function setReduceScare(v) {
  saved.reduceScare = !!v;
  persist();
}

function persist() {
  storage.save(saved);
}

function applyLangToDocument() {
  document.documentElement.lang = getLang();
  document.title = t('title.name');
}

// ---------- scaling ----------
function fit() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${s})`;
}
window.addEventListener('resize', fit);
fit();

// ---------- screens ----------
function show(name) {
  game.screen = name;
  for (const [k, el] of Object.entries(screens)) el.classList.toggle('active', k === name);
}

function goTitle() {
  stopLoop();
  stopFail();
  setPaused(false);
  game.night = null;
  show('title');
  renderTitle(screens.title, {
    lang: getLang(),
    sound: saved.sound,
    reduceScare: !!saved.reduceScare,
    onReduceScare: (v) => {
      setReduceScare(v);
      goTitle();
    },
    clearedNight: saved.clearedNight || 0,
    startNight: game.nightNo,
    onStart: () => startNight(game.nightNo),
    onLang: (l) => {
      setLang(l);
      saved.lang = getLang();
      persist();
      applyLangToDocument();
      goTitle();
    },
    onSound: (s) => {
      saved.sound = s; // the sound itself comes in a later update
      persist();
      goTitle();
    },
  });
}

function startNight(n) {
  stopFail();
  game.nightNo = n;
  show('intro');
  game.skipIntro = renderIntro(screens.intro, n, () => {
    game.skipIntro = null;
    beginMonitor(n);
  });
}

const monitor = new Monitor(screens.monitor, {
  rooms,
  onSelectCam: (i) => selectCam(i),
  onStep: (d) => stepCam(d),
  onReport: (exId) => report(exId),
  onPause: () => setPaused(true),
});

function beginMonitor(n) {
  const seed = params.seed || randomSeed();
  game.night = new Night({ number: n, config: nightConfig(n), rooms, anomalies, seed, nightSeconds: NIGHT_SECONDS });
  game.cam = 0;
  if (params.anomaly) game.night.force(params.anomaly);
  monitor.reset();
  show('monitor');
  startLoop();
}

function stopFail() {
  if (game.cancelFail) game.cancelFail();
  game.cancelFail = null;
}

function finishNight() {
  stopLoop();
  const n = game.night;
  if (n.state === 'cleared') {
    saved.clearedNight = Math.max(saved.clearedNight || 0, n.number);
    persist();
    showResult(n);
    return;
  }
  // Lost: lights out -> (face at the camera) -> blackout -> result
  game.screen = 'failing'; // blocks input until the result shows
  monitor.closePopup();
  monitor.hideTip();
  const ex = n.breach ? (rooms.find((r) => r.id === n.breach.room) || { exhibits: [] }).exhibits.find((e) => e.id === n.breach.exhibit) : null;
  game.cancelFail = playFail(failEl, { artHtml: ex ? peekArtHtml(ex) : '', reduced: !!saved.reduceScare }, () => {
    game.cancelFail = null;
    showResult(n);
  });
}

function showResult(n) {
  show('result');
  renderResult(
    screens.result,
    { cleared: n.state === 'cleared', night: n.number, found: n.found, missed: n.missed, falseReports: n.falseReports },
    {
      onNext: () => startNight(n.number + 1),
      onRetry: () => startNight(n.number),
      onTitle: () => goTitle(),
    },
  );
}

// ---------- monitor actions ----------
function canControl() {
  return game.screen === 'monitor' && game.night && game.night.state === 'playing' && !game.paused;
}

function selectCam(i) {
  if (!canControl() || game.night.locked) return;
  if (i < 0 || i >= rooms.length) return;
  game.cam = i;
}

function stepCam(d) {
  selectCam((game.cam + d + rooms.length) % rooms.length);
}

function report(exId) {
  if (!canControl()) return;
  const res = game.night.report(rooms[game.cam].id, exId);
  if (res === 'fixed' || res === 'repelled') {
    monitor.sweep(performance.now());
    monitor.toast(t(res === 'fixed' ? 'report.fixed' : 'report.repelled'), 'ok');
  } else if (res === 'absent') {
    monitor.toast(t('report.absent'), 'bad');
  } else if (res === 'none') {
    monitor.toast(t('report.none'), 'bad');
  }
}

function setPaused(p) {
  game.paused = p && game.screen === 'monitor';
  pauseEl.classList.toggle('hidden', !game.paused);
  if (game.paused) {
    monitor.closePopup();
    renderPause(
      pauseEl,
      game.night ? game.night.seed : '-',
      {
        onResume: () => setPaused(false),
        onQuit: () => goTitle(),
        onReduceScare: (v) => {
          setReduceScare(v);
          setPaused(true);
        },
      },
      !!saved.reduceScare,
    );
  }
  game.last = performance.now();
}

// ---------- loop ----------
function frame(now) {
  game.raf = requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - game.last) / 1000));
  game.last = now;
  const night = game.night;
  if (!night) return;
  if (!game.paused) {
    for (const ev of night.update(dt * params.fast, rooms[game.cam].id)) {
      if (ev.type === 'tip') monitor.showTip(t(ev.key));
    }
  }
  monitor.update(night, game.cam, now);
  if (night.state !== 'playing') finishNight();
}

function startLoop() {
  stopLoop();
  game.last = performance.now();
  game.raf = requestAnimationFrame(frame);
}

function stopLoop() {
  if (game.raf) cancelAnimationFrame(game.raf);
  game.raf = 0;
}

// ---------- input ----------
window.addEventListener('keydown', (e) => {
  if (game.screen === 'intro' && game.skipIntro && (e.code === 'Enter' || e.code === 'Space')) {
    game.skipIntro();
    return;
  }
  if (game.screen !== 'monitor') return;
  if (e.code === 'Escape') {
    setPaused(!game.paused);
    e.preventDefault();
    return;
  }
  if (game.paused) return;
  const code = e.code;
  if (code === 'ShiftLeft' || code === 'ShiftRight') {
    if (e.repeat) return;
    stepCam(code === 'ShiftLeft' ? -1 : 1);
    return;
  }
  if (code === 'ArrowLeft' || code === 'KeyA') stepCam(-1);
  else if (code === 'ArrowRight' || code === 'KeyD') stepCam(1);
  else {
    const m = /^(?:Digit|Numpad)([1-6])$/.exec(code);
    if (m) selectCam(Number(m[1]) - 1);
    else return;
  }
  e.preventDefault();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.screen === 'monitor' && !game.paused) setPaused(true);
});

applyLangToDocument();
goTitle();
