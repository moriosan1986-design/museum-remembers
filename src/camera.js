// Monitor screen: the camera feed (room + exhibits + CCTV look) and the side panel.

import { t, dict, getLang } from './i18n.js';
import { anomalies, oldVariant, reportedBy, MARK_TYPES } from '../data/anomalies.js';
import { silhouetteSvg, VIEW_W, VIEW_H } from './silhouettes.js';
import { art, hasNow, hasOld, hasRoom, exhibitSrc, roomSrc, PLINTH_SRC } from '../data/art-manifest.js';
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
// Returns { dark, items, missing, marks }. marks: the footprints / figure anomalies of the room (drawn by marksHtml).
// A swapped model stands where the other one stood (dx / dy, its depth too); its plaque stays (swapped: true).
export function viewState(room, activeDefs, absentIds = [], extra = [], unknown = null) {
  const dark = activeDefs.some((d) => d.effect.type === 'dark');
  const items = [];
  for (const ex of [...room.exhibits, ...extra]) {
    const absent = absentIds.includes(ex.id);
    const def = absent ? null : activeDefs.find((d) => reportedBy(d, ex.id));
    const fx = def ? def.effect : { type: 'none' };
    let dx = 0;
    let dy = 0;
    if (fx.type === 'swap') {
      const other = room.exhibits.find((e) => e.id === (def.exhibit === ex.id ? fx.with : def.exhibit));
      if (other) {
        dx = other.x - ex.x;
        dy = other.y - ex.y;
      }
    }
    const base = {
      ex,
      unknownLook: unknown && unknown.exhibit === ex.id ? unknown.look : null,
      old: fx.type === 'old',
      variant: oldVariant(def) || 'old', // which old look ('old' / 'old2'), used when old is true
      flip: fx.type === 'flip',
      upside: fx.type === 'upside',
      gone: fx.type === 'vanish' || absent,
      absent,
      dx,
      dy,
      swapped: fx.type === 'swap',
      labelKey: fx.type === 'label' ? fx.labelKey : ex.nameKey,
    };
    items.push(base);
    if (fx.type === 'duplicate') items.push({ ...base, dx: fx.dx || 10, copy: true });
  }
  const marks = activeDefs.filter((d) => MARK_TYPES.includes(d.effect.type));
  return { dark, items, missing: absentIds.length > 0, marks };
}

// Where the figure stands on the corridor camera: far end (corridor) or filling the frame (door)
export function shadowState(threat, findExhibit) {
  if (!threat) return null;
  const ex = findExhibit(threat.def.room, threat.def.exhibit);
  if (!ex) return null;
  // def: the anomaly that brought it down (its shadow takes the old look that anomaly showed)
  return { ex, near: threat.stage === 'door', def: threat.def };
}

// ---------- what is drawn for an exhibit: real art (data/art-manifest.js) or a silhouette ----------
// Returns { kind: 'art', src } or { kind: 'sil', key }
//   now look : <id>.webp if listed, else the silhouette
//   old look : <id>_<variant>.webp if listed, else that old silhouette (even when the now look is art).
//              variant: 'old' (look.old) or 'old2' (look.old2)
//   unknown  : <id>_unknown.webp if listed, else the placeholder silhouette
export function figureArt(ex, { old = false, variant = 'old', unknownLook = null } = {}, m = art) {
  if (unknownLook) return m.unknown ? { kind: 'art', src: exhibitSrc(ex.id, 'unknown') } : { kind: 'sil', key: unknownLook };
  const v = variant || 'old';
  if (old && ex.look[v]) return hasOld(ex.id, m, v) ? { kind: 'art', src: exhibitSrc(ex.id, v) } : { kind: 'sil', key: ex.look[v] };
  return hasNow(ex.id, m) ? { kind: 'art', src: exhibitSrc(ex.id) } : { kind: 'sil', key: ex.look.now };
}

// The game draws a pedestal only where the picture has none: silhouettes (not hung), and art
// exhibits that left their pedestal (then pedestal + plaque stay, like an empty stand). An art exhibit on a
// cart (data/rooms.js cart) takes the cart with it: only its plaque stays.
export function showsPedestal(it, m = art) {
  if (it.ex.hang || it.ex.kind === 'plaque') return false;
  const fa = figureArt(it.ex, it, m);
  if (it.absent && it.ex.cart && fa.kind === 'art') return false;
  return fa.kind !== 'art' || !!it.absent;
}

