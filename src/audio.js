// Sound: everything is synthesised with the Web Audio API (oscillators, noise, filters, gains).
// No audio files, no libraries. Without an AudioContext (node, old browsers) every function is a no-op.
//
// Game code only calls the play* functions (or the SoundDirector below) when something happens.
// Tune by editing the numbers in SOUND / MIX only.

import { createRng, randomSeed } from './rng.js';

// ---------- tuning (volumes are relative to the air conditioning = 1) ----------
export const MIX = {
  levels: [0.35, 0.65, 1.0], // master volume for the 3 steps (low / mid / high)
  defaultLevel: 1,
  base: 0.5, // overall gain before the limiter
  limiter: { threshold: -14, knee: 8, ratio: 12, attack: 0.003, release: 0.25 },
};

export const SOUND = {
  air: { vol: 0.16, lowpass: 170, humHz: 55, humVol: 0.018, hum2Vol: 0.006, wobbleHz: 0.07, fade: 1.2 },
  camSwitch: { vol: 0.22, clickHz: 1900, clickSec: 0.012, noiseSec: 0.06, noiseHz: 3200 },
  creak: { vol: 0.11, minSec: 0.4, maxSec: 1.2, minHz: 80, maxHz: 150, band: 750, distance: 1400, scrapeChance: 0.3 },
  drag: { vol: 0.42, minSec: 1.5, maxSec: 2.5, lowpass: 420, rumbleHz: 42, panScale: 0.6 },
  step: { vol: 0.32, nearVol: 0.6, hz: 75, lowpass: 380, nearLowpass: 650, everySec: 1.5, nearEverySec: 0.85, jitter: 0.15 },
  reportOk: { vol: 0.14, fromHz: 420, toHz: 1500, sweepSec: 0.22, confirmHz: [880, 1320] },
  reportBad: { vol: 0.12, hz: 110, detune: 6, sec: 0.32, lowpass: 650 },
  noise: { vol: 0.07, band: 2400 },
  static: { vol: 0.03, highpass: 900 },
  page: { vol: 0.14, sec: 0.14 },
  chime: { vol: 0.12, hz: 196, decay: 2.6, finalDecay: 6, lowpass: 1800, partials: [1, 2.0, 2.76, 5.4], echoSec: 0.38, echoFeedback: 0.42 },
  fail: { impactVol: 1.0, clusterVol: 0.22, cluster: [61.7, 65.4, 69.3, 92.5], decay: 3.2, reducedVol: 0.16, reducedHz: [55, 58.3], reducedSec: 4.5 },
  dawn: { vol: 0.12, chord: [261.63, 329.63, 392.0, 587.33], attack: 1.0, decay: 4.5, airFade: 1.5 },
  unknown: { vol: 0.07, hz: 1318.5, overtoneHz: 1975.5, overtoneVol: 0.015, fadeIn: 2.0, othersFade: 1.5 },
  title: { creakMinSec: 14, creakMaxSec: 32, creakScale: 0.7 },
};

// Audio randomness is its own stream: it never touches the game seed.
const rng = createRng(randomSeed());

// ---------- state ----------
let ctx = null;
let failed = false; // creating the context failed once -> stay silent
let enabled = false;
let level = MIX.defaultLevel;
let hidden = false;
let master = null; // volume (3 steps)
let world = null; // every ordinary sound goes through here (the unknown figure fades it out)
let solo = null; // the unknown figure's tone
let noiseBuf = null;
let air = null; // running air conditioning nodes
let airWanted = false;
let staticNode = null;
let unknownNode = null;
let titleTimer = null;
let titleWanted = false;

function getCtor() {
  const g = typeof globalThis !== 'undefined' ? globalThis : {};
  return g.AudioContext || g.webkitAudioContext || null;
}

function build() {
  if (ctx || failed) return !!ctx;
  const Ctor = getCtor();
  if (!Ctor) {
    failed = true;
    return false;
  }
  try {
    ctx = new Ctor();
    const L = MIX.limiter;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = L.threshold;
    comp.knee.value = L.knee;
    comp.ratio.value = L.ratio;
    comp.attack.value = L.attack;
    comp.release.value = L.release;
    master = ctx.createGain();
    master.gain.value = MIX.levels[level] * MIX.base;
    world = ctx.createGain();
    solo = ctx.createGain();
    world.connect(comp);
    solo.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // iOS: a silent buffer played inside the user gesture unlocks the output
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    src.connect(ctx.destination);
    src.start(0);
  } catch (e) {
    ctx = null;
    failed = true;
    return false;
  }
  return true;
}

