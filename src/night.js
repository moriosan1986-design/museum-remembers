// One night of play: clock, reports, lock after a wrong report, hint, camera trouble
// (noise / NO SIGNAL), clear / fail, and the night 5 finale (the unknown shape and its two choices). No DOM.

import { AnomalyEngine, SHADOW } from './anomaly-engine.js';
import { createRng } from './rng.js';

const STEP = 0.25; // max simulation step (seconds) so fast-forward follows the same rules
const FX_SEED_SALT = 0x5bd1e995; // camera trouble uses its own random stream (anomalies stay the same per seed)
const FINALE_NOISE = 0.8; // seconds of picture noise as the unknown shape appears

export const CHOICES = ['restore', 'keep'];

export class Night {
  // seenTheory / seenPlain: theory / plain anomaly ids met in cleared earlier nights (they come after the unseen ones)
  // firstRun: no ending seen yet -> an anomaly in seenTheory / seenPlain or shown this night never comes again
  constructor({ number, config, rooms, anomalies, seed, nightSeconds, seenTheory = [], seenPlain = [], firstRun = false }) {
    this.number = number;
    this.config = config;
    this.rooms = rooms;
    this.nightSeconds = nightSeconds;
    this.seed = seed;
    this.engine = new AnomalyEngine({ rooms, anomalies, config, seed, seen: seenTheory, seenPlain, firstRun });
    this.fixedTheory = []; // theory anomaly ids set right this night (reported or sent back), in order
    this.unknown = null; // night 5 finale: { room, exhibit, look } once it has started
    this.choice = null; // 'restore' | 'keep' once the night 5 finale is over
    this.finaleAt = config.finale ? (config.finale.hour / 6) * nightSeconds : Infinity;
    this.fxRng = createRng((Number(seed) ^ FX_SEED_SALT) >>> 0);
    this.t = 0;
    this.state = 'playing'; // 'playing' | 'cleared' | 'failed'
    this.found = 0;
    this.repelled = 0;
    this.falseReports = 0;
    this.lock = 0;
    this.hints = (config.scripted || []).filter((s) => s.hintAfter != null).map((s) => ({ ...s, spawnedAt: null, shown: false }));
    this.hint = null; // { cam, anomaly }
    this.tipShown = false;
    this.breach = null; // def of the exhibit that got in (failed)
    this.noise = 0; // seconds of picture noise left
    this.noiseAt = config.noise ? this.fxRng.range(config.noise.everyMin, config.noise.everyMax) : Infinity;
    this.signalLoss = null; // { room, left }
    this.signalAt = config.signalLoss ? this.fxRng.range(config.signalLoss.everyMin, config.signalLoss.everyMax) : Infinity;
    this.viewed = null; // room the player was looking at last tick
    this.archiveRoom = null; // room whose daytime record photo is on screen, or null
    this.archiveLeft = 0; // game seconds the photo on screen still stays
    this.photoUses = Math.max(0, Number(config.photoUses) || 0); // uses of the photo per night
    this.photoSeconds = Math.max(0, Number(config.photoSeconds) || 0); // seconds one use stays on screen
    this.archiveUses = 0; // uses of the photo this night (duty record)
  }

  // ---------- daytime record photo (one press: the room as it should be, for photoSeconds) ----------
  // photoUses per night. A use is spent as it starts; it ends by itself after photoSeconds, or at once when
  // the camera changes or fails (the use is not given back). There is no way to stop it early.
  // While it is on screen the clock and the other rooms go on, the room still counts as watched
  // (the player keeps passing it as the viewed room), and reports are refused.
  // Not on the corridor camera, not while that camera has NO SIGNAL, not while locked; then nothing is spent.
  canArchive(roomId) {
    const room = this.rooms.find((r) => r.id === roomId);
    return this.state === 'playing' && !!room && !room.corridor && !this.isSignalLost(roomId) && !this.locked;
  }

  get photosLeft() {
    return Math.max(0, this.photoUses - this.archiveUses);
  }

  // Share of the photo's time still left, 1 (just pressed) .. 0, or 0 when none is on screen
  get archiveShare() {
    if (this.archiveRoom === null || this.photoSeconds <= 0) return 0;
    return Math.max(0, Math.min(1, this.archiveLeft / this.photoSeconds));
  }

  // Returns true if a photo started (one use spent). Pressing again while one is on screen does nothing.
  startArchive(roomId) {
    if (this.archiveRoom !== null || this.photosLeft <= 0 || this.photoSeconds <= 0 || !this.canArchive(roomId)) return false;
    this.archiveUses++;
    this.archiveRoom = roomId;
    this.archiveLeft = this.photoSeconds;
    return true;
  }

  // Returns true if a photo was on screen
  stopArchive() {
    const was = this.archiveRoom !== null;
    this.archiveRoom = null;
    this.archiveLeft = 0;
    return was;
  }

  isArchive(roomId) {
    return this.archiveRoom !== null && this.archiveRoom === roomId;
  }

  get active() {
    return this.engine.active.map((a) => a.def);
  }