// The empty plinth picture (PLINTH_SRC) for an art exhibit that left its pedestal, where its picture of now has
// the pedestal drawn (data/rooms.js plinth, 0-1 of the square picture). null -> the plain CSS stand (.pedestal):
// no plinth on the exhibit, or the art list has no plinth picture.
export function plinthBox(it, m = art) {
  const p = it.ex.plinth;
  if (!m.plinth || !Array.isArray(p) || p.length !== 4) return null;
  if (!showsPedestal(it, m) || figureArt(it.ex, it, m).kind !== 'art') return null;
  const [x0, x1, y0, y1] = p;
  return { x0, x1, y0, y1 };
}

const pct = (v) => `${Math.round(v * 100000) / 1000}%`;
// Drawn inside the figure (same square), so it gets the camera look of the picture: dim copy + spotlit copy
// (the spotlight mask over the whole square, as on the picture), depth --shade. Its own box takes clicks.
function plinthHtml(b) {
  const box = `left:${pct(b.x0)};top:${pct(b.y0)};width:${pct(b.x1 - b.x0)};height:${pct(b.y1 - b.y0)}`;
  const img = `<img class="art" src="${esc(PLINTH_SRC)}" alt="" draggable="false" style="${box}">`;
  return `<div class="plinth">${img}<div class="plinth-lit">${img}</div><div class="plinth-hit" style="${box}"></div></div>`;
}

function figureInner(fa) {
  if (fa.kind !== 'art') return silhouetteSvg(fa.key);
  const src = esc(fa.src);
  // two copies: the dim one, and a brighter one masked to the spotlight
  return `<img class="art" src="${src}" alt="" draggable="false"><img class="art lit" src="${src}" alt="" draggable="false"><div class="hit"></div>`;
}

// ---------- layout (feed pixels). The CSS draws the same boxes; the tests check them. ----------
export const FEED = { w: 1000, h: 720 };
export const PEDESTAL_H = 16;
const SIL_RATIO = VIEW_H / VIEW_W;
const DEFAULT_FOOT = 0.06;
const DEFAULT_HEAD = 0.06;
const HIT_INSET = 0.04; // the art's clickable area leaves this much of the width on each side
// Depth: further back (smaller y) is darker. Tune here.
export const DEPTH = { farY: 74, nearY: 93, farShade: 0.72 };

export function depthShade(ex) {
  if (typeof ex.shade === 'number') return ex.shade;
  const k = Math.max(0, Math.min(1, (ex.y - DEPTH.farY) / (DEPTH.nearY - DEPTH.farY)));
  return Math.round((DEPTH.farShade + (1 - DEPTH.farShade) * k) * 100) / 100;
}

// The plaque rail: one band at the bottom of the feed holding every plaque (style.css .rail-*).
//   h      : band height, share of the feed height
//   plaqueH: one plaque (12 px text, line 16 px + padding 2 + border 1, top and bottom)
//   gap    : at least this share of the feed width between two plaques
//   edge   : px kept free at the left / right end of the feed
export const RAIL = { h: 0.07, plaqueH: 22, gap: 0.005, edge: 6 };
export const RAIL_TOP = FEED.h * (1 - RAIL.h);
const PLAQUE_PAD = 14; // padding 6 + border 1, left and right

