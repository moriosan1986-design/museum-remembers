// One night of play: clock, reports, lock after a wrong report, hint, clear / fail. No DOM.

import { AnomalyEngine } from './anomaly-engine.js';

const STEP = 0.25; // max simulation step (seconds) so fast-forward follows the same rules

export class Night {
  constructor({ number, config, rooms, anomalies, seed, nightSeconds }) {
    this.number = number;
    this.config = config;
    this.nightSeconds = nightSeconds;
    this.seed = seed;
    this.engine = new AnomalyEngine({ rooms, anomalies, config, seed });
    this.t = 0;
    this.state = 'playing'; // 'playing' | 'cleared' | 'failed'
    this.found = 0;
    this.falseReports = 0;
    this.lock = 0;
    this.overload = 0;
    this.hints = (config.scripted || []).filter((s) => s.hintAfter != null).map((s) => ({ ...s, spawnedAt: null, shown: false }));
    this.hint = null; // { cam, anomaly }
  }

  get active() {
    return this.engine.active.map((a) => a.def);
  }

  get missed() {
    return this.engine.active.length;
  }

  get locked() {
    return this.lock > 0;
  }

  // 0..6 hours as { h, m }
  get clock() {
    const total = Math.min(6 * 60, Math.floor((this.t / this.nightSeconds) * 6 * 60));
    return { h: Math.floor(total / 60), m: total % 60 };
  }

  get overloadLeft() {
    return Math.max(0, this.config.failSeconds - this.overload);
  }

  get overloaded() {
    return this.engine.active.length >= this.config.failActive;
  }

  force(id) {
    const ev = this.engine.force(id, this.t);
    if (ev) this.noteSpawn(ev);
    return ev;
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

  tick(dt, viewedRoom, events) {
    this.t += dt;
    if (this.lock > 0) {
      this.lock = Math.max(0, this.lock - dt);
      if (this.lock === 0) events.push({ type: 'unlock' });
    }

    if (this.t >= this.nightSeconds) {
      this.t = this.nightSeconds;
      this.state = 'cleared';
      events.push({ type: 'cleared' });
      return;
    }

    for (const ev of this.engine.update(this.t, viewedRoom)) {
      this.noteSpawn(ev);
      events.push(ev);
    }

    for (const h of this.hints) {
      if (h.shown || h.spawnedAt === null) continue;
      if (!this.engine.isActive(h.anomaly)) continue;
      if (this.t - h.spawnedAt >= h.hintAfter) {
        h.shown = true;
        this.hint = { cam: h.hintCam, anomaly: h.anomaly };
        events.push({ type: 'hint', cam: h.hintCam, anomaly: h.anomaly });
      }
    }

    if (this.overloaded) {
      this.overload += dt;
      if (this.overload >= this.config.failSeconds - 1e-9) {
        this.state = 'failed';
        events.push({ type: 'failed' });
      }
    } else {
      this.overload = 0;
    }
  }

  // Returns 'fixed' | 'none' | 'locked' | 'ended'
  report(roomId, exhibitId) {
    if (this.state !== 'playing') return 'ended';
    if (this.locked) return 'locked';
    const def = this.engine.report(roomId, exhibitId);
    if (def) {
      this.found++;
      if (this.hint && this.hint.anomaly === def.id) this.hint = null;
      if (!this.overloaded) this.overload = 0;
      return 'fixed';
    }
    this.falseReports++;
    this.lock = this.config.falseReportLock;
    return 'none';
  }
}