function live() {
  return !!ctx && enabled;
}

const errors = []; // last swallowed errors (npm test reads them)

function safe(fn) {
  return (...args) => {
    try {
      return fn(...args);
    } catch (e) {
      // sound must never break the game
      if (errors.length < 20) errors.push(String((e && e.message) || e));
      return undefined;
    }
  };
}

export const audioErrors = () => errors.slice();

function syncRunning() {
  if (!ctx) return;
  const run = enabled && !hidden;
  try {
    if (run && ctx.state !== 'running') ctx.resume();
    else if (!run && ctx.state === 'running') ctx.suspend();
  } catch (e) {
    // ignore
  }
}

// ---------- node helpers ----------
const now = () => ctx.currentTime;

function gain(v = 0) {
  const g = ctx.createGain();
  g.gain.value = v;
  return g;
}

function filter(type, freq, q = 0.7) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

function osc(type, freq) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  return o;
}

// White noise (looped buffer; one-shots are cut by their stop time)
function noise() {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  return s;
}

// Output to the world bus, panned -1 (left) .. 1 (right). Falls back to centre without StereoPanner.
function out(pan = 0, bus = world) {
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(bus);
    return p;
  }
  return bus;
}

// Attack / release envelope on a gain node
function env(g, t0, peak, attack, hold, release) {
  const p = g.gain;
  p.cancelScheduledValues(t0);
  p.setValueAtTime(0.0001, t0);
  p.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + attack);
  p.setValueAtTime(Math.max(0.0002, peak), t0 + attack + hold);
  p.exponentialRampToValueAtTime(0.0001, t0 + attack + hold + release);
  return t0 + attack + hold + release;
}

function startStop(nodes, t0, t1) {
  for (const n of nodes) {
    n.start(t0);
    n.stop(t1 + 0.05);
  }
}

function fadeOutStop(g, nodes, sec) {
  const t = now();
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.02, sec));
  for (const n of nodes) {
    try {
      n.stop(t + sec + 0.05);
    } catch (e) {
      // already stopped
    }
  }
}

// ---------- settings ----------
export const configure = safe(({ enabled: on = false, level: lv = MIX.defaultLevel } = {}) => {
  enabled = !!on;
  level = clampLevel(lv);
});

function clampLevel(lv) {
  const n = Math.round(Number(lv));
  return Number.isFinite(n) ? Math.max(0, Math.min(MIX.levels.length - 1, n)) : MIX.defaultLevel;
}

// Call from a user gesture (click / key / touch): creates or resumes the AudioContext.
export const unlock = safe(() => {
  if (!enabled) return;
  if (build()) {
    syncRunning();
    applyWanted();
  }
});

export const setEnabled = safe((on) => {
  enabled = !!on;
  if (enabled) unlock();
  else syncRunning();
});

export const isEnabled = () => enabled;

export const setLevel = safe((lv) => {
  level = clampLevel(lv);
  if (!ctx) return;
  const t = now();
  master.gain.cancelScheduledValues(t);
  master.gain.setTargetAtTime(MIX.levels[level] * MIX.base, t, 0.05);
});

export const getLevel = () => level;

// Tab in the background -> stop, back -> resume
export const setHidden = safe((h) => {
  hidden = !!h;
  syncRunning();
});

// Things that should keep running once the context exists
function applyWanted() {
  if (airWanted && !air) startAir();
  if (titleWanted) scheduleTitleCreak();
}

// ---------- continuous sounds ----------
function startAir() {
  if (!live() || air) return;
  const S = SOUND.air;
  const g = gain(0.0001);
  g.connect(world);
  const n = noise();
  const lp = filter('lowpass', S.lowpass, 0.5);
  n.connect(lp).connect(g);
  const hum = osc('sine', S.humHz);
  const humG = gain(S.humVol / S.vol);
  hum.connect(humG).connect(g);
  const hum2 = osc('sine', S.humHz * 2);
  const hum2G = gain(S.hum2Vol / S.vol);
  hum2.connect(hum2G).connect(g);
  // slow wobble of the hum
  const lfo = osc('sine', S.wobbleHz);
  const lfoG = gain((S.humVol / S.vol) * 0.4);
  lfo.connect(lfoG).connect(humG.gain);
  const nodes = [n, hum, hum2, lfo];
  for (const x of nodes) x.start();
  const t = now();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(S.vol, t + S.fade);
  air = { g, nodes };
}

