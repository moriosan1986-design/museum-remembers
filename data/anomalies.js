// Anomaly definitions.
//
// Fields
//   id      : unique id
//   room    : room id (data/rooms.js)
//   exhibit : exhibit id in that room. null only for room-wide effects ('dark').
//   kind    : 'theory' (the exhibit returns to an old scientific idea) or 'plain'
//   effect  : how the view changes
//     { type: 'old' }                    swap to the exhibit's old look (look.old / <id>_old.webp)
//     { type: 'flip' }                   mirrored left-right
//     { type: 'vanish' }                 the exhibit is gone (empty pedestal)
//     { type: 'duplicate', dx }          one more copy, dx % to the side
//     { type: 'shift', dx, dy }          moved by dx / dy % of the feed
//     { type: 'label', labelKey }        the plaque reads something else (i18n key)
//     { type: 'dark' }                   the room lights go out (report any exhibit in the room)

export const anomalies = [
  // --- theory (10) ---
  { id: 'trex-upright', room: 'cretaceous', exhibit: 'trex', kind: 'theory', effect: { type: 'old' } },
  { id: 'iguanodon-horn', room: 'cretaceous', exhibit: 'iguanodon', kind: 'theory', effect: { type: 'old' } },
  { id: 'raptor-scaly', room: 'cretaceous', exhibit: 'velociraptor', kind: 'theory', effect: { type: 'old' } },
  { id: 'bronto-label', room: 'jurassic', exhibit: 'apatosaurus', kind: 'theory', effect: { type: 'label', labelKey: 'label.brontosaurus' } },
  { id: 'elasmo-head', room: 'seasky', exhibit: 'elasmosaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'diplo-sprawl', room: 'jurassic', exhibit: 'diplodocus', kind: 'theory', effect: { type: 'old' } },
  { id: 'brachio-swamp', room: 'jurassic', exhibit: 'brachiosaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'stego-flat', room: 'jurassic', exhibit: 'stegosaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'spino-upright', room: 'cretaceous', exhibit: 'spinosaurus', kind: 'theory', effect: { type: 'old' } },
  { id: 'ovi-label', room: 'cretaceous', exhibit: 'oviraptor', kind: 'theory', effect: { type: 'label', labelKey: 'label.eggThief' } },

  // --- plain: Triassic Hall ---
  { id: 'coelo-flip', room: 'triassic', exhibit: 'coelophysis', kind: 'plain', effect: { type: 'flip' } },
  { id: 'plateo-vanish', room: 'triassic', exhibit: 'plateosaurus', kind: 'plain', effect: { type: 'vanish' } },
  { id: 'eoraptor-dup', room: 'triassic', exhibit: 'eoraptor', kind: 'plain', effect: { type: 'duplicate', dx: -12 } },
  { id: 'plateo-label', room: 'triassic', exhibit: 'plateosaurus', kind: 'plain', effect: { type: 'label', labelKey: 'label.itWasHere' } },
  { id: 'triassic-dark', room: 'triassic', exhibit: null, kind: 'plain', effect: { type: 'dark' } },

  // --- plain: Jurassic Hall ---
  { id: 'stego-flip', room: 'jurassic', exhibit: 'stegosaurus', kind: 'plain', effect: { type: 'flip' } },
  { id: 'apato-shift', room: 'jurassic', exhibit: 'apatosaurus', kind: 'plain', effect: { type: 'shift', dx: 6, dy: 0 } },
  { id: 'brachio-vanish', room: 'jurassic', exhibit: 'brachiosaurus', kind: 'plain', effect: { type: 'vanish' } },
  { id: 'jurassic-dark', room: 'jurassic', exhibit: null, kind: 'plain', effect: { type: 'dark' } },

  // --- plain: Cretaceous Hall ---
  { id: 'raptor-dup', room: 'cretaceous', exhibit: 'velociraptor', kind: 'plain', effect: { type: 'duplicate', dx: 8 } },
  { id: 'iguanodon-flip', room: 'cretaceous', exhibit: 'iguanodon', kind: 'plain', effect: { type: 'flip' } },
  { id: 'trex-shift', room: 'cretaceous', exhibit: 'trex', kind: 'plain', effect: { type: 'shift', dx: 6, dy: -2 } },
  { id: 'cretaceous-dark', room: 'cretaceous', exhibit: null, kind: 'plain', effect: { type: 'dark' } },

  // --- plain: Sea & Sky Gallery ---
  { id: 'ptera-vanish', room: 'seasky', exhibit: 'pteranodon', kind: 'plain', effect: { type: 'vanish' } },
  { id: 'mosa-flip', room: 'seasky', exhibit: 'mosasaurus', kind: 'plain', effect: { type: 'flip' } },
  { id: 'elasmo-shift', room: 'seasky', exhibit: 'elasmosaurus', kind: 'plain', effect: { type: 'shift', dx: 8, dy: 0 } },
  { id: 'seasky-dark', room: 'seasky', exhibit: null, kind: 'plain', effect: { type: 'dark' } },

  // --- plain: Prep Lab ---
  { id: 'skull-flip', room: 'preplab', exhibit: 'triceratops-skull', kind: 'plain', effect: { type: 'flip' } },
  { id: 'skeleton-shift', room: 'preplab', exhibit: 'skeleton', kind: 'plain', effect: { type: 'shift', dx: -8, dy: 0 } },
  { id: 'workbench-label', room: 'preplab', exhibit: 'workbench', kind: 'plain', effect: { type: 'label', labelKey: 'label.dontLook' } },
  { id: 'skull-dup', room: 'preplab', exhibit: 'triceratops-skull', kind: 'plain', effect: { type: 'duplicate', dx: 14 } },
  { id: 'preplab-dark', room: 'preplab', exhibit: null, kind: 'plain', effect: { type: 'dark' } },
];

export function anomalyById(id) {
  return anomalies.find((a) => a.id === id) || null;
}
