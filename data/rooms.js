// Rooms and exhibits. Edit this file only to move / swap exhibits.
// Which exhibits have real art is listed in data/art-manifest.js (not here).
//
// Exhibit fields
//   id       : unique id (also the image file name: assets/exhibits/<id>.webp, <id>_old.webp)
//   nameKey  : i18n key of the species name (also the default plaque text)
//   x        : horizontal centre on the camera feed, in % of feed width
//   y        : bottom of the exhibit (its pedestal; for hung models their lower end), in % of feed height.
//              Larger y = nearer the camera (drawn in front, brighter); smaller y = further back (darker).
//              The plaques are not under the exhibits but on one rail at the bottom 7 % of the feed
//              (src/camera.js railLayout), so every pedestal must end above 93 %.
//   w        : width, in % of feed width (a square picture is as tall as it is wide)
//   look     : { now, old, old2 } placeholder silhouette keys (src/silhouettes.js). old may be null.
//              old2 (optional): a second old look, for an anomaly with effect { type: 'old', variant: 'old2' }
//              (picture <id>_old2.webp).
//   foot     : (art only) transparent part of the picture below its drawn pedestal, 0-1 of the picture height.
//              The leader line of its plaque ends at the drawn pedestal. Default 0.06.
//   head     : (art only) transparent part above the model, 0-1 of the picture height (clickable area
//              starts below it; for hung models: below the rods). Default 0.06.
//   plinth   : (art only) [x0, x1, y0, y1] where the pedestal is drawn in its picture of now, 0-1 of the (square)
//              picture: left, right, top, bottom. When the exhibit steps down from it (absent), the empty plinth
//              picture (art-manifest PLINTH_SRC) is stretched over this box. Without it: a plain CSS stand.
//   hang     : true -> hung from the ceiling (no pedestal)
//   kind     : 'model' (restoration model) or 'skeleton'
//   cart     : (art only) true -> the picture stands on a cart, not a pedestal. When it steps down from it
//              (absent), the whole picture goes, cart and all, and only the plaque stays (no empty pedestal).
//
// Layout: the back row stands higher (y ~ 74-78), the front row lower (y ~ 91.5-92.5).
// Exhibits may overlap a little; the tests check that each keeps enough clickable area,
// that nothing leaves the feed (also when shifted / doubled) and that no plaque covers an exhibit
// or another plaque.