// Air conditioning: on the title and during the night
export const startAmbience = safe(() => {
  airWanted = true;
  startAir();
});

export const stopAmbience = safe((fadeSec = 0.3) => {
  airWanted = false;
  if (!air || !ctx) {
    air = null;
    return;
  }
  fadeOutStop(air.g, air.nodes, fadeSec);
  air = null;
});

// Quiet hiss while the camera on screen shows NO SIGNAL
export const setStatic = safe((on) => {
  if (!on) {
    if (staticNode && ctx) fadeOutStop(staticNode.g, staticNode.nodes, 0.08);
    staticNode = null;
    return;
  }
  if (!live() || staticNode) return;
  const S = SOUND.static;
  const g = gain(0.0001);
  g.connect(world);
  const n = noise();
  n.connect(filter('highpass', S.highpass)).connect(g);
  n.start();
  g.gain.setTargetAtTime(S.vol, now(), 0.03);
  staticNode = { g, nodes: [n] };
});

// Title: now and then a creak far away
function scheduleTitleCreak() {
  if (titleTimer || !live() || typeof setTimeout !== 'function') return;
  const S = SOUND.title;
  titleTimer = setTimeout(() => {
    titleTimer = null;
    if (!titleWanted) return;
    creak(rng.range(-0.9, 0.9), S.creakScale);
    scheduleTitleCreak();
  }, rng.range(S.creakMinSec, S.creakMaxSec) * 1000);
}

export const setTitleCreaks = safe((on) => {
  titleWanted = !!on;
  if (!on) {
    if (titleTimer) clearTimeout(titleTimer);
    titleTimer = null;
    return;
  }
  scheduleTitleCreak();
});

// Back to a normal scene: other sounds audible again, special drones stopped
export const resetScene = safe(() => {
  setStatic(false);
  if (!ctx) {
    unknownNode = null;
    return;
  }
  if (unknownNode) fadeOutStop(unknownNode.g, unknownNode.nodes, 0.3);
  unknownNode = null;
  const t = now();
  world.gain.cancelScheduledValues(t);
  world.gain.setTargetAtTime(1, t, 0.05);
});

export const stopAll = safe(() => {
  stopAmbience(0.1);
  setTitleCreaks(false);
  resetScene();
});

// ---------- one-shot sounds ----------
// Camera switch: a short click and a little noise
export const playCamSwitch = safe(() => {
  if (!live()) return;
  const S = SOUND.camSwitch;
  const t = now();
  const g = gain();
  g.connect(world);
  const o = osc('square', S.clickHz);
  o.connect(g);
  startStop([o], t, env(g, t, S.vol, 0.001, 0.002, S.clickSec));
  const ng = gain();
  ng.connect(world);
  const n = noise();
  n.connect(filter('bandpass', S.noiseHz, 0.8)).connect(ng);
  startStop([n], t, env(ng, t, S.vol * 0.4, 0.003, 0.01, S.noiseSec));
});

function creak(pan, scale = 1) {
  if (!live()) return;
  const S = SOUND.creak;
  const t = now();
  const dur = rng.range(S.minSec, S.maxSec);
  const g = gain();
  g.connect(out(pan));
  const far = filter('lowpass', S.distance * rng.range(0.85, 1.15));
  far.connect(g);
  if (rng.next() < S.scrapeChance) {
    // something scraping: noise through a moving band
    const n = noise();
    const bp = filter('bandpass', S.band * rng.range(0.7, 1.3), 3);
    bp.frequency.setValueAtTime(bp.frequency.value, t);
    bp.frequency.linearRampToValueAtTime(bp.frequency.value * rng.range(0.6, 1.4), t + dur);
    n.connect(bp).connect(far);
    startStop([n], t, env(g, t, S.vol * scale * 1.4, dur * 0.25, dur * 0.4, dur * 0.35));
    return;
  }
  // wood creak: a rough low tone that judders in pitch and level
  const base = rng.range(S.minHz, S.maxHz);
  const o = osc('sawtooth', base);
  o.frequency.setValueAtTime(base, t);
  o.frequency.linearRampToValueAtTime(base * rng.range(0.8, 1.25), t + dur);
  const judder = osc('square', rng.range(14, 32));
  const jG = gain(base * 0.06);
  judder.connect(jG).connect(o.frequency);
  const am = gain(0.6);
  const amL = osc('sine', rng.range(18, 40));
  const amG = gain(0.4);
  amL.connect(amG).connect(am.gain);
  o.connect(filter('bandpass', S.band * rng.range(0.8, 1.2), 5)).connect(am).connect(far);
  startStop([o, judder, amL], t, env(g, t, S.vol * scale, dur * 0.2, dur * 0.5, dur * 0.3));
}