// ---------- touch layout: phones held sideways (main.js sets it with <html class="touch">) ----------
// The stage is still 1280 x 720 scaled to the screen (about 0.5-0.6 on a phone), so what a finger presses is made
// bigger in stage pixels. style.css draws the same sizes under html.touch; the tests check that both match.
//   rail: the plaque rail. plaqueH 54: the front row stands on 92.5 % (666 px), so 720 - 666 px is all the room
//         under it (no plaque may cover an exhibit). font: text size, pad: padding 10 + border 1, left and right.
//         The band is the bottom 7.5 % (54 px), the plaque fills it.
//   wall: the wall plaque (night 5 guard plaque): text size, and at least this tall (a finger's press).
//         14 px keeps it clear of the skeleton in the Prep Lab (it stays where it is; memo 32 tried 15-17 px,
//         they reach the skeleton). The rail text is 18 px (memo 32, was 17): 19 px and up push the ja
//         Cretaceous plaques out of the feed.
//   side: the side panel (280 x 720), heights of each part from top to bottom (style.css, html.touch .side ...).
//         The cameras are 2 columns x 3 rows; ◀ ▶ and the "Cameras" / "Warnings" titles are not shown.
export const TOUCH = {
  rail: { h: 0.075, plaqueH: 54, gap: 0.005, edge: 6, font: 18, pad: 22 },
  wall: { font: 14, minH: 56 },
  side: { h: 720, pad: 10, gap: 6, dawn: 76, night: 18, camH: 84, camGap: 6, camCols: 2, archiveH: 84, warnH: 74, reported: 24, pauseH: 84 },
  minPress: 84, // buttons pressed with a finger: at least this tall in stage pixels (44 CSS px at a scale of about 0.53)
  // Full screens in 720 px with no scrolling: the height of each part, top to bottom (style.css html.touch ..., the
  // tests add them up). pad: top / bottom padding, gap: between the parts.
  //   title: REC, the name (64 px text on a 72 px line), the tagline, Start (96 px, the nights beside it) or the
  //          "choose your sound" line, then three lines of 84 px buttons: sound + volume / language + scares /
  //          how to play + archive; the endings seen, the notice and "GitHub Game Off 2026". pairGap: between the
  //          two settings of one line.
  //   pause: two columns. Left: "Paused" (44 px text, 52 px line), resume + quit, sound, volume, scares, the seed.
  //          Right (rulesW wide): the rules board; wrap: lines a rule or a control line may take at most.
  //   intro: NIGHT n, the security log page (pageY / pageX: padding + border), the head, the text, Begin.
  //   lastLog: R's last entry in the ending, wider than elsewhere so it fits.
  //          text: size of the tagline, the prompt, the setting labels and the endings seen (memo 32: 22 -> 26 px).
  title: { pad: 16, gap: 12, name: 64, nameLine: 72, tag: 32, prompt: 32, start: 96, row: 84, marks: 32, notice: 28, foot: 24, pairGap: 40, text: 26 },
  pause: { pad: 24, gap: 12, colGap: 48, h2: 52, row: 84, seed: 20, rulesW: 640, wrap: 2,
    board: { padY: 12, padX: 22, border: 1, title: 30, titleBelow: 16, ruleFont: 26, rule: 32, indent: 1.6, listBelow: 8, controlsAbove: 7, controlFont: 22, control: 26 } },
  //   intro: pageW 1000 / line 30 since night 4's log got four more lines (it still fits without scrolling);
  //   line 28 and lastLog line 26 since the English was rewritten as plainer, longer sentences (memo 25).
  //   memo 32 (bigger text on phones): pageW 1180, font 24 / line 30 (26 px makes night 4 taller than 720 px);
  //   lastLog 1180 wide, font 23 / line 26 (24 px and up reach the "Tap to continue" hint). The pause rules 26 px.
  intro: { pad: 24, gap: 18, night: 52, pageW: 1180, pageMin: 300, pageY: 54, pageX: 72, head: 34, font: 24, line: 30, begin: 84 },
  lastLog: { w: 1180, padY: 36, padX: 80, head: 34, font: 23, line: 26 },
  //   result: dawn with new archive cards (memo 31), two columns like the pause. Left (sideW wide, never scrolls):
  //           "6:00 AM" (h2 line), "You made it through Night n" (sub), the three stats one per line (stat), the
  //           buttons one under the other (row each, btnGap between). Right: the cards; only the card text scrolls,
  //           ◀ ▶ and the page number stay under it. padX: left / right padding of the screen.
  //           subFont / statFont: text sizes of the sub line and the stats (memo 32: 28 / 26 px).
  result: { pad: 24, padX: 32, gap: 12, colGap: 40, sideW: 520, h2: 52, sub: 34, subFont: 28, stat: 34, statFont: 26, row: 84, btnGap: 12 },
  screenH: 720,
};
let touchLayout = false;
export function setTouchLayout(on) {
  touchLayout = !!on;
}
export function isTouchLayout() {
  return touchLayout;
}
// The rail as laid out now (PC: RAIL, touch: TOUCH.rail) and the top of its band
export const railMetrics = () => (touchLayout ? TOUCH.rail : RAIL);
export const railTop = () => FEED.h * (1 - railMetrics().h);

// Height of the side panel in the touch layout, from its parts (it must fit in 720 px, no scrolling)
export function sideTouchHeight(camCount, S = TOUCH.side) {
  const rows = Math.ceil(camCount / S.camCols);
  const cams = rows * S.camH + (rows - 1) * S.camGap;
  const parts = [S.dawn, S.night, cams, S.archiveH, S.warnH, S.reported, S.pauseH];
  return S.pad * 2 + parts.reduce((a, b) => a + b, 0) + (parts.length - 1) * S.gap;
}

// Estimated width of a text at 12 px (or size px): full-width characters 1 em, capitals / digits a bit wider than the rest
export function textWidth(s, size = 12) {
  let w = 0;
  for (const c of String(s)) {
    if (c.charCodeAt(0) > 0xff) w += 12.5;
    else if (/[A-Z0-9]/.test(c)) w += 8.2;
    else w += 6.9;
  }
  return size === 12 ? w : (w * size) / 12;
}

