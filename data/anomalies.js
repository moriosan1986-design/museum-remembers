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
//   (There is no 'shift' (moved) anomaly: it could only be noticed by remembering the exact position.)
//   Which types appear on which night: data/nights.js (types).

export const anomalies = [
  // --- theory (15) ---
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
];

export function anomalyById(id) {
  return anomalies.find((a) => a.id === id) || null;
}

// Which old look an anomaly shows: 'old', 'old2', ... (the key in the exhibit's look), or null when it
// does not change the shape (plaque, flip, ...)
export function oldVariant(def) {
  if (!def || !def.effect || def.effect.type !== 'old') return null;
  return def.effect.variant || 'old';
}
