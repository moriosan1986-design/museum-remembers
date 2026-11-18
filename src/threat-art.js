// Art for an exhibit that left its pedestal: the shadow in the corridor and the face at the camera
// when the night is lost. In order of preference:
//   1. THREAT_ART below (dedicated pictures)
//   2. the old-look picture the anomaly showed (<id>_old.webp / <id>_old2.webp, listed in
//      data/art-manifest.js), blacked out
//   3. when the anomaly did not change the shape (a plaque): the picture of now (<id>.webp), blacked out
//   4. the silhouette (src/silhouettes.js) of that look: only when the picture of it is missing
//
// def: the anomaly that brought the exhibit down (data/anomalies.js). It decides which old look is used
// (an Iguanodon that left as a kangaroo is a kangaroo in the corridor). Without def: the first old look.
//
// To use dedicated art, add the exhibit id here:
//   THREAT_ART.trex = { shadow: 'assets/threat/trex_shadow.webp', peek: 'assets/threat/trex_peek.webp' };
// (either field may be left out; the fallbacks above are used for what is missing)

import { silhouetteSvg } from './silhouettes.js';
import { art as manifest, hasOld, hasNow, exhibitSrc } from '../data/art-manifest.js';
import { oldVariant } from '../data/anomalies.js';

export const THREAT_ART = {};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Which old look: the anomaly's ('old' / 'old2'), null when it did not change the shape (a plaque)
function variantOf(ex, def) {
  const v = def === undefined || def === null ? 'old' : oldVariant(def);
  return v && ex.look[v] ? v : null;
}

// The exhibit "as it used to be believed": the old look the anomaly showed, else its look of now
export function threatLook(ex, def = null) {
  const v = variantOf(ex, def);
  return v ? ex.look[v] : ex.look.now;
}

function art(ex, kind, m, def) {
  const custom = THREAT_ART[ex.id] && THREAT_ART[ex.id][kind];
  if (custom) return `<img class="art" src="${esc(custom)}" alt="" draggable="false">`;
  const v = variantOf(ex, def);
  const img = (variant) =>
    `<img class="art blackened threat-${kind}" src="${esc(exhibitSrc(ex.id, variant))}" alt="" draggable="false">`;
  if (v && hasOld(ex.id, m, v)) return img(v);
  // The shape did not change (a plaque): its picture of now, blacked out the same way
  if (!v && hasNow(ex.id, m)) return img('');
  return silhouetteSvg(threatLook(ex, def), `threat-${kind}`);
}

// m: the art list (tests pass their own). def: the anomaly (see above)
export const shadowArtHtml = (ex, m = manifest, def = null) => art(ex, 'shadow', m, def);
export const peekArtHtml = (ex, m = manifest, def = null) => art(ex, 'peek', m, def);