// Width of a rail plaque with this text (in the language shown now, or lang)
export function plaqueWidth(labelKey, lang = getLang()) {
  const s = (dict[lang] && dict[lang][labelKey]) || dict.en[labelKey] || labelKey;
  if (touchLayout) return Math.ceil(textWidth(s, TOUCH.rail.font) + TOUCH.rail.pad);
  return Math.ceil(textWidth(s) + PLAQUE_PAD);
}

// Every text an exhibit's plaque can show (its name, and what a "plaque rewritten" anomaly makes it read).
// The rail keeps room for the longest, so a rewritten plaque stays where it was.
function plaqueKeys(ex) {
  const keys = [ex.nameKey];
  for (const a of anomalies) if (a.exhibit === ex.id && a.effect.type === 'label') keys.push(a.effect.labelKey);
  return keys;
}

// The wall plaque (night 5 guard plaque): stays on the wall, its own box (12 px, line 1.4, 1-2 lines;
// touch: TOUCH.wall.font px and at least TOUCH.wall.minH tall)
function wallPlaqueBox(it) {
  const { ex } = it;
  const cx = ((ex.x + it.dx) / 100) * FEED.w;
  const bottom = ((ex.y + it.dy) / 100) * FEED.h;
  const size = touchLayout ? TOUCH.wall.font : 12;
  let w = 0;
  let lines = 1;
  for (const lang of ['en', 'ja']) {
    const ls = String(dict[lang][it.labelKey] || it.labelKey).split('\n');
    lines = Math.max(lines, ls.length);
    w = Math.max(w, ...ls.map((l) => textWidth(l, size)));
  }
  w = Math.ceil(w + 18);
  const h = touchLayout ? Math.max(TOUCH.wall.minH, lines * size * 1.4 + 8) : lines * 12 * 1.4 + 8;
  return { x0: cx - w / 2, x1: cx + w / 2, y0: bottom - h, y1: bottom };
}

// Boxes of one view item, each { x0, y0, x1, y1 } in feed pixels:
//   figure: the picture / silhouette element, hit: its clickable area,
//   body  : what is drawn (model, silhouette, pedestal; for pictures from the top of the picture down to the
//           drawn pedestal), anchor: { x, y } where its plaque's leader line ends (bottom of the pedestal /
//           lower end of a hung model), z: depth
//   wall plaque: { figure: null, hit, plaque, body, z }
export function exhibitLayout(it, m = art) {
  const { ex } = it;
  const W = (ex.w / 100) * FEED.w;
  const cx = ((ex.x + it.dx) / 100) * FEED.w;
  const bottom = ((ex.y + it.dy) / 100) * FEED.h;
  const z = exhibitZ(it);
  if (ex.kind === 'plaque') {
    const plaque = wallPlaqueBox(it);
    return { figure: null, hit: plaque, plaque, body: plaque, z };
  }
  // a swapped model stands elsewhere, but its plaque's leader line still ends where it belongs
  const anchor = it.swapped ? { x: (ex.x / 100) * FEED.w, y: (ex.y / 100) * FEED.h } : { x: cx, y: bottom };
  const fa = figureArt(ex, it, m);
  const ped = showsPedestal(it, m) && fa.kind !== 'art' ? PEDESTAL_H : 0; // on art it overlaps the picture
  if (fa.kind === 'art') {
    const foot = ex.foot ?? DEFAULT_FOOT;
    const head = ex.head ?? DEFAULT_HEAD;
    const y0 = bottom - W * (1 - foot);
    const figure = { x0: cx - W / 2, x1: cx + W / 2, y0, y1: y0 + W };
    const hit = { x0: figure.x0 + W * HIT_INSET, x1: figure.x1 - W * HIT_INSET, y0: y0 + W * head, y1: y0 + W * (1 - foot) };
    const body = { x0: figure.x0, x1: figure.x1, y0, y1: bottom };
    const pb = plinthBox(it, m);
    // the empty plinth picture (left its pedestal): its box, also clickable
    const plinth = pb ? { x0: figure.x0 + W * pb.x0, x1: figure.x0 + W * pb.x1, y0: y0 + W * pb.y0, y1: y0 + W * pb.y1 } : null;
    return { figure, hit, body, anchor, z, art: true, ...(plinth ? { plinth } : {}) };
  }
  const h = W * SIL_RATIO;
  const y0 = bottom - ped - h;
  const figure = { x0: cx - W / 2, x1: cx + W / 2, y0, y1: y0 + h };
  // the whole exhibit box takes clicks
  const body = { x0: figure.x0, x1: figure.x1, y0, y1: bottom };
  return { figure, hit: { ...body }, body, anchor, z, art: false };
}