// An anomaly appears: a distant creak / scrape. pan: -1 (CAM 1) .. 1 (CAM 5)
export const playCreak = safe((pan = 0) => creak(pan));

// An exhibit leaves its pedestal: something heavy dragged over the floor (closer than a creak)
export const playDrag = safe((pan = 0) => {
  if (!live()) return;
  const S = SOUND.drag;
  const t = now();
  const dur = rng.range(S.minSec, S.maxSec);
  const g = gain();
  g.connect(out(pan * S.panScale));
  const n = noise();
  const lp = filter('lowpass', S.lowpass, 1.2);
  const am = gain(0.5);
  const lfo = osc('sine', rng.range(4, 7));
  const lfoG = gain(0.45);
  lfo.connect(lfoG).connect(am.gain);
  n.connect(lp).connect(am).connect(g);
  const rumble = osc('sine', S.rumbleHz * rng.range(0.9, 1.1));
  const rG = gain(0.5);
  rumble.connect(rG).connect(g);
  startStop([n, lfo, rumble], t, env(g, t, S.vol, 0.25, dur - 0.65, 0.4));
});

// One heavy footstep in the corridor. near: at the door (louder, less muffled)
export const playFootstep = safe((near = false) => {
  if (!live()) return;
  const S = SOUND.step;
  const t = now();
  const g = gain();
  g.connect(world);
  const vol = (near ? S.nearVol : S.vol) * rng.range(0.85, 1.1);
  const o = osc('sine', S.hz * rng.range(0.9, 1.1));
  o.frequency.setValueAtTime(o.frequency.value, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.18);
  o.connect(g);
  const n = noise();
  const ng = gain(0.5);
  n.connect(filter('lowpass', near ? S.nearLowpass : S.lowpass)).connect(ng).connect(g);
  startStop([o, n], t, env(g, t, vol, 0.008, 0.03, 0.25));
});

// Report fixed something: a short rising scan and a small confirm tone
export const playReportOk = safe(() => {
  if (!live()) return;
  const S = SOUND.reportOk;
  const t = now();
  const g = gain();
  g.connect(world);
  const o = osc('sine', S.fromHz);
  o.frequency.setValueAtTime(S.fromHz, t);
  o.frequency.exponentialRampToValueAtTime(S.toHz, t + S.sweepSec);
  o.connect(g);
  startStop([o], t, env(g, t, S.vol * 0.6, 0.02, S.sweepSec - 0.06, 0.06));
  S.confirmHz.forEach((hz, i) => {
    const t1 = t + S.sweepSec + 0.05 + i * 0.09;
    const cg = gain();
    cg.connect(world);
    const c = osc('sine', hz);
    c.connect(cg);
    startStop([c], t1, env(cg, t1, S.vol, 0.005, 0.04, 0.08));
  });
});

// Wrong report: a short low buzzer (not loud)
export const playReportBad = safe(() => {
  if (!live()) return;
  const S = SOUND.reportBad;
  const t = now();
  const g = gain();
  g.connect(world);
  const lp = filter('lowpass', S.lowpass);
  lp.connect(g);
  const a = osc('square', S.hz);
  const b = osc('square', S.hz + S.detune);
  a.connect(lp);
  b.connect(lp);
  startStop([a, b], t, env(g, t, S.vol, 0.01, S.sec - 0.07, 0.06));
});

// Picture noise burst
export const playNoise = safe((sec = 0.4) => {
  if (!live()) return;
  const S = SOUND.noise;
  const t = now();
  const d = Math.max(0.1, Math.min(2, Number(sec) || 0.4));
  const g = gain();
  g.connect(world);
  const n = noise();
  n.connect(filter('bandpass', S.band, 0.5)).connect(g);
  startStop([n], t, env(g, t, S.vol, 0.01, d - 0.06, 0.05));
});

