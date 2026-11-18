// Anomaly engine: decides when / where anomalies appear and how unreported ones come down
// from their pedestal. No DOM, runs headless (scripts/check.js).
//
// Rules
//  - never spawns in the room the player is looking at
//  - never two anomalies on the same exhibit, never two of the same id (a swap holds both of its models,
//    footprints the exhibit they come from; footprints / a figure never with a model that moved or was added)
//  - at most config.maxActive at once (every stage counts)
//  - interval spawnMin..spawnMax seconds from the previous spawn, seeded random
//  - only the kinds (effect types) listed in config.types for this night
//  - scripted anomalies (config.scripted) come first, at their time (or as soon as the room is not watched)
//  - 'theory' anomalies never seen in earlier nights (seen) come before the others; while this night has shown
//    fewer than config.newTheory of them, the next anomaly is one of them (if one can be placed)
//  - within the kind picked (theory / plain): never shown in any night (seen / seenPlain) first, then not
//    shown this night, then any
//  - config.newKinds { count, types }: after the new theory ones, while this night has shown fewer than count
//    anomalies of these kinds, the next one is of these kinds (a kind not shown tonight first, then never shown)
//  - firstRun (no ending seen yet): only anomalies never shown in any earlier night and not this night are
//    candidates (theory and plain together; the kind picked falls back to the other one). With no candidate
//    nothing comes (no repeats); the next spawn time looks again. The rules above sit on top of it.
//
// Stages (seconds are night settings, data/nights.js)
//  'anomaly'  : the exhibit looks different. Reporting the exhibit fixes it.
//  'absent'   : after absentAfter s. The exhibit is gone from its pedestal; reporting the pedestal does nothing.
//  'corridor' : corridorAfter s later. Its old self stands at the far end of the corridor camera.
//  'door'     : doorAfter s later. It fills the corridor camera. Last chance.
//  fail       : failAfter s later -> { type: 'fail' } event.
//  In 'corridor' / 'door' the shadow can be reported (SHADOW) -> the exhibit goes back as it was.
//  Only 'theory' anomalies come down. 'plain' ones stay, and after plainMissAfter s count as missed and fade.
//  Nothing changes in the room being watched: a stage change waits until the player looks away,
//  and corridor / door timers do not run while the corridor camera is watched.
//  Only one exhibit can be in the corridor (corridor or door) at a time; the next one waits as absent.

import { createRng } from './rng.js';
import { occupies, reportedBy, clash } from '../data/anomalies.js';

export const SHADOW = '@shadow'; // exhibit id used to report the figure in the corridor

const THREAT = ['corridor', 'door'];

export class AnomalyEngine {
  constructor({ rooms, anomalies, config, seed, seen = [], seenPlain = [], firstRun = false }) {
    this.rooms = rooms;
    this.defs = anomalies;
    this.config = config;
    this.rng = createRng(seed);
    this.active = []; // [{ def, at, stage, age }]
    this.used = new Set();
    const list = (v) => (Array.isArray(v) ? v : []);
    this.seenBefore = new Set(list(seen)); // theory ids met in earlier nights
    this.seenPlainBefore = new Set(list(seenPlain)); // plain ids met in earlier nights
    this.firstRun = firstRun === true; // no ending seen yet: an anomaly shown once never comes again
    this.stopped = false; // true -> no more spawns, nothing moves (night 5 finale)
    this.scripted = (config.scripted || []).map((s) => ({ ...s, done: false }));
    this.nextAt = this.scripted.length ? Infinity : this.interval(0);
    this.version = 0;
    this.lastT = 0;
    this.missed = 0; // plain anomalies that faded unreported
    const corridor = rooms.find((r) => r.corridor);
    this.corridorId = corridor ? corridor.id : null;
  }

  interval(from) {
    return from + this.rng.range(this.config.spawnMin, this.config.spawnMax);
  }

  isActive(id) {
    return this.active.some((a) => a.def.id === id);
  }

  entry(id) {
    return this.active.find((a) => a.def.id === id) || null;
  }

  stageOf(id) {
    const e = this.entry(id);
    return e ? e.stage : null;
  }

  // A swap keeps both of its models busy, footprints the exhibit they come from (data/anomalies.js occupies)
  exhibitBusy(roomId, exhibitId) {
    return this.active.some((a) => a.def.room === roomId && occupies(a.def).includes(exhibitId));
  }

  // No other anomaly on its exhibits, no footprints / figure next to a model that moved or was added (clash)
  fits(def) {
    return !this.active.some((a) => clash(a.def, def));
  }

