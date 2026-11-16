// Monitor screen: the camera feed (room + exhibits + CCTV look) and the side panel.

import { t, dict } from './i18n.js';
import { silhouetteSvg, VIEW_W, VIEW_H } from './silhouettes.js';
import { art, hasNow, hasOld, hasRoom, exhibitSrc, roomSrc } from '../data/art-manifest.js';
import { SHADOW } from './anomaly-engine.js';
import { shadowArtHtml } from './threat-art.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const pad = (n) => String(n).padStart(2, '0');
export const formatClock = ({ h, m }) => `${pad(h)}:${pad(m)}`;
// Time left until dawn as m:ss (rounded up, so the night starts at 2:00 and dawn is 0:00)
export const formatCountdown = (sec) => {
  const s = Math.max(0, Math.ceil(sec - 1e-6));
  return `${Math.floor(s / 60)}:${pad(s % 60)}`;
};
// Under this many seconds left, the countdown is drawn a little brighter (no blinking)
export const DAWN_SOON = 20;

// How the room looks with these active anomalies -> per-exhibit view state
// absentIds: exhibits that left their pedestal (pedestal and plaque stay, figure gone)
// extra    : fixed things of this night in the room (data/nights.js fixtures)
// unknown  : { exhibit, look } the night 5 finale shape, or null
export function viewState(room, activeDefs, absentIds = [], extra = [], unknown = null) {
  const dark = activeDefs.some((d) => d.effect.type === 'dark');
  const items = [];
  for (const ex of [...room.exhibits, ...extra]) {
    const absent = absentIds.includes(ex.id);
    const def = absent ? null : activeDefs.find((d) => d.exhibit === ex.id);
    const fx = def ? def.effect : { type: 'none' };
    const base = {
      ex,
      unknownLook: unknown && unknown.exhibit === ex.id ? unknown.look : null,
      old: fx.type === 'old',
      flip: fx.type === 'flip',
      gone: fx.type === 'vanish' || absent,
      absent,
      dx: 0,
      dy: 0,
      labelKey: fx.type === 'label' ? fx.labelKey : ex.nameKey,
    };
    items.push(base);
    if (fx.type === 'duplicate') items.push({ ...base, dx: fx.dx || 10, copy: true });
  }
  return { dark, items, missing: absentIds.length > 0 };
}

// Where the figure stands on the corridor camera: far end (corridor) or filling the frame (door)
export function shadowState(threat, findExhibit) {
  if (!threat) return null;
  const ex = findExhibit(threat.def.room, threat.def.exhibit);
  if (!ex) return null;
  return { ex, near: threat.stage === 'door' };
}

// ---------- what is drawn for an exhibit: real art (data/art-manifest.js) or a silhouette ----------
// Returns { kind: 'art', src } or { kind: 'sil', key }
//   now look : <id>.webp if listed, else the silhouette
//   old look : <id>_old.webp if listed, else the old silhouette (even when the now look is art)
//   unknown  : <id>_unknown.webp if listed, else the placeholder silhouette
export function figureArt(ex, { old = false, unknownLook = null } = {}, m = art) {
  if (unknownLook) return m.unknown ? { kind: 'art', src: exhibitSrc(ex.id, 'unknown') } : { kind: 'sil', key: unknownLook };
  if (old && ex.look.old) return hasOld(ex.id, m) ? { kind: 'art', src: exhibitSrc(ex.id, 'old') } : { kind: 'sil', key: ex.look.old };
  return hasNow(ex.id, m) ? { kind: 'art', src: exhibitSrc(ex.id) } : { kind: 'sil', key: ex.look.now };
}

// The game draws a pedestal only where the picture has none: silhouettes (not hung), and art
// exhibits that left their pedestal (then pedestal + plaque stay, like an empty stand).
export function showsPedestal(it, m = art) {
  if (it.ex.hang || it.ex.kind === 'plaque') return false;
  return figureArt(it.ex, it, m).kind !== 'art' || !!it.absent;
}

function figureInner(fa) {
  if (fa.kind !== 'art') return silhouetteSvg(fa.key);
  const src = esc(fa.src);
  // two copies: the dim one, and a brighter one masked to the spotlight
  return `<img class="art" src="${src}" alt="" draggable="false"><img class="art lit" src="${src}" alt="" draggable="false"><div class="hit"></div>`;
}