// Theory card opens: a paper flick
export const playPage = safe(() => {
  if (!live()) return;
  const S = SOUND.page;
  const t = now();
  [0, 0.06].forEach((off, i) => {
    const t1 = t + off;
    const g = gain();
    g.connect(world);
    const n = noise();
    const bp = filter('bandpass', 1500, 1.5);
    bp.frequency.setValueAtTime(1500, t1);
    bp.frequency.exponentialRampToValueAtTime(4200, t1 + S.sec);
    n.connect(bp).connect(g);
    startStop([n], t1, env(g, t1, S.vol * (i ? 0.6 : 1), 0.01, S.sec * 0.3, S.sec * 0.6));
  });
});

// Distant grandfather clock, once. final (6:00): longer, with an echo tail
export const playChime = safe((final = false) => {
  if (!live()) return;
  const S = SOUND.chime;
  const t = now();
  const decay = final ? S.finalDecay : S.decay;
  const g = gain(1);
  const lp = filter('lowpass', S.lowpass);
  lp.connect(g);
  g.connect(world);
  if (final) {
    const delay = ctx.createDelay(1);
    delay.delayTime.value = S.echoSec;
    const fb = gain(S.echoFeedback);
    g.connect(delay);
    delay.connect(fb).connect(delay);
    delay.connect(world);
    // the echo loop dies out by itself; disconnect later to free it
    if (typeof setTimeout === 'function') setTimeout(() => safe(() => g.disconnect())(), (decay + 4) * 1000);
  }
  const nodes = [];
  S.partials.forEach((m, i) => {
    const pg = gain();
    pg.connect(lp);
    const o = osc('sine', S.hz * m);
    o.connect(pg);
    const end = env(pg, t, S.vol / (i + 1), 0.005, 0, decay / (1 + i * 0.6));
    o.start(t);
    o.stop(end + 0.05);
    nodes.push(o);
  });
});

// Failure: the air stops, silence, then (after delaySec) a low hit and a dissonant cluster.
// reduced (reduce jump scares): no hit, only a low tone fading out slowly.
export const playFail = safe((reduced = false, delaySec = 1) => {
  stopAmbience(0.4);
  setStatic(false);
  if (!live()) return;
  const S = SOUND.fail;
  const t = now() + Math.max(0, delaySec);
  if (reduced) {
    const g = gain();
    g.connect(world);
    const os = S.reducedHz.map((hz) => osc('sine', hz));
    os.forEach((o) => o.connect(g));
    startStop(os, t, env(g, t, S.reducedVol, 0.6, 0.4, S.reducedSec));
    return;
  }
  const g = gain();
  g.connect(world);
  const n = noise();
  n.connect(filter('lowpass', 220)).connect(g);
  const thump = osc('sine', 52);
  thump.frequency.setValueAtTime(52, t);
  thump.frequency.exponentialRampToValueAtTime(28, t + 0.8);
  thump.connect(g);
  startStop([n, thump], t, env(g, t, S.impactVol, 0.005, 0.08, 1.4));
  const cg = gain();
  const clp = filter('lowpass', 900);
  clp.connect(cg);
  cg.connect(world);
  const cl = S.cluster.map((hz) => osc('sawtooth', hz));
  cl.forEach((o) => o.connect(clp));
  startStop(cl, t, env(cg, t, S.clusterVol, 0.02, 0.4, S.decay));
});

// 6:00 cleared: the air fades out, one soft chord
export const playDawn = safe(() => {
  const S = SOUND.dawn;
  stopAmbience(S.airFade);
  setStatic(false);
  if (!live()) return;
  const t = now() + 0.3;
  const g = gain();
  g.connect(world);
  const lp = filter('lowpass', 2200);
  lp.connect(g);
  const os = S.chord.map((hz, i) => {
    const o = osc(i % 2 ? 'sine' : 'triangle', hz);
    o.detune.value = rng.range(-4, 4);
    o.connect(lp);
    return o;
  });
  startStop(os, t, env(g, t, S.vol, S.attack, 0.6, S.decay));
});