  canPlace(def, viewedRoom) {
    if (def.room === viewedRoom) return false;
    if (this.isActive(def.id)) return false;
    return this.fits(def);
  }

  stalks(def) {
    return def.kind === 'theory' && def.exhibit !== null;
  }

  // Anomalies still visible as a change in this room (stage 'anomaly')
  activeIn(roomId) {
    return this.active.filter((a) => a.def.room === roomId && a.stage === 'anomaly').map((a) => a.def);
  }

  // Exhibit ids in this room whose exhibit has left its pedestal
  absentIn(roomId) {
    return this.active.filter((a) => a.def.room === roomId && a.stage !== 'anomaly').map((a) => a.def.exhibit);
  }

  // Room ids with at least one exhibit gone
  absentRooms() {
    return [...new Set(this.active.filter((a) => a.stage !== 'anomaly').map((a) => a.def.room))];
  }

  isAbsent(roomId, exhibitId) {
    return this.active.some((a) => a.def.room === roomId && a.def.exhibit === exhibitId && a.stage !== 'anomaly');
  }

  // The one in the corridor ({ def, stage, age }) or null
  threat() {
    return this.active.find((a) => THREAT.includes(a.stage)) || null;
  }

  add(def, t) {
    this.active.push({ def, at: t, stage: 'anomaly', age: 0 });
    this.used.add(def.id);
    this.version++;
    return { type: 'spawn', id: def.id, room: def.room, exhibit: def.exhibit, at: t };
  }

  // Debug: spawn right now, even in the watched room (still respects exhibit overlap).
  force(id, t) {
    const def = this.defs.find((d) => d.id === id);
    if (!def || this.isActive(id)) return null;
    if (!this.fits(def)) return null;
    return this.add(def, t);
  }

  isNewTheory(d) {
    return d.kind === 'theory' && !this.seenBefore.has(d.id);
  }

  // Never shown in any earlier night (theory or plain)
  isNew(d) {
    return !(d.kind === 'theory' ? this.seenBefore : this.seenPlainBefore).has(d.id);
  }

  // Theory anomalies shown this night that no earlier night had shown
  newTheoryCount() {
    return this.defs.filter((d) => this.used.has(d.id) && this.isNewTheory(d)).length;
  }

  // The kinds of this night (config.types). Scripted / forced anomalies are not limited by it.
  allowed(def) {
    const types = this.config.types;
    return !types || types.includes(def.effect.type);
  }

  // Anomalies of the newest kinds (config.newKinds.types) shown this night
  newKindCount() {
    const nk = this.config.newKinds;
    if (!nk) return 0;
    return this.defs.filter((d) => this.used.has(d.id) && nk.types.includes(d.effect.type)).length;
  }

  // While this night has shown fewer than config.newKinds.count anomalies of the newest kinds, one of them:
  // a kind not shown yet this night first, then one never shown in any night. null if none can be placed.
  pickNewKind(open) {
    const nk = this.config.newKinds;
    if (!nk || this.newKindCount() >= nk.count) return null;
    const fresh = open.filter((d) => nk.types.includes(d.effect.type) && !this.used.has(d.id));
    if (!fresh.length) return null;
    const usedTypes = new Set(this.defs.filter((d) => this.used.has(d.id)).map((d) => d.effect.type));
    const otherKind = fresh.filter((d) => !usedTypes.has(d.effect.type));
    const pool = otherKind.length ? otherKind : fresh;
    const never = pool.filter((d) => this.isNew(d));
    return this.rng.pick(never.length ? never : pool);
  }

  // First run (firstRun): only anomalies no earlier night and not this night has shown; none left -> nothing
  candidate(d) {
    return !this.firstRun || (this.isNew(d) && !this.used.has(d.id));
  }

  choose(viewedRoom) {
    const open = this.defs.filter((d) => this.allowed(d) && this.candidate(d) && this.canPlace(d, viewedRoom));
    if (!open.length) return null;
    const wantTheory = this.rng.next() < this.config.theoryRatio;
    const unseen = open.filter((d) => this.isNewTheory(d) && !this.used.has(d.id));
    if (unseen.length && this.newTheoryCount() < (this.config.newTheory || 0)) return this.rng.pick(unseen);
    const newKind = this.pickNewKind(open);
    if (newKind) return newKind;
    let pool = open.filter((d) => (d.kind === 'theory') === wantTheory);
    if (!pool.length) pool = open;
    const fresh = pool.filter((d) => !this.used.has(d.id));
    const never = fresh.filter((d) => this.isNew(d)); // 1. no night has shown it, 2. not this night, 3. any
    return this.rng.pick(never.length ? never : fresh.length ? fresh : pool);
  }