  // Ids of every anomaly that appeared this night (scripted and ?anomaly= ones too), in the order they came.
  // Saved as seen when the night is cleared (main.js rememberShown); a lost night's ones are not kept.
  get shown() {
    return [...this.engine.used];
  }

  // Missed: faded plain anomalies + whatever is still unresolved
  get missed() {
    return this.engine.missed + this.engine.active.length;
  }

  // This night's numbers for the duty record (storage.recordClear)
  get duty() {
    return { found: this.found, missed: this.missed, falseReports: this.falseReports, archiveUses: this.archiveUses };
  }

  get locked() {
    return this.lock > 0;
  }

  // { def, stage: 'corridor' | 'door' } or null
  get threat() {
    const a = this.engine.threat();
    return a ? { def: a.def, stage: a.stage } : null;
  }

  // 0..6 hours as { h, m }
  get clock() {
    const total = Math.min(6 * 60, Math.floor((this.t / this.nightSeconds) * 6 * 60));
    return { h: Math.floor(total / 60), m: total % 60 };
  }

  // Seconds of night left until dawn (nightSeconds .. 0). Game seconds, so ?fast=N makes it run N times faster.
  get remaining() {
    return Math.max(0, this.nightSeconds - this.t);
  }

  // How far the night is, 0 (start) .. 1 (dawn)
  get progress() {
    return this.nightSeconds > 0 ? Math.min(1, this.t / this.nightSeconds) : 1;
  }

  // The room the player really sees: a camera with NO SIGNAL shows nothing.
  effectiveView(viewedRoom) {
    if (this.signalLoss && this.signalLoss.room === viewedRoom) return null;
    return viewedRoom;
  }

  isSignalLost(roomId) {
    return !!(this.signalLoss && this.signalLoss.room === roomId);
  }

  // Fixed extras of this night in a room (exhibit objects, see data/nights.js fixtures)
  fixturesIn(roomId) {
    return (this.config.fixtures || []).filter((f) => f.room === roomId).map((f) => f.exhibit);
  }

  // The fixture entry { room, exhibit, note?, flag? } reported as exhibitId in this room, or null
  fixtureAt(roomId, exhibitId) {
    if (exhibitId === null || exhibitId === undefined) return null;
    return (this.config.fixtures || []).find((f) => f.room === roomId && f.exhibit && f.exhibit.id === exhibitId) || null;
  }

  isUnknown(roomId, exhibitId) {
    return !!(this.unknown && this.unknown.room === roomId && this.unknown.exhibit === exhibitId);
  }

  // Night 5, 5:30: everything else stops and the exhibit takes a shape no restoration ever had
  startFinale(events) {
    const f = this.config.finale;
    this.engine.stopAll();
    this.unknown = { room: f.room, exhibit: f.exhibit, look: f.look };
    this.hint = null;
    this.hints = [];
    this.signalLoss = null;
    this.noise = FINALE_NOISE;
    this.lock = 0;
    this.noiseAt = Infinity;
    this.signalAt = Infinity;
    this.engine.version++;
    events.push({ type: 'unknown', room: f.room, exhibit: f.exhibit });
  }

  // The answer to the unknown shape. Either one ends the night at 6:00. Returns true if accepted.
  choose(choice) {
    if (this.state !== 'playing' || !this.unknown || !CHOICES.includes(choice)) return false;
    this.choice = choice;
    this.t = this.nightSeconds;
    this.state = 'cleared';
    return true;
  }

  force(id) {
    const ev = this.engine.force(id, this.t);
    if (ev) this.noteSpawn(ev);
    return ev;
  }

  // Debug / tests: cut one camera now
  forceSignalLoss(roomId, seconds) {
    this.signalLoss = { room: roomId, left: seconds };
    this.engine.version++;
  }

  noteSpawn(ev) {
    for (const h of this.hints) if (h.anomaly === ev.id && h.spawnedAt === null) h.spawnedAt = ev.at;
  }

  // dt: game seconds (already multiplied by the fast-forward factor)
  update(dt, viewedRoom) {
    const events = [];
    let left = dt;
    while (left > 1e-9 && this.state === 'playing') {
      const step = Math.min(STEP, left);
      left -= step;
      this.tick(step, viewedRoom, events);
    }
    return events;
  }

  cameraTrouble(dt, viewedRoom, events) {
    const c = this.config;
    if (this.noise > 0) this.noise = Math.max(0, this.noise - dt);
    if (c.noise && this.t >= this.noiseAt) {
      this.noise = this.fxRng.range(c.noise.durMin, c.noise.durMax);
      this.noiseAt = this.t + this.fxRng.range(c.noise.everyMin, c.noise.everyMax);
      events.push({ type: 'noise', seconds: this.noise });
    }
    if (this.signalLoss) {
      this.signalLoss.left -= dt;
      if (this.signalLoss.left <= 1e-9) {
        events.push({ type: 'signal', room: this.signalLoss.room });
        this.signalLoss = null;
        this.engine.version++;
      }
    }
    if (c.signalLoss && !this.signalLoss && this.t >= this.signalAt) {
      // Half of the time it is the camera on screen, otherwise any other one
      const others = this.rooms.map((r) => r.id).filter((id) => id !== viewedRoom);
      const room = viewedRoom && this.fxRng.next() < 0.5 ? viewedRoom : this.fxRng.pick(others);
      const seconds = this.fxRng.range(c.signalLoss.durMin, c.signalLoss.durMax);
      this.signalLoss = { room, left: seconds };
      this.signalAt = this.t + seconds + this.fxRng.range(c.signalLoss.everyMin, c.signalLoss.everyMax);
      this.engine.version++;
      events.push({ type: 'nosignal', room, seconds });
    }
  }

