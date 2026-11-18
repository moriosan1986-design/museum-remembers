// Entry point: screens flow, input, game loop.

import { rooms } from '../data/rooms.js';
import { anomalies, anomalyById } from '../data/anomalies.js';
import { NIGHT_SECONDS, LAST_NIGHT, nightConfig } from '../data/nights.js';
import { cards, cardById } from '../data/archive.js';
import { logs, logFor, lastLog } from '../data/logs.js';
import { t, setLang, getLang, detectLang, setTouchText } from './i18n.js';
import * as storage from './storage.js';
import { parseParams, touchMode, portraitBlocked, pauseForPortrait } from './params.js';
import { randomSeed } from './rng.js';
import { Night } from './night.js';
import { Monitor, explainKey, setTouchLayout } from './camera.js';
import { renderTitle, renderIntro, renderResult, renderPause, renderArchive, logEntries, renderEnding, cardLine, playFail, FAIL_TIMING } from './screens.js';
import { peekArtHtml } from './threat-art.js';
import * as audio from './audio.js';

const SWEEP_MS = 700; // the report sweep line (style.css .sweep.run); the "what it was" line comes after it

const params = parseParams(window.location.search);
if (params.reset) storage.clear();
const saved = storage.load();

setLang(params.lang || saved.lang || detectLang(window.navigator));

const $ = (id) => document.getElementById(id);
const viewportEl = $('viewport');
const stage = $('stage');
const rotateEl = $('rotate'); // "rotate your phone" over everything (touch layout held upright)
const screens = {
  title: $('screen-title'),
  intro: $('screen-intro'),
  monitor: $('screen-monitor'),
  result: $('screen-result'),
};
const pauseEl = $('pause');
// Archive and ending screens (built here, index.html stays as it is)
for (const name of ['archive', 'ending']) {
  const sec = document.createElement('section');
  sec.id = `screen-${name}`;
  sec.className = 'screen';
  stage.insertBefore(sec, pauseEl);
  screens[name] = sec;
}
// Failure sequence layer (over the monitor, under the pause overlay)
const failEl = document.createElement('div');
failEl.className = 'overlay fail-layer hidden';
stage.insertBefore(failEl, pauseEl);

const game = {
  screen: 'title',
  night: null,
  nightNo: params.night || storage.openNights(saved.clearedNight, LAST_NIGHT).slice(-1)[0],
  cam: 0,
  paused: false,
  last: 0,
  raf: 0,
  skipIntro: null,
  cancelFail: null,
  ending: null, // { next, cancel } while the ending plays
  newCards: [], // card ids opened this night
};

// The stage carries the setting as a class: style.css stills small movements with it (the cut wires)
const markReduceScare = () => stage.classList.toggle('reduce-scare', !!saved.reduceScare);
markReduceScare();

function setReduceScare(v) {
  saved.reduceScare = !!v;
  markReduceScare();
  persist();
}

// ---------- sound ----------
const soundOn = () => saved.sound === 'on';
audio.configure({ enabled: soundOn(), level: saved.volume });

// Called from clicks (user gesture): starts / stops the AudioContext right away
function setSound(s) {
  saved.sound = s === 'on' ? 'on' : 'off';
  persist();
  audio.setEnabled(soundOn());
}

function setVolume(v) {
  audio.setLevel(v);
  saved.volume = audio.getLevel();
  persist();
}