// Where the plaques of these view items sit on the rail (wall plaques are not on it).
// Each plaque goes under its exhibit (left to right in the same order, a copy right after its original);
// plaques that would touch are pushed apart (at least RAIL.gap apart) and kept inside the feed.
// Returns [{ it, x0, x1, y0, y1, anchor }] in rail order.
export function railLayout(items, m = art) {
  const R = railMetrics();
  const top = touchLayout ? railTop() : RAIL_TOP;
  const gap = R.gap * FEED.w;
  const y0 = top + (FEED.h - top - R.plaqueH) / 2;
  const list = items
    .map((it, i) => ({ it, i }))
    .filter(({ it }) => it.ex.kind !== 'plaque')
    .map(({ it, i }) => {
      const { anchor } = exhibitLayout(it, m);
      const w = plaqueWidth(it.labelKey);
      const slot = Math.max(w, ...plaqueKeys(it.ex).map((k) => plaqueWidth(k)));
      return { it, i, anchor, w, slot, off: 0 };
    })
    .sort((a, b) => a.anchor.x - b.anchor.x || (a.it.copy ? 1 : 0) - (b.it.copy ? 1 : 0) || a.i - b.i);
  // runs of plaques that touch, each centred on its exhibits as well as it can
  const place = (b) => {
    let off = 0;
    let s = 0;
    for (const p of b.items) {
      p.off = off + p.slot / 2;
      s += p.anchor.x - p.off;
      off += p.slot + gap;
    }
    b.w = off - gap;
    b.x0 = Math.max(R.edge, Math.min(FEED.w - R.edge - b.w, s / b.items.length));
  };
  const blocks = [];
  for (const p of list) {
    const b = { items: [p] };
    place(b);
    blocks.push(b);
    while (blocks.length > 1) {
      const a = blocks[blocks.length - 2];
      const c = blocks[blocks.length - 1];
      if (a.x0 + a.w + gap <= c.x0 + 1e-6) break;
      const merged = { items: [...a.items, ...c.items] };
      place(merged);
      blocks.splice(-2, 2, merged);
    }
  }
  const out = [];
  for (const b of blocks) {
    for (const p of b.items) {
      const cx = b.x0 + p.off;
      out.push({ it: p.it, x0: cx - p.w / 2, x1: cx + p.w / 2, y0, y1: y0 + R.plaqueH, anchor: p.anchor });
    }
  }
  return out;
}

const r1 = (v) => Math.round(v * 10) / 10;

// The rail as drawn: a thin dark band, a faint leader line from each plaque up to its exhibit, the plaques.
// The plaques take clicks like their exhibit (data-ex).
export function railHtml(items, m = art) {
  const lay = railLayout(items, m);
  if (!lay.length) return '';
  const lines = lay
    .map((p) => `<line x1="${r1((p.x0 + p.x1) / 2)}" y1="${r1(p.y0)}" x2="${r1(p.anchor.x)}" y2="${r1(p.anchor.y)}"/>`)
    .join('');
  const plaques = lay
    .map(
      (p) =>
        `<div class="rail-plaque" data-ex="${esc(p.it.ex.id)}" style="left:${r1(p.x0)}px;top:${r1(p.y0)}px;width:${r1(p.x1 - p.x0)}px">${esc(t(p.it.labelKey))}</div>`,
    )
    .join('');
  return (
    `<div class="rail"><div class="rail-band"></div>` +
    `<svg class="rail-lines" viewBox="0 0 ${FEED.w} ${FEED.h}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>` +
    `${plaques}</div>`
  );
}

// What a click on the feed reports: an exhibit, a plaque on the rail (= its exhibit), or footprints / a figure
export const PICK = '.exhibit, .rail-plaque, .extra';
export function pickedExhibit(target) {
  const el = target && target.closest ? target.closest(PICK) : null;
  return el && el.dataset && el.dataset.ex ? el : null;
}

// The popup is for the room itself (a click on the wall / floor): "yes" reports the room (exhibit null)
export const ROOM = '@room';

// What a click on the feed (not on the popup) does: 'exhibit' (its popup), 'room' (the room popup) or 'close'.
//   ex: pickedExhibit(target). blocked: locked / NO SIGNAL / daytime record on screen -> nothing opens.
//   A click on the wall / floor while a popup is open only closes it (as before).
export function feedAction(ex, { blocked = false, popupOpen = false } = {}) {
  if (blocked) return 'close';
  if (ex) return 'exhibit';
  return popupOpen ? 'close' : 'room';
}

// Nearer exhibits (larger y) are drawn in front; a copy sits just in front of its original
export function exhibitZ(it) {
  return Math.round(it.ex.y + it.dy) * 2 + (it.copy ? 1 : 0);
}