  tick(dt, viewedRoom, events) {
    this.t += dt;
    // the photo belongs to the room on screen; it goes away when its time is up, the room changes or the camera fails
    if (this.archiveRoom !== null) {
      this.archiveLeft = Math.max(0, this.archiveLeft - dt);
      if (this.archiveLeft <= 1e-9 || this.archiveRoom !== viewedRoom || !this.canArchive(this.archiveRoom)) {
        this.stopArchive();
        events.push({ type: 'archiveEnd' });
      }
    }
    if (this.lock > 0) {
      this.lock = Math.max(0, this.lock - dt);
      if (this.lock === 0) events.push({ type: 'unlock' });
    }

    if (this.t >= this.nightSeconds) {
      this.t = this.nightSeconds;
      this.state = 'cleared';
      if (this.unknown && !this.choice) this.choice = 'keep'; // no answer by 6:00 = left as it is
      events.push({ type: 'cleared' });
      return;
    }

    if (!this.unknown && this.t >= this.finaleAt) this.startFinale(events);
    if (this.unknown) {
      if (this.noise > 0) this.noise = Math.max(0, this.noise - dt);
      this.viewed = viewedRoom;
      return;
    }

    this.cameraTrouble(dt, viewedRoom, events);
    const seen = this.effectiveView(viewedRoom);
    this.viewed = seen;

    for (const ev of this.engine.update(this.t, seen)) {
      if (ev.type === 'spawn') this.noteSpawn(ev);
      if (ev.type === 'absent' && this.config.absentTip && !this.tipShown) {
        this.tipShown = true;
        events.push({ type: 'tip', key: 'tip.absent' });
      }
      if (ev.type === 'fail' && this.state === 'playing') {
        this.state = 'failed';
        this.breach = this.engine.entry(ev.id).def;
        events.push(ev);
        events.push({ type: 'failed', id: ev.id });
        return;
      }
      events.push(ev);
    }

    if (this.hint && this.engine.stageOf(this.hint.anomaly) !== 'anomaly') this.hint = null;
    for (const h of this.hints) {
      if (h.shown || h.spawnedAt === null) continue;
      if (this.engine.stageOf(h.anomaly) !== 'anomaly') continue;
      if (this.t - h.spawnedAt >= h.hintAfter) {
        h.shown = true;
        this.hint = { cam: h.hintCam, anomaly: h.anomaly };
        events.push({ type: 'hint', cam: h.hintCam, anomaly: h.anomaly, ...(h.hintTip ? { tip: h.hintTip } : {}) });
      }
    }
  }

  // exhibitId null = the room itself (wall / floor): fixes only a room-wide anomaly (dark), else a wrong report.
  // Returns 'fixed' | 'repelled' | 'absent' | 'fixture' | 'none' | 'choice' | 'locked' | 'archive' | 'ended'
  //   absent: the exhibit has left its pedestal; reporting the pedestal cannot bring it back (no lock)
  //   fixture: a fixture with a note (the guard's plaque): not a wrong report, no lock; its note key is in
  //            lastFixture.note (the same answer every time, the fixture stays)
  //   archive: the daytime record photo is on screen; nothing is reported (no lock)
  //   choice: the unknown shape (night 5 finale) cannot be reported, it asks for choose() instead
  //   In the finale a wrong report does not lock the cameras (there is nothing left to verify).
  report(roomId, exhibitId) {
    if (this.state !== 'playing') return 'ended';
    if (this.archiveRoom !== null) return 'archive';
    if (this.isUnknown(roomId, exhibitId)) return 'choice';
    if (this.locked) return 'locked';
    const def = this.engine.report(roomId, exhibitId);
    this.lastDef = def;
    this.lastFixture = null;
    if (def) {
      this.found++;
      if (def.kind === 'theory' && !this.fixedTheory.includes(def.id)) this.fixedTheory.push(def.id);
      if (this.hint && this.hint.anomaly === def.id) this.hint = null;
      if (exhibitId === SHADOW) {
        this.repelled++;
        return 'repelled';
      }
      return 'fixed';
    }
    if (this.engine.isAbsent(roomId, exhibitId)) return 'absent';
    const fx = this.fixtureAt(roomId, exhibitId);
    if (fx && fx.note) {
      this.lastFixture = fx;
      return 'fixture';
    }
    this.falseReports++;
    if (!this.unknown) this.lock = this.config.falseReportLock;
    return 'none';
  }
}