// ---------- layout (feed pixels). The CSS draws the same boxes; the tests check them. ----------
export const FEED = { w: 1000, h: 720 };
export const PLAQUE_H = 29; // margin 6 + padding / border / one line of 13 px text
export const PEDESTAL_H = 16;
const SIL_RATIO = VIEW_H / VIEW_W;
const DEFAULT_FOOT = 0.06;
const DEFAULT_HEAD = 0.06;
const HIT_INSET = 0.04; // the art's clickable area leaves this much of the width on each side
// Depth: further back (smaller y) is darker. Tune here.
export const DEPTH = { farY: 78, nearY: 97, farShade: 0.72 };

export function depthShade(ex) {
  if (typeof ex.shade === 'number') return ex.shade;
  const k = Math.max(0, Math.min(1, (ex.y - DEPTH.farY) / (DEPTH.nearY - DEPTH.farY)));
  return Math.round((DEPTH.farShade + (1 - DEPTH.farShade) * k) * 100) / 100;
}

// Rough plaque width: the longer of the English / Japanese text
export function plaqueWidth(labelKey) {
  const en = (dict.en[labelKey] || labelKey).length * 7.4;
  const ja = [...(dict.ja[labelKey] || '')].reduce((s, c) => s + (c.charCodeAt(0) > 0xff ? 13 : 7.4), 0);
  return Math.ceil(Math.max(en, ja) + 18);
}

// Boxes of one view item: { figure, hit, plaque, z }, each { x0, y0, x1, y1 } in feed pixels
export function exhibitLayout(it, m = art) {
  const { ex } = it;
  const W = (ex.w / 100) * FEED.w;
  const cx = ((ex.x + it.dx) / 100) * FEED.w;
  const bottom = ((ex.y + it.dy) / 100) * FEED.h;
  const pw = plaqueWidth(it.labelKey);
  const plaque = { x0: cx - pw / 2, x1: cx + pw / 2, y0: bottom - PLAQUE_H + 6, y1: bottom };
  const z = exhibitZ(it);
  if (ex.kind === 'plaque') return { figure: null, hit: plaque, plaque, z };
  const fa = figureArt(ex, it, m);
  const ped = showsPedestal(it, m) && fa.kind !== 'art' ? PEDESTAL_H : 0; // on art it overlaps the picture
  if (fa.kind === 'art') {
    const foot = ex.foot ?? DEFAULT_FOOT;
    const head = ex.head ?? DEFAULT_HEAD;
    const y0 = bottom - PLAQUE_H - W * (1 - foot);
    const figure = { x0: cx - W / 2, x1: cx + W / 2, y0, y1: y0 + W };
    const hit = { x0: figure.x0 + W * HIT_INSET, x1: figure.x1 - W * HIT_INSET, y0: y0 + W * head, y1: y0 + W * (1 - foot) };
    return { figure, hit, plaque, z, art: true };
  }
  const h = W * SIL_RATIO;
  const y0 = bottom - PLAQUE_H - ped - h;
  const figure = { x0: cx - W / 2, x1: cx + W / 2, y0, y1: y0 + h };
  // the whole exhibit box takes clicks
  return { figure, hit: { x0: figure.x0, x1: figure.x1, y0, y1: bottom - PLAQUE_H }, plaque, z, art: false };
}

// Nearer exhibits (larger y) are drawn in front; a copy sits just in front of its original
export function exhibitZ(it) {
  return Math.round(it.ex.y + it.dy) * 2 + (it.copy ? 1 : 0);
}