export function exhibitHtml(it, m = art) {
  const { ex } = it;
  // no z-index / transform on the exhibit itself: its figure is stacked by depth (--z).
  // Its plaque is not here but on the rail at the bottom of the feed (railHtml).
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
  // depth (darkness) where it stands now: a swapped model takes the other one's
  const shade = depthShade(it.dy ? { ...ex, y: ex.y + it.dy } : ex);
  // left its pedestal: the empty plinth picture where the drawn one was (or, without one, the plain stand)
  const pb = plinthBox(it, m);
  return (
    `<div class="${cls}" data-ex="${esc(ex.id)}" style="${style};--shade:${shade}${vars}">` +
    `<div class="spot"></div>` +
    `<div class="figure${it.flip ? ' flip' : ''}${it.upside ? ' upside' : ''}${it.gone ? ' gone' : ''}">${figureInner(fa)}${pb ? plinthHtml(pb) : ''}</div>` +
    (showsPedestal(it, m) && !pb ? `<div class="pedestal"></div>` : '') +
    // a hung model that came down leaves its cut wires (one that vanished leaves nothing)
    (ex.hang && it.absent ? `<div class="cut-wires"><i></i><i></i></div>` : '') +
    `</div>`
  );
}

// All exhibits of one view (viewState().items) and their plaque rail, as the camera draws them. No DOM needed.
// Wrap exhibitHtml: map would pass the index as its second argument (the art list).
export function sceneHtml(items) {
  return items.map((it) => exhibitHtml(it)).join('') + railHtml(items);
}

// ---------- footprints and the figure: things added to a room (data/anomalies.js MARK), not exhibits ----------
// They are reported themselves (data-ex = MARK.prints / MARK.intruder), never by the room report.
// The tests check that their box (hit) is on no exhibit's clickable area, wall plaque or the plaque rail.
//   TRAIL : footprints. count prints from trail start to end, each len x wid px (3 toes, pointing the way it
//           walked), left / right feet side px off the line, nearer ones a little bigger (near), the box pad px
//           around them (the whole row takes clicks, one band).
//   FIGURE: someone standing. h: height, share of the feed height; ratio: width / height. hitFoot: share of its
//           height at the feet that takes no clicks (the feet may reach into the clickable box of a model in
//           front; the rest of the figure must not). The drawn box (box) is the whole figure; hit is what is checked.
export const TRAIL = { count: 7, len: 13, wid: 10, side: 4.5, near: 1.25, pad: 4 };
export const FIGURE = { h: 0.2, ratio: 0.36, hitFoot: 0.15 };
const PRINT_SHAPE =
  '<ellipse cx="-3.6" cy="0" rx="2.7" ry="2.2"/>' +
  '<path d="M-1.6 -0.7 L5.2 -4.4 M-1.2 0 L6.5 0 M-1.6 0.7 L5.2 4.4"/>';
const FIGURE_SHAPE =
  '<ellipse cx="18" cy="9" rx="6.2" ry="7.6"/>' +
  '<path d="M18 17 C11 17 6 19.5 5 25 L3 52 C3 55 6 55 7 52 L9 34 L10 58 L10.5 97 C10.5 100 16 100 16.5 97 L18 62 ' +
  'L19.5 97 C20 100 25.5 100 25.5 97 L26 58 L27 34 L29 52 C30 55 33 55 33 52 L31 25 C30 19.5 25 17 18 17 Z"/>';

// Where a footprints / figure anomaly is drawn, in feed pixels: { type, box, hit, prints? }
//   box: the element (the footprints: the same as hit; the figure: the whole person, hit is its upper part)
//   prints: [{ x, y, scale }] centre of each print; angle: the way it walked (degrees)
export function markLayout(def) {
  const fx = def.effect;
  if (fx.type === 'prints') {
    const T = TRAIL;
    const { x0, y0, x1, y1 } = fx.trail;
    const ax = (x0 / 100) * FEED.w;
    const ay = (y0 / 100) * FEED.h;
    const bx = (x1 / 100) * FEED.w;
    const by = (y1 / 100) * FEED.h;
    const ang = Math.atan2(by - ay, bx - ax);
    const nx = -Math.sin(ang);
    const ny = Math.cos(ang);
    const prints = [];
    for (let i = 0; i < T.count; i++) {
      const k = T.count > 1 ? i / (T.count - 1) : 0;
      const s = i % 2 ? 1 : -1;
      prints.push({ x: ax + (bx - ax) * k + nx * T.side * s, y: ay + (by - ay) * k + ny * T.side * s, scale: 1 + (T.near - 1) * k });
    }
    const r = (p) => (Math.max(T.len, T.wid) / 2) * p.scale + T.pad;
    const hit = {
      x0: Math.min(...prints.map((p) => p.x - r(p))),
      x1: Math.max(...prints.map((p) => p.x + r(p))),
      y0: Math.min(...prints.map((p) => p.y - r(p))),
      y1: Math.max(...prints.map((p) => p.y + r(p))),
    };
    return { type: 'prints', box: hit, hit, prints, angle: (ang * 180) / Math.PI };
  }
  const h = FIGURE.h * FEED.h;
  const w = h * FIGURE.ratio;
  const cx = (fx.x / 100) * FEED.w;
  const bottom = (fx.y / 100) * FEED.h;
  const box = { x0: cx - w / 2, x1: cx + w / 2, y0: bottom - h, y1: bottom };
  return { type: 'intruder', box, hit: { ...box, y1: bottom - h * FIGURE.hitFoot } };
}