  // Night 5 finale: every anomaly goes away and nothing new comes
  stopAll() {
    this.stopped = true;
    this.active = [];
    this.version++;
  }

  // Move entry to the next stage. Carries the overshoot of this step only (keeps timing exact
  // at any step size, but a held change does not skip the next stage).
  advance(a, stage, limit, dt) {
    a.age = Math.min(Math.max(0, a.age - limit), dt);
    a.stage = stage;
    this.version++;
  }

  // Stage timers. viewedRoom: the room the player actually sees (null = none)
  progress(dt, viewedRoom, events) {
    const c = this.config;
    const watchingCorridor = this.corridorId !== null && viewedRoom === this.corridorId;
    for (const a of this.active.slice()) {
      const { def } = a;
      if (a.stage === 'anomaly') {
        a.age += dt;
        if (def.room === viewedRoom) continue; // never changes on screen
        if (!this.stalks(def)) {
          if (a.age >= c.plainMissAfter - 1e-9) {
            this.active.splice(this.active.indexOf(a), 1);
            this.missed++;
            this.version++;
            events.push({ type: 'missed', id: def.id, room: def.room });
          }
        } else if (a.age >= c.absentAfter - 1e-9) {
          this.advance(a, 'absent', c.absentAfter, dt);
          events.push({ type: 'absent', id: def.id, room: def.room, exhibit: def.exhibit });
        }
      } else if (a.stage === 'absent') {
        a.age += dt;
        if (a.age >= c.corridorAfter - 1e-9 && !watchingCorridor && !this.threat()) {
          this.advance(a, 'corridor', c.corridorAfter, dt);
          events.push({ type: 'corridor', id: def.id, room: def.room });
        }
      } else if (!watchingCorridor) {
        a.age += dt;
        if (a.stage === 'corridor' && a.age >= c.doorAfter - 1e-9) {
          this.advance(a, 'door', c.doorAfter, dt);
          events.push({ type: 'door', id: def.id, room: def.room });
        } else if (a.stage === 'door' && a.age >= c.failAfter - 1e-9) {
          events.push({ type: 'fail', id: def.id, room: def.room, exhibit: def.exhibit });
        }
      }
    }
  }

  // t: seconds since the night started. viewedRoom: room on screen (null = none). Returns events.
  update(t, viewedRoom) {
    const events = [];
    const dt = Math.max(0, t - this.lastT);
    this.lastT = t;
    if (this.stopped) return events;
    this.progress(dt, viewedRoom, events);

    let pendingScript = false;
    for (const s of this.scripted) {
      if (s.done) continue;
      if (t < s.at) {
        if (s.at <= this.nextAt) pendingScript = true;
        continue;
      }
      pendingScript = true;
      const def = this.defs.find((d) => d.id === s.anomaly);
      if (!def) {
        s.done = true;
        continue;
      }
      if (this.active.length < this.config.maxActive && this.canPlace(def, viewedRoom)) {
        s.done = true;
        events.push(this.add(def, t));
        this.nextAt = this.interval(t);
      }
    }
    if (this.nextAt === Infinity && this.scripted.every((s) => s.done)) this.nextAt = this.interval(t);

    if (!pendingScript && t >= this.nextAt) {
      if (this.active.length < this.config.maxActive) {
        const def = this.choose(viewedRoom);
        if (def) events.push(this.add(def, t));
      }
      this.nextAt = this.interval(t);
    }
    return events;
  }

  // Report an exhibit (or SHADOW in the corridor). Fixes the anomaly on this exhibit, else the
  // room-wide one; SHADOW sends the corridor figure back to its pedestal. Returns the def or null.
  // exhibitId null = the room itself (its wall / floor): only a room-wide anomaly (exhibit: null) is fixed.
  report(roomId, exhibitId) {
    let idx = -1;
    if (exhibitId === SHADOW) {
      if (roomId === this.corridorId) idx = this.active.findIndex((a) => THREAT.includes(a.stage));
    } else {
      if (exhibitId !== null) idx = this.active.findIndex((a) => a.def.room === roomId && reportedBy(a.def, exhibitId) && a.stage === 'anomaly');
      if (idx < 0) idx = this.active.findIndex((a) => a.def.room === roomId && a.def.exhibit === null && a.stage === 'anomaly');
    }
    if (idx < 0) return null;
    const [gone] = this.active.splice(idx, 1);
    this.version++;
    return gone.def;
  }
}
