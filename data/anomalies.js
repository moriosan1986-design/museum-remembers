// Anomaly definitions.
//
// Fields
//   id      : unique id
//   room    : room id (data/rooms.js)
//   exhibit : exhibit id in that room. null only for room-wide effects ('dark').
//   kind    : 'theory' (the exhibit returns to an old scientific idea) or 'plain'
//   effect  : how the view changes
//     { type: 'old' }                    swap to the exhibit's old look (look.old / <id>_old.webp)
//     { type: 'old', variant: 'old2' }   its second old look (look.old2 / <id>_old2.webp). One exhibit can
//                                        go back to several old ideas, but only to one at a time.
//     { type: 'flip' }                   mirrored left-right
//     { type: 'vanish' }                 the exhibit is gone (empty pedestal)
//     { type: 'duplicate', dx }          one more copy, dx % to the side
//     { type: 'label', labelKey }        the plaque reads something else (i18n key)
//     { type: 'dark' }                   the room lights go out (report any exhibit in the room)
//     { type: 'swap', with }             this model and the one of exhibit `with` (same room) have changed places.
//                                        The plaques stay where they were, so a plaque names the wrong model.
//                                        Reporting either model (or either plaque) puts both back.
//     { type: 'upside' }                 a hung model (hang: true) hangs upside down
//     { type: 'prints', from, trail }    footprints on the floor from the pedestal of exhibit `from` (the exhibit
//                                        itself stays). trail: { x0, y0, x1, y1 } first and last print, % of the
//                                        feed. exhibit is MARK.prints: the footprints themselves are reported.
//     { type: 'intruder', x, y }         a figure of a person stands in the room, x: centre, y: its feet, % of the
//                                        feed. exhibit is MARK.intruder: the figure itself is reported.
//   (There is no 'shift' (moved) anomaly: it could only be noticed by remembering the exact position. A swap can
//   be: the plaque left behind does not match the model above it.)
//   Footprints and the figure are things added to the room, not exhibits: the room report (wall / floor) does
//   not fix them (only 'dark' is room-wide). Where they stand is checked against every exhibit, wall plaque and
//   the plaque rail (npm test), so they never share a room with an anomaly that moves or adds a model (clash).
//   Which types appear on which night: data/nights.js (types).

// Report ids of the things added to a room (like SHADOW in the corridor). Not exhibits of data/rooms.js.
export const MARK = { prints: '@prints', intruder: '@intruder' };
export const MARK_TYPES = ['prints', 'intruder'];
// Types that move a model or add one (their models could stand where footprints / a figure are)
const MOVER_TYPES = ['duplicate', 'swap'];