// The footprints / figures of a view (viewState().marks). Under every model (on the floor / far back).
export function marksHtml(marks) {
  return marks
    .map((def) => {
      const l = markLayout(def);
      const hit = l.box;
      const w = hit.x1 - hit.x0;
      const h = hit.y1 - hit.y0;
      const box = `left:${r1(hit.x0)}px;top:${r1(hit.y0)}px;width:${r1(w)}px;height:${r1(h)}px`;
      const id = esc(def.exhibit);
      if (l.type === 'prints') {
        const prints = l.prints
          .map((p) => `<g transform="translate(${r1(p.x - hit.x0)} ${r1(p.y - hit.y0)}) rotate(${r1(l.angle)}) scale(${Math.round(p.scale * 100) / 100})">${PRINT_SHAPE}</g>`)
          .join('');
        return `<div class="extra prints" data-ex="${id}" style="${box}"><svg viewBox="0 0 ${r1(w)} ${r1(h)}" aria-hidden="true">${prints}</svg></div>`;
      }
      // only .hit takes clicks (the box less its feet, FIGURE.hitFoot)
      const hitH = `height:${r1(l.hit.y1 - l.hit.y0)}px`;
      return `<div class="extra intruder" data-ex="${id}" style="${box}"><svg viewBox="0 0 36 100" preserveAspectRatio="none" aria-hidden="true">${FIGURE_SHAPE}</svg><i class="hit" style="${hitH}"></i></div>`;
    })
    .join('');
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
  return `<div class="exhibit shadow ${sh.near ? 'near' : 'far'}" data-ex="${esc(SHADOW)}"><div class="figure">${shadowArtHtml(sh.ex, undefined, sh.def)}</div></div>`;
}

// What the feed shows for this room: { html, dark, missing }. No DOM needed.
//   archive: true -> the daytime record photo: the room as it should be (every exhibit in its look of now,
//            facing its usual way, one of each, in its own place, its own plaque, lights on, nobody gone, no
//            footprints, nobody standing there). The fixed things of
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
  const { dark, items, missing, marks } = viewState(room, engine.activeIn(room.id), engine.absentIn(room.id), extra, unknown);
  if (room.corridor) {
    if (!hasRoom(room.id)) html += corridorHtml();
    const sh = shadowState(night.threat, findExhibit);
    if (sh) html += shadowHtml(sh);
  }
  return { html: html + marksHtml(marks) + sceneHtml(items), dark, missing };
}

// The one line after a right report: what the anomaly was (i18n key)
export function explainKey(def) {
  return `explain.${def.effect.type}`;
}

// Gap (ms) between two lines at the bottom of the feed, so they never overlap
export const LINE_GAP = 350;

