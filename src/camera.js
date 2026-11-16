// Monitor screen: the camera feed (room + exhibits + CCTV look) and the side panel.

import { t } from './i18n.js';
import { silhouetteSvg } from './silhouettes.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const pad = (n) => String(n).padStart(2, '0');
export const formatClock = ({ h, m }) => `${pad(h)}:${pad(m)}`;

// How the room looks with these active anomalies -> per-exhibit view state
export function viewState(room, activeDefs) {
  const dark = activeDefs.some((d) => d.effect.type === 'dark');
  const items = [];
  for (const ex of room.exhibits) {
    const def = activeDefs.find((d) => d.exhibit === ex.id);
    const fx = def ? def.effect : { type: 'none' };
    const base = {
      ex,
      old: fx.type === 'old',
      flip: fx.type === 'flip',
      gone: fx.type === 'vanish',
      dx: fx.type === 'shift' ? fx.dx || 0 : 0,
      dy: fx.type === 'shift' ? fx.dy || 0 : 0,
      labelKey: fx.type === 'label' ? fx.labelKey : ex.nameKey,
    };
    items.push(base);
    if (fx.type === 'duplicate') items.push({ ...base, dx: fx.dx || 10, copy: true });
  }
  return { dark, items };
}

function artHtml(ex, old) {
  if (ex.image) {
    const src = `assets/exhibits/${ex.id}${old ? '_old' : ''}.webp`;
    return `<img class="art" src="${esc(src)}" alt="" draggable="false">`;
  }
  return silhouetteSvg(old && ex.look.old ? ex.look.old : ex.look.now);
}