// A saved "sound on" still needs a user gesture before the browser lets the audio start
for (const type of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(type, () => audio.unlock(), { capture: true });

function persist() {
  storage.save(saved);
}

function applyLangToDocument() {
  document.documentElement.lang = getLang();
  document.title = t('title.name');
  rotateEl.querySelector('.rotate-text').textContent = t('rotate.text');
}

// ---------- scaling, touch layout ----------
// touch  : phones held sideways (finger, short side under 600 px; ?touch=1 / 0 forces it) -> <html class="touch">
// blocked: touch layout held upright -> only "rotate your phone" shows, the night stops as when paused
const view = { touch: false, blocked: false, booted: false };

// The stage (1280 x 720) scaled to fit inside #viewport (100dvh high, minus the safe-area insets of a notch)
function fit() {
  const cs = window.getComputedStyle(viewportEl);
  const pad = (k) => parseFloat(cs[k]) || 0;
  const w = viewportEl.clientWidth - pad('paddingLeft') - pad('paddingRight');
  const h = viewportEl.clientHeight - pad('paddingTop') - pad('paddingBottom');
  const s = Math.min(w / 1280, h / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  updateTouch();
}

function updateTouch() {
  const size = { width: window.innerWidth, height: window.innerHeight };
  const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const touch = touchMode(params.touch, { coarse, ...size });
  if (touch !== view.touch) {
    view.touch = touch;
    document.documentElement.classList.toggle('touch', touch);
    setTouchLayout(touch);
    setTouchText(touch);
    if (view.booted) relayoutScreens();
  }
  view.blocked = portraitBlocked(touch, size);
  rotateEl.classList.toggle('hidden', !view.blocked);
  if (pauseForPortrait({ blocked: view.blocked, screen: game.screen, paused: game.paused })) setPaused(true);
}

// The touch layout went on / off: draw again what shows its plaques or its words
function relayoutScreens() {
  monitor.relayout();
  monitor.applyText();
  if (game.paused) setPaused(true);
  else if (game.screen === 'title') goTitle();
}

for (const type of ['resize', 'orientationchange', 'fullscreenchange']) window.addEventListener(type, fit);
if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
if (window.matchMedia) {
  const mq = window.matchMedia('(pointer: coarse)');
  if (mq.addEventListener) mq.addEventListener('change', fit);
}

// Touch layout: "Start" / "Begin the shift" try full screen, then landscape. Both often fail
// (iPhone Safari, the itch.io iframe…): that is fine, nothing is shown, play goes on as it is.
function tryFullscreen() {
  if (!view.touch) return;
  try {
    const el = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    Promise.resolve(req.call(el))
      .then(() => {
        const o = window.screen && window.screen.orientation;
        if (o && o.lock) return o.lock('landscape');
        return null;
      })
      .catch(() => {});
  } catch (e) {
    // not allowed here
  }
}

// no long-press menu (save image…) in the touch layout
window.addEventListener('contextmenu', (e) => {
  if (view.touch) e.preventDefault();
});

// ---------- screens ----------
function show(name) {
  game.screen = name;
  for (const [k, el] of Object.entries(screens)) el.classList.toggle('active', k === name);
}

function stopEnding() {
  if (game.ending) game.ending.cancel();
  game.ending = null;
}

function goArchive() {
  show('archive');
  renderArchive(screens.archive, {
    cards,
    opened: saved.cards,
    logs: logEntries(logs, lastLog, { readable: (n) => storage.logReadable(saved, n), trueEnding: saved.trueEnding === true }),
    onClose: () => goTitle(),
  });
}

function goTitle() {
  stopLoop();
  stopFail();
  stopEnding();
  setPaused(false);
  game.night = null;
  show('title');
  sound.reset();
  audio.resetScene();
  audio.startAmbience();
  audio.setTitleCreaks(true);
  renderTitle(screens.title, {
    lang: getLang(),
    sound: saved.sound,
    volume: audio.getLevel(),
    onVolume: (v) => {
      setVolume(v);
      goTitle();
    },
    reduceScare: !!saved.reduceScare,
    onReduceScare: (v) => {
      setReduceScare(v);
      goTitle();
    },
    clearedNight: saved.clearedNight || 0,
    startNight: game.nightNo,
    nights: storage.openNights(saved.clearedNight, LAST_NIGHT),
    onPickNight: (n) => {
      game.nightNo = n;
      goTitle();
    },
    cards: saved.cards,
    cardTotal: cards.length,
    endings: saved.endings,
    trueEnding: !!saved.trueEnding,
    onArchive: () => goArchive(),
    onStart: () => {
      tryFullscreen(); // in the tap itself (browsers allow it only from a user gesture)
      startNight(game.nightNo);
    },
    onLang: (l) => {
      setLang(l);
      saved.lang = getLang();
      persist();
      applyLangToDocument();
      goTitle();
    },
    onSound: (s) => {
      setSound(s);
      goTitle();
    },
  });
}

function startNight(n) {
  stopFail();
  audio.setTitleCreaks(false);
  audio.resetScene();
  audio.startAmbience();
  game.nightNo = n;
  // the night's log page is shown now: from here on the archive can show it again
  if (logFor(n) && storage.addUnique(saved, 'logsRead', n)) persist();
  show('intro');
  game.skipIntro = renderIntro(
    screens.intro,
    n,
    () => {
      game.skipIntro = null;
      tryFullscreen(); // "Begin the shift" (from a timer it is simply refused)
      beginMonitor(n);
    },
    logFor(n),
  );
}

const monitor = new Monitor(screens.monitor, {
  rooms,
  onSelectCam: (i) => selectCam(i),
  onStep: (d) => stepCam(d),
  onReport: (exId) => report(exId),
  onChoose: (c) => choose(c),
  onPause: () => setPaused(true),
  onArchive: () => pressArchive(),
});

// Night events -> sounds (or, with no sound, the waveform mark)
const sound = audio.createSoundDirector({
  rooms,
  cue: (pan) => monitor.showCue(pan),
  isOn: soundOn,
  reduced: () => !!saved.reduceScare,
  failDelay: (FAIL_TIMING.lightsOut + FAIL_TIMING.pause) / 1000,
});

function beginMonitor(n) {
  sound.reset();
  const seed = params.seed || randomSeed();
  game.night = new Night({
    number: n,
    config: nightConfig(n),
    rooms,
    anomalies,
    seed,
    nightSeconds: NIGHT_SECONDS,
    seenTheory: saved.seenTheory,
    seenPlain: saved.seenPlain,
    firstRun: storage.firstRun(saved, LAST_NIGHT),
  });
  game.newCards = [];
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
  n.stopArchive();
  if (n.state === 'cleared') {
    rememberShown(n); // before clearedNight / endings: the first run is over only after this night
    saved.clearedNight = Math.max(saved.clearedNight || 0, n.number);
    storage.recordClear(saved, n.number, n.duty); // duty record: the last clear of the night counts
    if (n.choice) storage.addUnique(saved, 'endings', n.choice);
    persist();
    game.nightNo = Math.min(LAST_NIGHT, n.number + 1); // the title offers the next night
    if (n.choice) showEnding(n.choice);
    else showResult(n);
    return;
  }
  storage.recordFail(saved, n.number); // duty record: one more night played again
  persist();
  // Lost: lights out -> (face at the camera) -> blackout -> result
  game.screen = 'failing'; // blocks input until the result shows
  monitor.closePopup();
  monitor.hideTip();
  const ex = n.breach ? (rooms.find((r) => r.id === n.breach.room) || { exhibits: [] }).exhibits.find((e) => e.id === n.breach.exhibit) : null;
  game.cancelFail = playFail(failEl, { artHtml: ex ? peekArtHtml(ex, undefined, n.breach) : '', reduced: !!saved.reduceScare }, () => {
    game.cancelFail = null;
    showResult(n);
  });
}

function showResult(n) {
  show('result');
  renderResult(
    screens.result,
    {
      cleared: n.state === 'cleared',
      night: n.number,
      found: n.found,
      missed: n.missed,
      falseReports: n.falseReports,
      cards: game.newCards.map(cardById).filter(Boolean),
      last: n.number >= LAST_NIGHT,
    },
    {
      onNext: () => startNight(n.number + 1),
      onRetry: () => startNight(n.number),
      onTitle: () => goTitle(),
    },
  );
}

// Night 5: dawn line for the choice -> shared line -> the ending's name -> duty record
// -> (all cards open, e.g. 17 / 17 (the number of cards in data/archive.js): R's last entry, TRUE ENDING) -> credits -> title.
// The cards are counted now, as night 5 is cleared (cards completed later show it on the next clear).
function showEnding(choice) {
  const archive = { n: cards.filter((c) => saved.cards.includes(c.id)).length, total: cards.length };
  playEnding(choice, {
    totals: storage.dutyTotals(saved, LAST_NIGHT),
    archive,
    lastLog,
    foundPlaque: saved.foundPlaque === true,
    onTrueEnding: () => {
      saved.trueEnding = true;
      persist();
    },
  });
}

function playEnding(choice, opts) {
  show('ending');
  game.ending = renderEnding(
    screens.ending,
    choice,
    () => {
      game.ending = null;
      goTitle();
    },
    opts,
  );
}

// ?ending=1 | 2 | true: that ending right away, with sample numbers. The save is not touched.
const DEBUG_TOTALS = { found: 38, missed: 4, falseReports: 3, retries: 2, archiveUses: 9 };
function showDebugEnding(which) {
  const full = which === 'true';
  playEnding(full ? 'restore' : which, {
    totals: DEBUG_TOTALS,
    archive: { n: full ? cards.length : cards.length - 3, total: cards.length },
    lastLog,
  });
}

// First fix of a theory anomaly -> its archive card opens (one line on the monitor, play goes on)
function openCards() {
  for (const id of game.night.fixedTheory) {
    if (!storage.addUnique(saved, 'cards', id)) continue;
    persist();
    game.newCards.push(id);
    const card = cardById(id);
    if (card) monitor.showCard(cardLine(card));
    sound.onCard();
  }
}

// Anomalies that appeared in a cleared night are remembered across nights (unseen ones come first; in the first
// run they never come again). Called as the night is cleared: a lost night's anomalies may come again on the retry.
// The caller saves.
function rememberShown(n) {
  for (const id of n.shown) {
    const def = anomalies.find((a) => a.id === id);
    if (def) storage.addUnique(saved, def.kind === 'theory' ? 'seenTheory' : 'seenPlain', def.id);
  }
}

// ---------- monitor actions ----------
function canControl() {
  return game.screen === 'monitor' && game.night && game.night.state === 'playing' && !game.paused;
}

function selectCam(i) {
  if (!canControl() || game.night.locked) return;
  if (i < 0 || i >= rooms.length) return;
  if (i !== game.cam) {
    sound.onCamSwitch();
    game.night.stopArchive(); // switching cameras ends the daytime record photo (the use is not given back)
  }
  game.cam = i;
}

// Daytime record photo: one press (button / Space) shows it for photoSeconds and spends one use.
// Pressing again while it is on screen, or where it cannot be used, does nothing.
function pressArchive() {
  const night = game.night;
  if (!night || !canControl() || night.archiveRoom !== null) return;
  if (night.startArchive(rooms[game.cam].id)) {
    monitor.closePopup();
    sound.onCamSwitch(); // a short click, like the camera switch
  }
}

function stepCam(d) {
  selectCam((game.cam + d + rooms.length) % rooms.length);
}

function report(exId) {
  if (!canControl()) return;
  const res = game.night.report(rooms[game.cam].id, exId);
  sound.onReport(res);
  if (res === 'fixed' || res === 'repelled') {
    monitor.sweep(performance.now());
    monitor.toast(t(res === 'fixed' ? 'report.fixed' : 'report.repelled'), 'ok');
    // what it was, once the sweep has passed (then the card line, if a card opens)
    if (res === 'fixed' && game.night.lastDef) monitor.showLine(t(explainKey(game.night.lastDef)), 2000, SWEEP_MS);
    openCards();
  } else if (res === 'absent') {
    monitor.toast(t('report.absent'), 'bad');
  } else if (res === 'fixture') {
    // a fixture with its own answer (the guard's plaque): neither right nor wrong, the usual colour
    const fx = game.night.lastFixture;
    monitor.toast(t(fx.note), '', 3000); // a whole sentence: a little longer than "No anomaly"
    if (fx.flag && saved[fx.flag] !== true) {
      saved[fx.flag] = true;
      persist();
    }
  } else if (res === 'none') {
    monitor.toast(t('report.none'), 'bad');
  }
}

// The answer to the unknown shape (night 5): either one goes to 6:00
function choose(c) {
  if (!canControl()) return;
  if (game.night.choose(c)) {
    audio.resetScene(); // the choice ends the unknown tone, then the dawn sounds
    sound.onEvent({ type: 'cleared' });
  }
}

function setPaused(p) {
  game.paused = p && game.screen === 'monitor';
  pauseEl.classList.toggle('hidden', !game.paused);
  if (game.paused) {
    if (game.night) game.night.stopArchive();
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
        onSound: (s) => {
          setSound(s);
          setPaused(true);
        },
        onVolume: (v) => {
          setVolume(v);
          setPaused(true);
        },
      },
      !!saved.reduceScare,
      { on: soundOn(), volume: audio.getLevel() },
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
  // held upright (also when the night began behind "rotate your phone"): stopped as when paused
  if (pauseForPortrait({ blocked: view.blocked, screen: game.screen, paused: game.paused })) setPaused(true);
  if (!game.paused) {
    const viewed = rooms[game.cam].id;
    const events = night.update(dt * params.fast, viewed);
    for (const ev of events) {
      if (ev.type === 'tip') monitor.showTip(t(ev.key));
      if (ev.type === 'hint' && ev.tip) monitor.showTip(t(ev.tip));
      if (ev.type === 'missed') {
        const def = anomalyById(ev.id);
        const cam = rooms.findIndex((r) => r.id === ev.room) + 1;
        if (def && cam > 0) monitor.noteMissed(t('hud.missed', { n: cam, type: t(`type.${def.effect.type}`) }), now);
      }
      if (ev.type === 'unknown') {
        monitor.closePopup();
        monitor.hideTip();
        sound.onUnknown(); // the unknown shape's tone (every other sound fades out)
      }
      if (ev.type === 'cleared' && night.unknown) audio.resetScene(); // dawn ends the tone
    }
    sound.onEvents(events.filter((ev) => ev.type !== 'unknown')); // already started above
    sound.update(dt, night, viewed);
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
    e.preventDefault();
    game.skipIntro();
    return;
  }
  if (game.screen === 'ending' && game.ending && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    game.ending.next();
    return;
  }
  if (game.screen === 'archive' && e.code === 'Escape') {
    goTitle();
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
  if (code === 'Space') {
    // one press: daytime record (also keeps a focused button from being pressed by Space).
    // Key repeat while held down does not spend more uses.
    e.preventDefault();
    if (!e.repeat) pressArchive();
    return;
  }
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

// a focused button must not be clicked by letting go of Space either
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' && game.screen === 'monitor') e.preventDefault();
});

document.addEventListener('visibilitychange', () => {
  audio.setHidden(document.hidden);
  if (document.hidden && game.screen === 'monitor' && !game.paused) setPaused(true);
});

applyLangToDocument();
fit();
view.booted = true;
if (params.ending) showDebugEnding(params.ending);
else goTitle();