// The side panel (the same markup on PC and touch; the touch layout is style.css html.touch .side ...)
export function sideHtml(rooms) {
  return (
    `<aside class="side">` +
    `<div class="dawn"><div class="dawn-label"></div><div class="clock"></div>` +
    `<div class="dawn-bar"><div class="dawn-track"><div class="dawn-fill"></div></div><span class="dawn-end">06:00</span></div></div>` +
    `<div class="night-label"></div>` +
    `<div class="side-title cams-title"></div>` +
    `<div class="cams">${rooms
      .map((r, i) => `<button class="cam-btn" data-cam="${i}"><span class="cam-no"></span><span class="cam-name"></span></button>`)
      .join('')}</div>` +
    `<div class="cam-step"><button class="btn small ghost" data-step="-1"></button><button class="btn small ghost" data-step="1"></button></div>` +
    `<button class="btn small archive-photo-btn" type="button"></button>` +
    `<div class="side-title warn-title"></div><div class="warn-body"></div>` +
    `<div class="reported"></div>` +
    `<button class="btn small ghost pause-btn"></button>` +
    `</aside>`
  );
}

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
      `<div class="osd osd-archive"><span class="osd-archive-label"></span><span class="archive-time"><span class="archive-time-fill"></span></span></div>` +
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
      sideHtml(this.rooms);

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
    this.archiveEl = q('.osd-archive-label');
    this.archiveFill = q('.archive-time-fill');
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
    // Daytime record: one click (tap) shows the photo for a few seconds (main.js decides if it can)
    this.archiveBtn.addEventListener('click', (e) => {
      e.preventDefault();
      this.cb.onArchive();
    });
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
        if (act === 'yes' && id) this.cb.onReport(id === ROOM ? null : id);
        else if (act === 'restore' || act === 'keep') this.cb.onChoose(act);
        return;
      }
      if (e.target.closest('.popup')) return;
      const ex = pickedExhibit(e.target); // an exhibit, or its plaque on the rail
      const blocked = ['locked', 'nosignal', 'archive'].some((c) => this.feed.classList.contains(c));
      const act = feedAction(ex, { blocked, popupOpen: this.popupFor !== null });
      if (act === 'exhibit') this.openPopup(ex);
      else if (act === 'room') this.openRoomPopup(e.clientX, e.clientY);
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
    // the button text (uses left) is set in update()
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

  // The layout changed (touch on / off): the feed is drawn again with the plaques of that layout
  relayout() {
    this.closePopup();
    this.lastKey = '';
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

  // "Report an anomaly?" ("Report this room?" for the wall / floor) — or, on the night 5 unknown shape, its two choices
  popupContent(exId) {
    const choice = this.unknownHere !== null && exId === this.unknownHere;
    const btns = choice
      ? [['restore', 'finale.restore', ''], ['keep', 'finale.keep', '']]
      : [['yes', 'report.yes', ''], ['no', 'report.no', 'ghost']];
    this.popup.querySelector('.popup-q').textContent = t(choice ? 'finale.ask' : exId === ROOM ? 'report.room' : 'report.ask');
    this.popup.querySelector('.popup-btns').innerHTML = btns
      .map(([act, key, cls]) => `<button class="btn small ${cls}" data-act="${act}">${esc(t(key))}</button>`)
      .join('');
    this.popup.classList.toggle('choice', choice);
  }

  openPopup(exEl) {
    this.popupFor = exEl.dataset.ex;
    this.popupContent(this.popupFor);
    this.popup.classList.remove('hidden');
    const r = (exEl.querySelector('.hit') || exEl).getBoundingClientRect(); // art: above the model, not its empty margin
    this.placePopup(r.left + r.width / 2, r.top);
  }

  // The room itself (a click on the wall / floor): the popup right where it was clicked
  openRoomPopup(clientX, clientY) {
    this.popupFor = ROOM;
    this.popupContent(ROOM);
    this.popup.classList.remove('hidden');
    this.placePopup(clientX, clientY);
  }

  // Popup above this point of the window (client px), kept whole on the feed
  placePopup(clientX, clientY) {
    const feedRect = this.feed.getBoundingClientRect();
    const sx = this.feed.offsetWidth / feedRect.width; // undo stage scaling
    const x = (clientX - feedRect.left) * sx;
    const y = (clientY - feedRect.top) * sx;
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

  toast(text, kind = '', ms = 1600) {
    this.toastEl.textContent = text;
    this.toastEl.className = `toast show ${kind}`;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), ms);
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

    // the daytime record button: uses left, pressed look while shown,
    // greyed where it cannot be used (CAM 6, NO SIGNAL…) or when none are left
    const st = archiveButtonState(night, room.id);
    const btnState = `${st.text}:${st.on ? 'on' : ''}:${st.off ? 'off' : ''}`;
    if (c.archiveBtn !== btnState) {
      c.archiveBtn = btnState;
      this.archiveBtn.textContent = st.text;
      this.archiveBtn.classList.toggle('pressed', st.on);
      this.archiveBtn.classList.toggle('off', st.off);
      this.archiveBtn.setAttribute('aria-disabled', String(st.off));
    }
    // the thin bar by ARCHIVE PHOTO: the photo's time left, shrinking to nothing
    const share = archive ? `${(Math.round(night.archiveShare * 1000) / 10).toFixed(1)}%` : '0.0%';
    if (c.archiveFill !== share) {
      c.archiveFill = share;
      this.archiveFill.style.width = share;
    }
  }
}

// The daytime record button for the room on screen: { text, on (photo shown), off (cannot be pressed) }
export function archiveButtonState(night, roomId) {
  const on = night.isArchive ? night.isArchive(roomId) : false;
  const left = night.photosLeft ?? 0;
  const usable = !on && left > 0 && (night.canArchive ? night.canArchive(roomId) : false);
  return { text: t('hud.archive', { n: left }), on, off: !on && !usable };
}
