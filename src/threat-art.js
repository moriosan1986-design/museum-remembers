// Art for an exhibit that left its pedestal: the shadow in the corridor and the face at the camera
// when the night is lost. Placeholder = the exhibit's old silhouette (src/silhouettes.js).
//
// To use real art, add the exhibit id here:
//   THREAT_ART.trex = { shadow: 'assets/threat/trex_shadow.webp', peek: 'assets/threat/trex_peek.webp' };
// (either field may be left out; the silhouette is used for what is missing)

import { silhouetteSvg } from './silhouettes.js';

export const THREAT_ART = {};

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The exhibit "as it used to be believed": its old look if it has one
export function threatLook(ex) {
  return ex.look.old || ex.look.now;
}

function art(ex, kind) {
  const custom = THREAT_ART[ex.id] && THREAT_ART[ex.id][kind];
  if (custom) return `<img class="art" src="${esc(custom)}" alt="" draggable="false">`;
  return silhouetteSvg(threatLook(ex), `threat-${kind}`);
}

export const shadowArtHtml = (ex) => art(ex, 'shadow');
export const peekArtHtml = (ex) => art(ex, 'peek');
