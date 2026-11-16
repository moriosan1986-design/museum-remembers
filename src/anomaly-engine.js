// Anomaly engine: decides when / where anomalies appear. No DOM, runs headless (scripts/check.js).
//
// Rules
//  - never spawns in the room the player is looking at
//  - never two anomalies on the same exhibit, never two of the same id
//  - at most config.maxActive at once
//  - interval spawnMin..spawnMax seconds from the previous spawn, seeded random
//  - scripted anomalies (config.scripted) come first, at their time (or as soon as the room is not watched)

import { createRng } from './rng.js';

export class AnomalyEngine {
  constructor({ rooms, anomalies, config, seed }) {
    this.rooms = rooms;
    this.defs = anomalies;
    this.config = config;
    this.rng = createRng(seed);
    this.active = []; // [{ def, at }]
    this.used = new Set();
    this.scripted = (config.scripted || []).map((s) => ({ ...s, done: false }));
    this.nextAt = this.scripted.length ? Infinity : this.interval(0);
    this.version = 0;
  }

  interval(from) {
    return from + this.rng.range(this.config.spawnMin, this.config.spawnMax);
  }

  isActive(id) {
    return this.active.some((a) => a.def.id === id);
  }

  exhibitBusy(roomId, exhibitId) {
    return this.active.some((a) => a.def.room === roomId && a.def.exhibit === exhibitId);
  }

  canPlace(def, viewedRoom) {
    if (def.room === viewedRoom) return false;
    if (this.isActive(def.id)) return false;
    if (def.exhibit !== null && this.exhibitBusy(def.room, def.exhibit)) return false;
    return true;
  }

  activeIn(roomId) {
    return this.active.filter((a) => a.def.room === roomId).map((a) => a.def);
  }

  add(def, t) {
    this.active.push({ def, at: t });
    this.used.add(def.id);
    this.version++;
    return { type: 'spawn', id: def.id, room: def.room, exhibit: def.exhibit, at: t };
  }

  // Debug: spawn right now, even in the watched room (still respects exhibit overlap).
  force(id, t) {
    const def = this.defs.find((d) => d.id === id);
    if (!def || this.isActive(id)) return null;
    if (def.exhibit !== null && this.exhibitBusy(def.room, def.exhibit)) return null;
    return this.add(def, t);
  }

  choose(viewedRoom) {
    const open = this.defs.filter((d) => this.canPlace(d, viewedRoom));
    if (!open.length) return null;
    const wantTheory = this.rng.next() < this.config.theoryRatio;
    let pool = open.filter((d) => (d.kind === 'theory') === wantTheory);
    if (!pool.length) pool = open;
    const fresh = pool.filter((d) => !this.used.has(d.id));
    return this.rng.pick(fresh.length ? fresh : pool);
  }

  // t: seconds since the night started. Returns events.
  update(t, viewedRoom) {
    const events = [];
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

  // Fix the anomaly on this exhibit (or the room-wide one). Returns the fixed def or null.
  report(roomId, exhibitId) {
    let idx = this.active.findIndex((a) => a.def.room === roomId && a.def.exhibit === exhibitId);
    if (idx < 0) idx = this.active.findIndex((a) => a.def.room === roomId && a.def.exhibit === null);
    if (idx < 0) return null;
    const [gone] = this.active.splice(idx, 1);
    this.version++;
    return gone.def;
  }
}
