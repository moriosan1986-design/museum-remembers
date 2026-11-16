// Art for an exhibit that left its pedestal: the shadow in the corridor and the face at the camera
// when the night is lost. In order of preference:
//   1. THREAT_ART below (dedicated pictures)
//   2. the exhibit's old-look picture (<id>_old.webp, listed in data/art-manifest.js), blacked out
//   3. the old silhouette (src/silhouettes.js), or the current one if it has no old look
//
// To use dedicated art, add the exhibit id here:
//   THREAT_ART.trex = { shadow: 'assets/threat/trex_shadow.webp', peek: 'assets/threat/trex_peek.webp' };
// (either field may be left out; the fallbacks above are used for what is missing)

import { silhouetteSvg } from './silhouettes.js';
import { art as manifest, hasOld, exhibitSrc } from '../data/art-manifest.js';

export const THREAT_ART = {};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The exhibit "as it used to be believed": its old look if it has one
export function threatLook(ex) {
  return ex.look.old || ex.look.now;
}

function art(ex, kind, m) {
  const custom = THREAT_ART[ex.id] && THREAT_ART[ex.id][kind];
  if (custom) return `<img class="art" src="${esc(custom)}" alt="" draggable="false">`;
  if (ex.look.old && hasOld(ex.id, m))
    return `<img class="art blackened threat-${kind}" src="${esc(exhibitSrc(ex.id, 'old'))}" alt="" draggable="false">`;
  return silhouetteSvg(threatLook(ex), `threat-${kind}`);
}

// m: the art list (tests pass their own)
export const shadowArtHtml = (ex, m = manifest) => art(ex, 'shadow', m);
export const peekArtHtml = (ex, m = manifest) => art(ex, 'peek', m);