export function exhibitHtml(it, m = art) {
  const { ex } = it;
  // no z-index / transform on the exhibit itself: its figure is stacked by depth (--z) while every
  // plaque stays on one top layer, never hidden behind a model in front
  const style = `left:${ex.x + it.dx}%;margin-left:${-ex.w / 2}%;bottom:${100 - ex.y - it.dy}%;width:${ex.w}%;--z:${exhibitZ(it)}`;
  if (ex.kind === 'plaque') {
    // a plaque on the wall, nothing on it
    return `<div class="exhibit wall-plaque" data-ex="${esc(ex.id)}" style="${style}"><div class="plaque">${esc(t(it.labelKey))}</div></div>`;
  }
  const fa = figureArt(ex, it, m);
  const isArt = fa.kind === 'art';
  const vars = isArt ? `;--foot:${ex.foot ?? DEFAULT_FOOT};--head:${ex.head ?? DEFAULT_HEAD}` : '';
  const cls = [
    'exhibit',
    isArt ? 'art-ex' : '',
    ex.hang ? 'hang' : '',
    ex.kind === 'skeleton' ? 'bone' : '',
    it.copy ? 'copy' : '',
    it.unknownLook ? 'unknown' : '',
    it.absent ? 'absent' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return (
    `<div class="${cls}" data-ex="${esc(ex.id)}" style="${style};--shade:${depthShade(ex)}${vars}">` +
    `<div class="spot"></div>` +
    `<div class="figure${it.flip ? ' flip' : ''}${it.gone ? ' gone' : ''}">${figureInner(fa)}</div>` +
    (showsPedestal(it, m) ? `<div class="pedestal"></div>` : '') +
    `<div class="plaque">${esc(t(it.labelKey))}</div>` +
    `</div>`
  );
}

// All exhibits of one view (viewState().items), as the camera draws them. No DOM needed.
// Wrap exhibitHtml: map would pass the index as its second argument (the art list).
export function sceneHtml(items) {
  return items.map((it) => exhibitHtml(it)).join('');
}

// The room behind the exhibits: its background picture if listed, else the theme colours
export function roomBackHtml(room, m = art) {
  if (hasRoom(room.id, m)) return `<div class="room-bg" style="background-image:url('${esc(roomSrc(room.id))}')"></div>`;
  const th = room.theme;
  return (
    `<div class="wall" style="background:linear-gradient(${th.wall}, ${th.floor})"></div>` +
    `<div class="floor" style="background:linear-gradient(${th.floor}, #050707)"></div>` +
    `<div class="trim" style="background:${th.accent}"></div>`
  );
}

function corridorHtml() {
  return (
    `<div class="corridor">` +
    `<div class="c-floor"></div><div class="c-ceiling"></div><div class="c-wall l"></div><div class="c-wall r"></div>` +
    `<div class="c-door"><div class="c-sign">SECURITY</div></div>` +
    `</div>`
  );
}

// The figure in the corridor. Reported like an exhibit (data-ex = SHADOW).
function shadowHtml(sh) {
  return `<div class="exhibit shadow ${sh.near ? 'near' : 'far'}" data-ex="${esc(SHADOW)}"><div class="figure">${shadowArtHtml(sh.ex)}</div></div>`;
}

// What the feed shows for this room: { html, dark, missing }. No DOM needed.
//   archive: true -> the daytime record photo: the room as it should be (every exhibit in its look of now,
//            facing its usual way, one of each, its own plaque, lights on, nobody gone). The fixed things of
//            the night (fixtures) are not anomalies, so they are in the photo too.
export function feedScene(room, night, { archive = false } = {}) {
  const engine = night.engine;
  const extra = night.fixturesIn ? night.fixturesIn(room.id) : [];
  const findExhibit = (r, e) => {
    const rm = night.rooms.find((x) => x.id === r);
    return rm ? rm.exhibits.find((x) => x.id === e) || null : null;
  };
  let html = roomBackHtml(room);
  if (archive) {
    const { items } = viewState(room, [], [], extra, null);
    return { html: html + sceneHtml(items), dark: false, missing: false };
  }
  const unknown = night.unknown && night.unknown.room === room.id ? night.unknown : null;
  const { dark, items, missing } = viewState(room, engine.activeIn(room.id), engine.absentIn(room.id), extra, unknown);
  if (room.corridor) {
    if (!hasRoom(room.id)) html += corridorHtml();
    const sh = shadowState(night.threat, findExhibit);
    if (sh) html += shadowHtml(sh);
  }
  return { html: html + sceneHtml(items), dark, missing };
}

// The one line after a right report: what the anomaly was (i18n key)
export function explainKey(def) {
  return `explain.${def.effect.type}`;
}

// Gap (ms) between two lines at the bottom of the feed, so they never overlap
export const LINE_GAP = 350;

export class Monitor {
  constructor(root, { rooms, onSelectCam, onStep, onReport, onPause, onChoose = () => {}, onArchive = () => {} }) {
    this.root = root;
    this.rooms = rooms;
    this.corridorCam = rooms.findIndex((r) => r.corridor);
    this.cb = { onSelectCam, onStep, onReport, onPause, onChoose, onArchive };
    this.lastKey = '';
    this.holdUntil = 0;
    this.popupFor = null;
    this.unknownHere = null; // exhibit id of the finale shape on the camera now, or null
    this.lines = []; // lines waiting to be shown at the bottom of the feed: [{ text, ms }]
    this.lineBusy = false;
    this.missedNote = null; // { text, until } "Missed: CAM n (kind)" in the warnings for a moment
    this.hud = {};
    this.build();
  }

  findExhibit(roomId, exhibitId) {
    const room = this.rooms.find((r) => r.id === roomId);
    return room ? room.exhibits.find((e) => e.id === exhibitId) || null : null;
  }

  build() {
    this.root.innerHTML =
      `<div class="feed" id="feed">` +
      `<div class="scene"></div>` +
      `<div class="darkness"></div><div class="tint"></div><div class="scanlines"></div><div class="vignette"></div>` +
      `<div class="noise-fx"></div>` +
      `<div class="osd osd-cam"></div>` +
      `<div class="osd osd-archive"></div>` +
      `<div class="osd osd-missing"></div>` +
      `<div class="osd osd-rec"><span class="rec-dot"></span><span class="rec-text">REC</span> <span class="rec-time"></span></div>` +
      `<div class="nosignal-fx"><div class="nosignal-text"></div></div>` +
      `<div class="sweep"></div>` +
      `<div class="verify"><div class="verify-text"></div></div>` +
      `<div class="popup hidden"><div class="popup-q"></div><div class="popup-btns"></div></div>` +
      `<div class="toast"></div>` +
      `<div class="card-line"></div>` +
      `<div class="tip hidden"></div>` +
      `<div class="cue"><svg viewBox="0 0 40 14" aria-hidden="true"><polyline points="0,7 6,7 9,3 12,11 15,1 18,13 21,4 24,10 27,6 30,7 40,7" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></div>` +
      `</div>` +
      `<aside class="side">` +
      `<div class="dawn"><div class="dawn-label"></div><div class="clock"></div>` +
      `<div class="dawn-bar"><div class="dawn-track"><div class="dawn-fill"></div></div><span class="dawn-end">06:00</span></div></div>` +
      `<div class="night-label"></div>` +
      `<div class="side-title cams-title"></div>` +
      `<div class="cams">${this.rooms
        .map((r, i) => `<button class="cam-btn" data-cam="${i}"><span class="cam-no"></span><span class="cam-name"></span></button>`)
        .join('')}</div>` +
      `<div class="cam-step"><button class="btn small ghost" data-step="-1"></button><button class="btn small ghost" data-step="1"></button></div>` +
      `<button class="btn small archive-photo-btn" type="button"></button>` +
      `<div class="side-title warn-title"></div><div class="warn-body"></div>` +
      `<div class="reported"></div>` +
      `<button class="btn small ghost pause-btn"></button>` +
      `</aside>`;

    const q = (s) => this.root.querySelector(s);
    this.feed = q('.feed');
    this.scene = q('.scene');
    this.popup = q('.popup');
    this.toastEl = q('.toast');
    this.cardEl = q('.card-line');
    this.sweepEl = q('.sweep');
    this.tipEl = q('.tip');
    this.cueEl = q('.cue');
    this.missingEl = q('.osd-missing');
    this.archiveEl = q('.osd-archive');
    this.archiveBtn = q('.archive-photo-btn');
    this.dawnFill = q('.dawn-fill');
    this.hud = {
      cam: q('.osd-cam'),
      recTime: q('.rec-time'),
      verify: q('.verify-text'),
      clock: q('.clock'),
      night: q('.night-label'),
      warn: q('.warn-body'),
      reported: q('.reported'),
    };

    this.root.querySelectorAll('.cam-btn').forEach((b) =>
      b.addEventListener('click', () => this.cb.onSelectCam(Number(b.dataset.cam))),
    );
    this.root.querySelectorAll('[data-step]').forEach((b) =>
      b.addEventListener('click', () => this.cb.onStep(Number(b.dataset.step))),
    );
    q('.pause-btn').addEventListener('click', () => this.cb.onPause());
    // Daytime record: only while pressed (mouse button / finger held down)
    const press = (e) => {
      e.preventDefault();
      if (this.archiveBtn.setPointerCapture && e.pointerId !== undefined) {
        try {
          this.archiveBtn.setPointerCapture(e.pointerId);
        } catch {
          /* not capturable: release still comes from pointerup / pointerleave */
        }
      }
      this.cb.onArchive(true);
    };
    const release = () => this.cb.onArchive(false);
    this.archiveBtn.addEventListener('pointerdown', press);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) this.archiveBtn.addEventListener(type, release);
    this.archiveBtn.addEventListener('contextmenu', (e) => e.preventDefault()); // long press on phones
    this.tipEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.hideTip();
    });

    this.feed.addEventListener('click', (e) => {
      const btn = e.target.closest('.popup button');
      if (btn) {
        const id = this.popupFor;
        const act = btn.dataset.act;
        this.closePopup();
        if (act === 'yes' && id) this.cb.onReport(id);
        else if (act === 'restore' || act === 'keep') this.cb.onChoose(act);
        return;
      }
      if (e.target.closest('.popup')) return;
      const ex = e.target.closest('.exhibit');
      const blocked = ['locked', 'nosignal', 'archive'].some((c) => this.feed.classList.contains(c));
      if (ex && !blocked) this.openPopup(ex);
      else this.closePopup();
    });
  }

  applyText() {
    this.root.querySelectorAll('.cam-btn').forEach((b, i) => {
      b.querySelector('.cam-no').textContent = t('hud.cam', { n: i + 1 });
      b.querySelector('.cam-name').textContent = t(this.rooms[i].nameKey);
    });
    this.root.querySelector('.cams-title').textContent = t('hud.cameras');
    this.root.querySelector('.warn-title').textContent = t('hud.warnings');
    this.root.querySelector('[data-step="-1"]').textContent = `◀ ${t('hud.prev')}`;
    this.root.querySelector('[data-step="1"]').textContent = `${t('hud.next')} ▶`;
    this.root.querySelector('.pause-btn').textContent = `II ${t('hud.pause')}`;
    this.hud.verify.textContent = t('report.verifying');
    this.root.querySelector('.nosignal-text').textContent = t('osd.noSignal');
    this.missingEl.textContent = t('osd.missing');
    this.archiveEl.textContent = t('osd.archive');
    this.archiveBtn.textContent = t('hud.archive');
    this.root.querySelector('.dawn-label').textContent = t('hud.untilDawn');
    this.lastKey = '';
  }

  reset() {
    this.closePopup();
    this.hideTip();
    this.lastKey = '';
    this.holdUntil = 0;
    this.toastEl.classList.remove('show');
    clearTimeout(this._cardTimer);
    this.lines = [];
    this.lineBusy = false;
    this.cardEl.classList.remove('show');
    this.missedNote = null;
    this.unknownHere = null;
    clearTimeout(this._cueTimer);
    this.cueEl.classList.remove('show');
    this.sweepEl.classList.remove('run');
    this.feed.classList.remove('locked', 'noise', 'nosignal', 'missing', 'dark', 'archive');
    this._hudCache = {};
    this.applyText();
  }

  // "Missed: CAM n (kind)" in the warnings for ms (a plain anomaly faded unreported)
  noteMissed(text, now, ms = 3000) {
    this.missedNote = { text, until: now + ms };
  }

  // One-time explanation on the feed. Click to close, or it goes away by itself.
  showTip(text, ms = 7000) {
    this.tipEl.textContent = text;
    this.tipEl.classList.remove('hidden');
    clearTimeout(this._tipTimer);
    this._tipTimer = setTimeout(() => this.hideTip(), ms);
  }

  hideTip() {
    clearTimeout(this._tipTimer);
    this.tipEl.classList.add('hidden');
  }

  // "No sound": a tiny waveform at the bottom edge for 0.5 s when something happens.
  // pan -1 (left) .. 1 (right), same position as the sound would come from.
  showCue(pan, ms = 500) {
    const p = Math.max(-1, Math.min(1, Number(pan) || 0));
    this.cueEl.style.left = `${50 + p * 44}%`;
    this.cueEl.classList.add('show');
    clearTimeout(this._cueTimer);
    this._cueTimer = setTimeout(() => this.cueEl.classList.remove('show'), ms);
  }

  // "Report an anomaly?" — or, on the night 5 unknown shape, its two choices
  popupContent(exId) {
    const choice = this.unknownHere !== null && exId === this.unknownHere;
    const btns = choice
      ? [['restore', 'finale.restore', ''], ['keep', 'finale.keep', '']]
      : [['yes', 'report.yes', ''], ['no', 'report.no', 'ghost']];
    this.popup.querySelector('.popup-q').textContent = t(choice ? 'finale.ask' : 'report.ask');
    this.popup.querySelector('.popup-btns').innerHTML = btns
      .map(([act, key, cls]) => `<button class="btn small ${cls}" data-act="${act}">${esc(t(key))}</button>`)
      .join('');
    this.popup.classList.toggle('choice', choice);
  }

  openPopup(exEl) {
    this.popupFor = exEl.dataset.ex;
    this.popupContent(this.popupFor);
    this.popup.classList.remove('hidden');
    const feedRect = this.feed.getBoundingClientRect();
    const r = (exEl.querySelector('.hit') || exEl).getBoundingClientRect(); // art: above the model, not its empty margin
    const sx = this.feed.offsetWidth / feedRect.width; // undo stage scaling
    const x = (r.left + r.width / 2 - feedRect.left) * sx;
    const y = (r.top - feedRect.top) * sx;
    const half = this.popup.offsetWidth / 2 + 8; // keep the whole popup on the feed
    const px = Math.max(half, Math.min(this.feed.offsetWidth - half, x));
    const py = Math.max(this.popup.offsetHeight + 18, y);
    this.popup.style.left = `${px}px`;
    this.popup.style.top = `${py}px`;
  }

  // One line at the bottom of the feed (what a fixed anomaly was, or an archive card opening). Play goes on.
  // Lines come one after another, never on top of each other. delay: ms before this one may start.
  showLine(text, ms = 2000, delay = 0) {
    this.lines.push({ text, ms, delay });
    if (!this.lineBusy) this.nextLine();
  }

  nextLine() {
    const it = this.lines.shift();
    if (!it) {
      this.lineBusy = false;
      return;
    }
    this.lineBusy = true;
    clearTimeout(this._cardTimer);
    this._cardTimer = setTimeout(() => {
      this.cardEl.textContent = it.text;
      this.cardEl.classList.add('show');
      this._cardTimer = setTimeout(() => {
        this.cardEl.classList.remove('show');
        this._cardTimer = setTimeout(() => this.nextLine(), LINE_GAP);
      }, it.ms);
    }, it.delay);
  }

  // The line when an archive card opens
  showCard(text, ms = 3200) {
    this.showLine(text, ms);
  }

  closePopup() {
    this.popupFor = null;
    this.popup.classList.add('hidden');
  }

  toast(text, kind = '') {
    this.toastEl.textContent = text;
    this.toastEl.className = `toast show ${kind}`;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 1600);
  }

  sweep(now) {
    this.sweepEl.classList.remove('run');
    void this.sweepEl.offsetWidth; // restart the CSS animation
    this.sweepEl.classList.add('run');
    this.holdUntil = now + 300; // change the picture while the line passes
  }

  renderScene(room, night, archive = false) {
    const unknown = !archive && night.unknown && night.unknown.room === room.id ? night.unknown : null;
    this.unknownHere = unknown ? unknown.exhibit : null;
    const { html, dark, missing } = feedScene(room, night, { archive });
    this.scene.innerHTML = html;
    this.feed.classList.toggle('dark', dark);
    this.feed.classList.toggle('missing', missing);
    this.feed.classList.toggle('archive', archive);
  }

  // Called every frame
  update(night, camIndex, now) {
    const room = this.rooms[camIndex];
    const archive = night.isArchive ? night.isArchive(room.id) : false;
    const key = `${camIndex}:${night.engine.version}:${archive ? 'a' : ''}`;
    if (archive && key !== this.lastKey) this.closePopup();
    if (key !== this.lastKey && (now >= this.holdUntil || archive || this.lastKey.endsWith(':a'))) {
      if (camIndex !== Number(this.lastKey.split(':')[0])) this.closePopup();
      this.lastKey = key;
      this.renderScene(room, night, archive);
    }

    const c = this._hudCache || (this._hudCache = {});
    const set = (k, v) => {
      if (c[k] !== v) {
        c[k] = v;
        this.hud[k].textContent = v;
      }
    };
    // the game clock (00:00 -> 06:00) only on the feed, by REC; the panel counts down to dawn
    const left = night.remaining;
    set('cam', `${t('hud.cam', { n: camIndex + 1 })}  ${t(room.nameKey)}`);
    set('recTime', formatClock(night.clock));
    set('clock', formatCountdown(left));
    const soon = left < DAWN_SOON;
    if (c.soon !== soon) {
      c.soon = soon;
      this.hud.clock.classList.toggle('soon', soon);
    }
    const fill = `${(Math.round(night.progress * 1000) / 10).toFixed(1)}%`;
    if (c.fill !== fill) {
      c.fill = fill;
      this.dawnFill.style.width = fill;
    }
    set('night', t('hud.night', { n: night.number }));
    set('reported', t('hud.reported', { n: night.found }));

    const threat = night.threat;
    const absentRooms = night.engine.absentRooms();
    const absentCams = this.rooms.map((r, i) => (absentRooms.includes(r.id) ? i : -1)).filter((i) => i >= 0);
    const corridorNo = this.corridorCam + 1;
    const unknownCam = night.unknown ? this.rooms.findIndex((r) => r.id === night.unknown.room) : -1;
    let warn = '';
    let warnCls = '';
    if (this.missedNote && now >= this.missedNote.until) this.missedNote = null;
    if (unknownCam >= 0) {
      warn = t('hud.unknown', { n: unknownCam + 1 });
      warnCls = 'hint';
    } else if (threat) {
      warn = t(threat.stage === 'door' ? 'hud.door' : 'hud.corridor', { n: corridorNo });
      warnCls = 'alert';
    } else if (this.missedNote) {
      warn = this.missedNote.text;
      warnCls = 'hint';
    } else if (absentCams.length) {
      warn = t('hud.absent', { n: absentCams.map((i) => i + 1).join(', ') });
      warnCls = 'hint';
    } else if (night.hint) {
      warn = t('hud.hint', { n: night.hint.cam });
      warnCls = 'hint';
    } else {
      warn = t('hud.noWarnings');
    }
    set('warn', warn);
    if (c.warnCls !== warnCls) {
      c.warnCls = warnCls;
      this.hud.warn.className = `warn-body ${warnCls}`;
    }

    const hintCam = unknownCam >= 0 ? unknownCam : night.hint ? night.hint.cam - 1 : -1;
    const threatCam = threat ? this.corridorCam : -1;
    const lostCam = night.signalLoss ? this.rooms.findIndex((r) => r.id === night.signalLoss.room) : -1;
    const sel = `${camIndex}:${hintCam}:${threatCam}:${lostCam}:${absentCams.join(',')}`;
    if (c.sel !== sel) {
      c.sel = sel;
      this.root.querySelectorAll('.cam-btn').forEach((b, i) => {
        b.classList.toggle('active', i === camIndex);
        b.classList.toggle('hinted', i === hintCam);
        b.classList.toggle('absent', absentCams.includes(i) && i !== threatCam);
        b.classList.toggle('threat', i === threatCam);
        b.classList.toggle('lost', i === lostCam);
      });
    }

    const noise = night.noise > 0;
    if (c.noise !== noise) {
      c.noise = noise;
      this.feed.classList.toggle('noise', noise);
    }
    const lost = night.isSignalLost(room.id);
    if (c.lost !== lost) {
      c.lost = lost;
      this.feed.classList.toggle('nosignal', lost);
      if (lost) this.closePopup();
    }

    const locked = night.locked;
    if (c.locked !== locked) {
      c.locked = locked;
      this.feed.classList.toggle('locked', locked);
      this.root.querySelector('.side').classList.toggle('locked', locked);
      if (locked) this.closePopup();
    }

    // the daytime record button: pressed look while shown, greyed where it cannot be used (CAM 6, NO SIGNAL…)
    const canArchive = archive || (night.canArchive ? night.canArchive(room.id) : false);
    const btnState = `${archive ? 'on' : ''}:${canArchive ? '' : 'off'}`;
    if (c.archiveBtn !== btnState) {
      c.archiveBtn = btnState;
      this.archiveBtn.classList.toggle('pressed', archive);
      this.archiveBtn.classList.toggle('off', !canArchive);
      this.archiveBtn.setAttribute('aria-disabled', String(!canArchive));
    }
  }
}