function exhibitHtml(it) {
  const { ex } = it;
  const style = `left:${ex.x + it.dx}%;bottom:${100 - ex.y - it.dy}%;width:${ex.w}%`;
  const cls = ['exhibit', ex.hang ? 'hang' : '', ex.kind === 'skeleton' ? 'bone' : '', it.copy ? 'copy' : ''].join(' ');
  return (
    `<div class="${cls}" data-ex="${esc(ex.id)}" style="${style}">` +
    `<div class="spot"></div>` +
    `<div class="figure${it.flip ? ' flip' : ''}${it.gone ? ' gone' : ''}">${artHtml(ex, it.old)}</div>` +
    (ex.hang ? '' : `<div class="pedestal"></div>`) +
    `<div class="plaque">${esc(t(it.labelKey))}</div>` +
    `</div>`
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

export class Monitor {
  constructor(root, { rooms, onSelectCam, onStep, onReport, onPause }) {
    this.root = root;
    this.rooms = rooms;
    this.cb = { onSelectCam, onStep, onReport, onPause };
    this.lastKey = '';
    this.holdUntil = 0;
    this.popupFor = null;
    this.hud = {};
    this.build();
  }

  build() {
    this.root.innerHTML =
      `<div class="feed" id="feed">` +
      `<div class="scene"></div>` +
      `<div class="darkness"></div><div class="tint"></div><div class="scanlines"></div><div class="vignette"></div>` +
      `<div class="osd osd-cam"></div>` +
      `<div class="osd osd-rec"><span class="rec-dot"></span><span class="rec-text">REC</span> <span class="rec-time"></span></div>` +
      `<div class="sweep"></div>` +
      `<div class="verify"><div class="verify-text"></div></div>` +
      `<div class="popup hidden"><div class="popup-q"></div><div class="popup-btns"><button class="btn small" data-act="yes"></button><button class="btn small ghost" data-act="no"></button></div></div>` +
      `<div class="toast"></div>` +
      `</div>` +
      `<aside class="side">` +
      `<div class="clock"></div><div class="night-label"></div>` +
      `<div class="side-title cams-title"></div>` +
      `<div class="cams">${this.rooms
        .map((r, i) => `<button class="cam-btn" data-cam="${i}"><span class="cam-no"></span><span class="cam-name"></span></button>`)
        .join('')}</div>` +
      `<div class="cam-step"><button class="btn small ghost" data-step="-1"></button><button class="btn small ghost" data-step="1"></button></div>` +
      `<div class="side-title warn-title"></div><div class="warn-body"></div>` +
      `<div class="reported"></div>` +
      `<button class="btn small ghost pause-btn"></button>` +
      `</aside>`;

    const q = (s) => this.root.querySelector(s);
    this.feed = q('.feed');
    this.scene = q('.scene');
    this.popup = q('.popup');
    this.toastEl = q('.toast');
    this.sweepEl = q('.sweep');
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

    this.feed.addEventListener('click', (e) => {
      const btn = e.target.closest('.popup button');
      if (btn) {
        const id = this.popupFor;
        this.closePopup();
        if (btn.dataset.act === 'yes' && id) this.cb.onReport(id);
        return;
      }
      if (e.target.closest('.popup')) return;
      const ex = e.target.closest('.exhibit');
      if (ex && !this.feed.classList.contains('locked')) this.openPopup(ex);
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
    this.popup.querySelector('.popup-q').textContent = t('report.ask');
    this.popup.querySelector('[data-act="yes"]').textContent = t('report.yes');
    this.popup.querySelector('[data-act="no"]').textContent = t('report.no');
    this.hud.verify.textContent = t('report.verifying');
    this.lastKey = '';
  }

  reset() {
    this.closePopup();
    this.lastKey = '';
    this.holdUntil = 0;
    this.toastEl.classList.remove('show');
    this.sweepEl.classList.remove('run');
    this.feed.classList.remove('locked');
    this._hudCache = {};
    this.applyText();
  }

  openPopup(exEl) {
    this.popupFor = exEl.dataset.ex;
    const feedRect = this.feed.getBoundingClientRect();
    const r = exEl.getBoundingClientRect();
    const sx = this.feed.offsetWidth / feedRect.width; // undo stage scaling
    const x = (r.left + r.width / 2 - feedRect.left) * sx;
    const y = (r.top - feedRect.top) * sx;
    const px = Math.max(110, Math.min(this.feed.offsetWidth - 110, x));
    const py = Math.max(70, y);
    this.popup.style.left = `${px}px`;
    this.popup.style.top = `${py}px`;
    this.popup.classList.remove('hidden');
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

  renderScene(room, activeDefs) {
    const { dark, items } = viewState(room, activeDefs);
    const th = room.theme;
    let html =
      `<div class="wall" style="background:linear-gradient(${th.wall}, ${th.floor})"></div>` +
      `<div class="floor" style="background:linear-gradient(${th.floor}, #050707)"></div>` +
      `<div class="trim" style="background:${th.accent}"></div>`;
    if (room.corridor) html += corridorHtml();
    html += items.map(exhibitHtml).join('');
    this.scene.innerHTML = html;
    this.feed.classList.toggle('dark', dark);
  }

  // Called every frame
  update(night, camIndex, now) {
    const room = this.rooms[camIndex];
    const key = `${camIndex}:${night.engine.version}`;
    if (key !== this.lastKey && now >= this.holdUntil) {
      if (camIndex !== Number(this.lastKey.split(':')[0])) this.closePopup();
      this.lastKey = key;
      this.renderScene(room, night.engine.activeIn(room.id));
    }

    const c = this._hudCache || (this._hudCache = {});
    const set = (k, v) => {
      if (c[k] !== v) {
        c[k] = v;
        this.hud[k].textContent = v;
      }
    };
    const clock = formatClock(night.clock);
    set('cam', `${t('hud.cam', { n: camIndex + 1 })}  ${t(room.nameKey)}`);
    set('recTime', clock);
    set('clock', clock);
    set('night', t('hud.night', { n: night.number }));
    set('reported', t('hud.reported', { n: night.found }));

    let warn = '';
    let warnCls = '';
    if (night.overloaded) {
      warn = t('hud.overload', { s: Math.ceil(night.overloadLeft) });
      warnCls = 'alert';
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

    const hintCam = night.hint ? night.hint.cam - 1 : -1;
    const sel = `${camIndex}:${hintCam}`;
    if (c.sel !== sel) {
      c.sel = sel;
      this.root.querySelectorAll('.cam-btn').forEach((b, i) => {
        b.classList.toggle('active', i === camIndex);
        b.classList.toggle('hinted', i === hintCam);
      });
    }

    const locked = night.locked;
    if (c.locked !== locked) {
      c.locked = locked;
      this.feed.classList.toggle('locked', locked);
      this.root.querySelector('.side').classList.toggle('locked', locked);
      if (locked) this.closePopup();
    }
  }
}