export const rooms = [
  {
    id: 'triassic',
    nameKey: 'room.triassic',
    theme: { wall: '#1d2a2c', floor: '#141c1d', accent: '#3d4f47' },
    exhibits: [
      { id: 'coelophysis', nameKey: 'ex.coelophysis', x: 23, y: 92.5, w: 34, foot: 0.23, head: 0.22, plinth: [0.295, 0.836, 0.69, 0.776], look: { now: 'coelophysis', old: null }, kind: 'model' },
      { id: 'plateosaurus', nameKey: 'ex.plateosaurus', x: 53, y: 76, w: 54, foot: 0.23, head: 0.22, plinth: [0.295, 0.835, 0.688, 0.774], look: { now: 'plateosaurus', old: 'plateosaurus-sprawl' }, kind: 'model' },
      { id: 'eoraptor', nameKey: 'ex.eoraptor', x: 78, y: 91.5, w: 30, foot: 0.23, head: 0.23, plinth: [0.294, 0.896, 0.671, 0.767], look: { now: 'eoraptor', old: null }, kind: 'model' },
    ],
  },
  {
    id: 'jurassic',
    nameKey: 'room.jurassic',
    theme: { wall: '#1a2630', floor: '#12191f', accent: '#34485a' },
    exhibits: [
      { id: 'apatosaurus', nameKey: 'ex.apatosaurus', x: 26, y: 74, w: 44, foot: 0.29, head: 0.28, plinth: [0.287, 0.778, 0.636, 0.716], look: { now: 'apatosaurus', old: 'apatosaurus-skull' }, kind: 'model' },
      { id: 'diplodocus', nameKey: 'ex.diplodocus', x: 40, y: 92.5, w: 46, foot: 0.29, head: 0.29, plinth: [0.29, 0.779, 0.634, 0.713], look: { now: 'diplodocus', old: 'diplodocus-sprawl' }, kind: 'model' },
      { id: 'brachiosaurus', nameKey: 'ex.brachiosaurus', x: 66, y: 74, w: 52, foot: 0.19, head: 0.18, plinth: [0.296, 0.798, 0.735, 0.816], look: { now: 'brachiosaurus', old: 'brachiosaurus-swamp' }, kind: 'model' },
      { id: 'stegosaurus', nameKey: 'ex.stegosaurus', x: 82, y: 92.5, w: 32, foot: 0.2, head: 0.19, plinth: [0.294, 0.842, 0.716, 0.805], look: { now: 'stegosaurus', old: 'stegosaurus-flat' }, kind: 'model' },
    ],
  },
  {
    id: 'cretaceous',
    nameKey: 'room.cretaceous',
    theme: { wall: '#28231f', floor: '#1a1714', accent: '#4e4234' },
    exhibits: [
      { id: 'trex', nameKey: 'ex.trex', x: 22, y: 91.5, w: 42, foot: 0.24, head: 0.23, plinth: [0.254, 0.8, 0.693, 0.762], look: { now: 'trex', old: 'trex-upright' }, kind: 'model' },
      { id: 'iguanodon', nameKey: 'ex.iguanodon', x: 42, y: 75, w: 36, foot: 0.25, head: 0.24, plinth: [0.267, 0.812, 0.686, 0.754], look: { now: 'iguanodon', old: 'iguanodon-horn', old2: 'iguanodon-kangaroo' }, kind: 'model' },
      { id: 'velociraptor', nameKey: 'ex.velociraptor', x: 55, y: 92.5, w: 24, foot: 0.24, head: 0.23, plinth: [0.267, 0.814, 0.695, 0.764], look: { now: 'velociraptor', old: 'velociraptor-scaly' }, kind: 'model' },
      { id: 'spinosaurus', nameKey: 'ex.spinosaurus', x: 72, y: 74, w: 52, foot: 0.25, head: 0.25, plinth: [0.262, 0.786, 0.687, 0.752], look: { now: 'spinosaurus', old: 'spinosaurus-upright' }, kind: 'model' },
      { id: 'oviraptor', nameKey: 'ex.oviraptor', x: 84, y: 92.5, w: 24, foot: 0.18, head: 0.17, plinth: [0.22, 0.952, 0.677, 0.824], look: { now: 'oviraptor', old: 'oviraptor-thief' }, kind: 'model' },
    ],
  },
  {
    id: 'seasky',
    nameKey: 'room.seasky',
    theme: { wall: '#16252e', floor: '#0f171d', accent: '#2c4a5c' },
    exhibits: [
      { id: 'elasmosaurus', nameKey: 'ex.elasmosaurus', x: 33, y: 56, w: 54, foot: 0.14, head: 0.45, look: { now: 'elasmosaurus', old: 'elasmosaurus-head' }, kind: 'model', hang: true },
      { id: 'pteranodon', nameKey: 'ex.pteranodon', x: 74, y: 38, w: 30, foot: 0.13, head: 0.35, look: { now: 'pteranodon', old: null }, kind: 'model', hang: true },
      { id: 'mosasaurus', nameKey: 'ex.mosasaurus', x: 70, y: 70, w: 46, foot: 0.16, head: 0.52, look: { now: 'mosasaurus', old: 'mosasaurus-fringe' }, kind: 'model', hang: true },
    ],
  },
  {
    id: 'preplab',
    nameKey: 'room.preplab',
    theme: { wall: '#22262a', floor: '#16191b', accent: '#454c52' },
    exhibits: [
      { id: 'triceratops-skull', nameKey: 'ex.triceratops-skull', x: 21, y: 92.5, w: 30, foot: 0.05, head: 0.05, look: { now: 'triceratops-skull', old: null }, kind: 'skeleton', cart: true },
      { id: 'skeleton', nameKey: 'ex.skeleton', x: 68, y: 78, w: 54, foot: 0.21, head: 0.21, look: { now: 'skeleton', old: null }, kind: 'skeleton' },
      { id: 'workbench', nameKey: 'ex.workbench', x: 82, y: 92.5, w: 32, foot: 0.06, head: 0.06, look: { now: 'workbench', old: null }, kind: 'skeleton' },
    ],
  },
  {
    id: 'corridor',
    nameKey: 'room.corridor',
    theme: { wall: '#1b1f22', floor: '#111416', accent: '#30363b' },
    corridor: true,
    exhibits: [],
  },
];

export function roomById(id) {
  return rooms.find((r) => r.id === id) || null;
}

export function exhibitById(roomId, exhibitId) {
  const room = roomById(roomId);
  if (!room) return null;
  return room.exhibits.find((e) => e.id === exhibitId) || null;
}