export const anomalies = [
  // --- theory (17) ---
  { id: 'trex-upright', room: 'cretaceous', exhibit: 'trex', kind: 'theory', effect: { type: 'old' } },
  { id: 'iguanodon-horn', room: 'cretaceous', exhibit: 'iguanodon', kind: 'theory', effect: { type: 'old' } },
  { id: 'iguanodon-kangaroo', room: 'cretaceous', exhibit: 'iguanodon', kind: 'theory', effect: { type: 'old', variant: 'old2' } },
  { id: 'raptor-scaly', room: 'cretaceous', exhibit: 'velociraptor', kind: 'theory', effect: { type: 'old' } },
  { id: 'bronto-label', room: 'jurassic', exhibit: 'apatosaurus', kind: 'theory', effect: { type: 'label', labelKey: 'label.brontosaurus' } },
  { id: 'elasmo-head', room: 'seasky', exhibit: 'elasmosaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'diplo-sprawl', room: 'jurassic', exhibit: 'diplodocus', kind: 'theory', effect: { type: 'old' } },
  { id: 'brachio-swamp', room: 'jurassic', exhibit: 'brachiosaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'stego-flat', room: 'jurassic', exhibit: 'stegosaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'spino-upright', room: 'cretaceous', exhibit: 'spinosaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'ovi-label', room: 'cretaceous', exhibit: 'oviraptor', kind: 'theory', effect: { type: 'label', labelKey: 'label.eggThief' } },
  { id: 'apato-skull', room: 'jurassic', exhibit: 'apatosaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'mosa-fringe', room: 'seasky', exhibit: 'mosasaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'plateo-sprawl', room: 'triassic', exhibit: 'plateosaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'coelo-cannibal', room: 'triassic', exhibit: 'coelophysis', kind: 'theory', effect: { type: 'label', labelKey: 'label.cannibal' } },
  { id: 'ovi-old', room: 'cretaceous', exhibit: 'oviraptor', kind: 'theory', effect: { type: 'old' } },
  { id: 'skull-bison', room: 'preplab', exhibit: 'triceratops-skull', kind: 'theory', effect: { type: 'label', labelKey: 'label.bison' } },

  // --- plain: Triassic Hall ---
  { id: 'coelo-flip', room: 'triassic', exhibit: 'coelophysis', kind: 'plain', effect: { type: 'flip' } },
  { id: 'plateo-vanish', room: 'triassic', exhibit: 'plateosaurus', kind: 'plain', effect: { type: 'vanish' } },
  { id: 'eoraptor-dup', room: 'triassic', exhibit: 'eoraptor', kind: 'plain', effect: { type: 'duplicate', dx: -12 } },
  { id: 'plateo-label', room: 'triassic', exhibit: 'plateosaurus', kind: 'plain', effect: { type: 'label', labelKey: 'label.itWasHere' } },
  { id: 'triassic-dark', room: 'triassic', exhibit: null, kind: 'plain', effect: { type: 'dark' } },

  // --- plain: Jurassic Hall ---
  { id: 'stego-flip', room: 'jurassic', exhibit: 'stegosaurus', kind: 'plain', effect: { type: 'flip' } },
  { id: 'brachio-vanish', room: 'jurassic', exhibit: 'brachiosaurus', kind: 'plain', effect: { type: 'vanish' } },
  { id: 'jurassic-dark', room: 'jurassic', exhibit: null, kind: 'plain', effect: { type: 'dark' } },

  // --- plain: Cretaceous Hall ---
  { id: 'raptor-dup', room: 'cretaceous', exhibit: 'velociraptor', kind: 'plain', effect: { type: 'duplicate', dx: 8 } },
  { id: 'iguanodon-flip', room: 'cretaceous', exhibit: 'iguanodon', kind: 'plain', effect: { type: 'flip' } },
  { id: 'cretaceous-dark', room: 'cretaceous', exhibit: null, kind: 'plain', effect: { type: 'dark' } },

  // --- plain: Sea & Sky Gallery ---
  { id: 'ptera-vanish', room: 'seasky', exhibit: 'pteranodon', kind: 'plain', effect: { type: 'vanish' } },
  { id: 'mosa-flip', room: 'seasky', exhibit: 'mosasaurus', kind: 'plain', effect: { type: 'flip' } },
  { id: 'seasky-dark', room: 'seasky', exhibit: null, kind: 'plain', effect: { type: 'dark' } },

  // --- plain: Prep Lab ---
  { id: 'skull-flip', room: 'preplab', exhibit: 'triceratops-skull', kind: 'plain', effect: { type: 'flip' } },
  { id: 'workbench-label', room: 'preplab', exhibit: 'workbench', kind: 'plain', effect: { type: 'label', labelKey: 'label.dontLook' } },
  { id: 'skull-dup', room: 'preplab', exhibit: 'triceratops-skull', kind: 'plain', effect: { type: 'duplicate', dx: 14 } },
  { id: 'preplab-dark', room: 'preplab', exhibit: null, kind: 'plain', effect: { type: 'dark' } },

  // --- plain: from night 4 (swap / upside / prints) and night 5 (intruder) ---
  // Diplodocus <-> Stegosaurus did not fit (the Diplodocus would leave the feed on the right): the Jurassic Hall
  // swaps its back row instead.
  { id: 'triassic-swap', room: 'triassic', exhibit: 'coelophysis', kind: 'plain', effect: { type: 'swap', with: 'eoraptor' } },
  { id: 'jurassic-swap', room: 'jurassic', exhibit: 'apatosaurus', kind: 'plain', effect: { type: 'swap', with: 'brachiosaurus' } },
  { id: 'cretaceous-swap', room: 'cretaceous', exhibit: 'velociraptor', kind: 'plain', effect: { type: 'swap', with: 'oviraptor' } },
  { id: 'elasmo-upside', room: 'seasky', exhibit: 'elasmosaurus', kind: 'plain', effect: { type: 'upside' } },
  { id: 'ptera-upside', room: 'seasky', exhibit: 'pteranodon', kind: 'plain', effect: { type: 'upside' } },
  { id: 'triassic-prints', room: 'triassic', exhibit: MARK.prints, kind: 'plain', effect: { type: 'prints', from: 'plateosaurus', trail: { x0: 55, y0: 78.5, x1: 61.5, y1: 89.5 } } },
  { id: 'jurassic-prints', room: 'jurassic', exhibit: MARK.prints, kind: 'plain', effect: { type: 'prints', from: 'brachiosaurus', trail: { x0: 63.8, y0: 76.5, x1: 64.6, y1: 89.5 } } },
  { id: 'cretaceous-prints', room: 'cretaceous', exhibit: MARK.prints, kind: 'plain', effect: { type: 'prints', from: 'spinosaurus', trail: { x0: 69.3, y0: 76.5, x1: 69.9, y1: 89.5 } } },
  // The figures stand on the floor at the back wall, where it is lighter (20261118-museum-29). The clickable boxes
  // of the back row cover the whole Jurassic mural, so there it stands in front of the right-hand pillar; in the
  // Cretaceous Hall in front of the left of the mural (its feet, which take no clicks, reach the T. rex's box).
  { id: 'jurassic-intruder', room: 'jurassic', exhibit: MARK.intruder, kind: 'plain', effect: { type: 'intruder', x: 97.3, y: 64.5 } },
  { id: 'cretaceous-intruder', room: 'cretaceous', exhibit: MARK.intruder, kind: 'plain', effect: { type: 'intruder', x: 16, y: 63.2 } },
  { id: 'preplab-intruder', room: 'preplab', exhibit: MARK.intruder, kind: 'plain', effect: { type: 'intruder', x: 39, y: 67.5 } },
];

export function anomalyById(id) {
  return anomalies.find((a) => a.id === id) || null;
}

// Exhibits (and marks) an anomaly keeps busy while it is out: no other anomaly goes on them.
// A swap holds both models; footprints hold their own mark and the exhibit they come from.
export function occupies(def) {
  if (!def || def.exhibit === null) return [];
  const fx = def.effect || {};
  return [def.exhibit, ...(fx.type === 'swap' ? [fx.with] : []), ...(fx.type === 'prints' ? [fx.from] : [])];
}

// Reporting this exhibit id fixes the anomaly (a swap: either of its two models / plaques)
export function reportedBy(def, exhibitId) {
  if (!def || exhibitId === null || exhibitId === undefined) return false;
  return def.exhibit === exhibitId || (def.effect.type === 'swap' && def.effect.with === exhibitId);
}

// true -> the two cannot be out at the same time: same room and a shared exhibit, or footprints / a figure
// with a model that moved or was added (it could stand on them)
export function clash(a, b) {
  if (!a || !b || a.room !== b.room) return false;
  const sb = occupies(b);
  if (occupies(a).some((x) => sb.includes(x))) return true;
  const mark = (d) => MARK_TYPES.includes(d.effect.type);
  const mover = (d) => MOVER_TYPES.includes(d.effect.type);
  return (mark(a) && mover(b)) || (mover(a) && mark(b));
}

// Which old look an anomaly shows: 'old', 'old2', ... (the key in the exhibit's look), or null when it
// does not change the shape (plaque, flip, ...)
export function oldVariant(def) {
  if (!def || !def.effect || def.effect.type !== 'old') return null;
  return def.effect.variant || 'old';
}