// Night 5, 5:30: every other sound fades away, only a high clear tone stays (until resetScene)
export const playUnknown = safe(() => {
  stopAmbience(SOUND.unknown.othersFade);
  setStatic(false);
  if (!ctx) return;
  const S = SOUND.unknown;
  const t = now();
  world.gain.cancelScheduledValues(t);
  world.gain.setValueAtTime(world.gain.value, t);
  world.gain.linearRampToValueAtTime(0, t + S.othersFade);
  if (!live() || unknownNode) return;
  const g = gain(0.0001);
  g.connect(solo);
  const a = osc('sine', S.hz);
  const b = osc('sine', S.overtoneHz);
  const bg = gain(S.overtoneVol / S.vol);
  a.connect(g);
  b.connect(bg).connect(g);
  a.start(t);
  b.start(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(S.vol, t + S.fadeIn);
  unknownNode = { g, nodes: [a, b] };
});

// ---------- rooms -> left / right ----------
const PAN_SPREAD = 0.8;

// CAM 1..5 from left (-0.8) to right (0.8). The corridor (and unknown rooms) are in the centre.
export function panForRoom(roomId, rooms) {
  const list = (rooms || []).filter((r) => !r.corridor);
  const i = list.findIndex((r) => r.id === roomId);
  if (i < 0 || list.length < 2) return 0;
  return -PAN_SPREAD + (2 * PAN_SPREAD * i) / (list.length - 1);
}

// ---------- game events -> sounds ----------
export const sfx = {
  playCamSwitch,
  playCreak,
  playDrag,
  playFootstep,
  playReportOk,
  playReportBad,
  playNoise,
  playPage,
  playChime,
  playFail,
  playDawn,
  playUnknown,
  setStatic,
};

// Turns what happens in a night into sounds.
//  sfx      : the sound functions (tests pass a recorder)
//  cue      : (pan) => void, the small waveform mark shown instead of the sound when sound is off
//  isOn     : () => boolean, sound setting
//  reduced  : () => boolean, "reduce jump scares"
//  failDelay: seconds of silence before the failure hit
export function createSoundDirector({ sfx: s = sfx, cue = () => {}, rooms = [], isOn = () => false, reduced = () => false, failDelay = 1 } = {}) {
  const corridor = (rooms.find((r) => r.corridor) || {}).id || null;
  let stepIn = 0;
  let hour = 0;
  let statics = false;
  const call = (name, ...args) => {
    if (isOn() && typeof s[name] === 'function') s[name](...args);
  };
  const pan = (room) => panForRoom(room, rooms);

  const d = {
    reset() {
      stepIn = 0;
      hour = 0;
      if (statics) call('setStatic', false);
      statics = false;
    },
    // Events from Night.update()
    onEvents(events) {
      for (const ev of events || []) d.onEvent(ev);
    },
    onEvent(ev) {
      if (!ev) return;
      switch (ev.type) {
        case 'spawn':
          if (isOn()) call('playCreak', pan(ev.room));
          else cue(pan(ev.room));
          break;
        case 'absent':
          call('playDrag', pan(ev.room));
          break;
        case 'noise':
          call('playNoise', ev.seconds);
          break;
        case 'cleared':
          d.setStatic(false);
          call('playChime', true);
          call('playDawn');
          break;
        case 'failed':
          d.setStatic(false);
          call('playFail', !!reduced(), failDelay);
          break;
        case 'card':
          call('playPage');
          break;
        case 'unknown':
          d.setStatic(false);
          call('playUnknown');
          break;
        default:
          break;
      }
    },
    onReport(res) {
      if (res === 'fixed' || res === 'repelled') call('playReportOk');
      else if (res === 'none' || res === 'absent') call('playReportBad');
    },
    onCamSwitch() {
      call('playCamSwitch');
    },
    onCard() {
      d.onEvent({ type: 'card' });
    },
    onUnknown() {
      d.onEvent({ type: 'unknown' });
    },
    setStatic(on) {
      if (statics === on) return;
      statics = on;
      if (on) call('setStatic', true);
      else if (typeof s.setStatic === 'function') s.setStatic(false); // always allowed to stop
    },
    // Every frame while the night runs. dt: real seconds. viewedRoom: the camera on screen.
    update(dt, night, viewedRoom) {
      if (!night || night.state !== 'playing') return;
      // footsteps: someone in the corridor and CAM 6 not actually watched
      const th = night.threat;
      if (th && night.viewed !== corridor) {
        const S = SOUND.step;
        const near = th.stage === 'door';
        stepIn -= dt;
        if (stepIn <= 0) {
          call('playFootstep', near);
          const every = near ? S.nearEverySec : S.everySec;
          stepIn = every * (1 + rng.range(-S.jitter, S.jitter));
        }
      } else {
        stepIn = 0;
      }
      // NO SIGNAL hiss while the camera on screen is cut
      d.setStatic(isOn() && !!night.isSignalLost && night.isSignalLost(viewedRoom));
      // clock on the hour (6:00 is the 'cleared' event)
      const h = night.clock ? night.clock.h : 0;
      if (h > hour) {
        hour = h;
        if (h < 6) call('playChime', false);
      }
    },
  };
  return d;
}
