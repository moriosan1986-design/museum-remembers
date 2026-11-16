// Rooms and exhibits. Edit this file only to move / swap exhibits.
// Which exhibits have real art is listed in data/art-manifest.js (not here).
//
// Exhibit fields
//   id       : unique id (also the image file name: assets/exhibits/<id>.webp, <id>_old.webp)
//   nameKey  : i18n key of the species name (also the default plaque text)
//   x        : horizontal centre on the camera feed, in % of feed width
//   y        : bottom of the exhibit (plaque included), in % of feed height.
//              Larger y = nearer the camera (drawn in front, brighter); smaller y = further back (darker).
//   w        : width, in % of feed width (a square picture is as tall as it is wide)
//   look     : { now, old } placeholder silhouette keys (src/silhouettes.js). old may be null.
//   foot     : (art only) transparent part of the picture below its drawn pedestal, 0-1 of the picture height.
//              The plaque sits right under the drawn pedestal. Default 0.06.
//   head     : (art only) transparent part above the model, 0-1 of the picture height (clickable area
//              starts below it; for hung models: below the rods). Default 0.06.
//   hang     : true -> hung from the ceiling (no pedestal)
//   kind     : 'model' (restoration model) or 'skeleton'
//
// Layout: the back row stands higher (y ~ 78-82), the front row lower (y ~ 96-97).
// Exhibits may overlap a little; the tests check that each keeps enough clickable area,
// that nothing leaves the feed (also when shifted / doubled) and that plaques do not overlap.

export const rooms = [
  {
    id: 'triassic',
    nameKey: 'room.triassic',
    theme: { wall: '#1d2a2c', floor: '#141c1d', accent: '#3d4f47' },
    exhibits: [
      { id: 'coelophysis', nameKey: 'ex.coelophysis', x: 23, y: 97, w: 34, foot: 0.23, head: 0.22, look: { now: 'coelophysis', old: null }, kind: 'model' },
      { id: 'plateosaurus', nameKey: 'ex.plateosaurus', x: 53, y: 80, w: 54, foot: 0.23, head: 0.22, look: { now: 'plateosaurus', old: null }, kind: 'model' },
      { id: 'eoraptor', nameKey: 'ex.eoraptor', x: 78, y: 96, w: 30, foot: 0.23, head: 0.23, look: { now: 'eoraptor', old: null }, kind: 'model' },
    ],
  },
  {
    id: 'jurassic',
    nameKey: 'room.jurassic',
    theme: { wall: '#1a2630', floor: '#12191f', accent: '#34485a' },
    exhibits: [
      { id: 'apatosaurus', nameKey: 'ex.apatosaurus', x: 26, y: 78, w: 44, foot: 0.29, head: 0.28, look: { now: 'apatosaurus', old: null }, kind: 'model' },
      { id: 'diplodocus', nameKey: 'ex.diplodocus', x: 40, y: 97, w: 46, foot: 0.29, head: 0.29, look: { now: 'diplodocus', old: 'diplodocus-sprawl' }, kind: 'model' },
      { id: 'brachiosaurus', nameKey: 'ex.brachiosaurus', x: 66, y: 78, w: 52, foot: 0.19, head: 0.18, look: { now: 'brachiosaurus', old: 'brachiosaurus-swamp' }, kind: 'model' },
      { id: 'stegosaurus', nameKey: 'ex.stegosaurus', x: 82, y: 97, w: 32, foot: 0.2, head: 0.19, look: { now: 'stegosaurus', old: 'stegosaurus-flat' }, kind: 'model' },
    ],
  },
  {
    id: 'cretaceous',
    nameKey: 'room.cretaceous',
    theme: { wall: '#28231f', floor: '#1a1714', accent: '#4e4234' },
    exhibits: [
      { id: 'trex', nameKey: 'ex.trex', x: 22, y: 96, w: 42, foot: 0.24, head: 0.23, look: { now: 'trex', old: 'trex-upright' }, kind: 'model' },
      { id: 'iguanodon', nameKey: 'ex.iguanodon', x: 42, y: 79, w: 36, foot: 0.25, head: 0.24, look: { now: 'iguanodon', old: 'iguanodon-horn' }, kind: 'model' },
      { id: 'velociraptor', nameKey: 'ex.velociraptor', x: 55, y: 97, w: 24, foot: 0.24, head: 0.23, look: { now: 'velociraptor', old: 'velociraptor-scaly' }, kind: 'model' },
      { id: 'spinosaurus', nameKey: 'ex.spinosaurus', x: 72, y: 78, w: 52, foot: 0.25, head: 0.25, look: { now: 'spinosaurus', old: 'spinosaurus-upright' }, kind: 'model' },
      { id: 'oviraptor', nameKey: 'ex.oviraptor', x: 84, y: 97, w: 24, foot: 0.18, head: 0.17, look: { now: 'oviraptor', old: null }, kind: 'model' },
    ],
  },
  {
    id: 'seasky',
    nameKey: 'room.seasky',
    theme: { wall: '#16252e', floor: '#0f171d', accent: '#2c4a5c' },
    exhibits: [
      { id: 'elasmosaurus', nameKey: 'ex.elasmosaurus', x: 33, y: 60, w: 54, foot: 0.14, head: 0.45, look: { now: 'elasmosaurus', old: 'elasmosaurus-head' }, kind: 'model', hang: true },
      { id: 'pteranodon', nameKey: 'ex.pteranodon', x: 74, y: 42, w: 30, look: { now: 'pteranodon', old: null }, kind: 'model', hang: true },
      { id: 'mosasaurus', nameKey: 'ex.mosasaurus', x: 66, y: 97, w: 50, look: { now: 'mosasaurus', old: null }, kind: 'model' },
    ],
  },
  {
    id: 'preplab',
    nameKey: 'room.preplab',
    theme: { wall: '#22262a', floor: '#16191b', accent: '#454c52' },
    exhibits: [
      { id: 'triceratops-skull', nameKey: 'ex.triceratops-skull', x: 21, y: 97, w: 30, look: { now: 'triceratops-skull', old: null }, kind: 'skeleton' },
      { id: 'skeleton', nameKey: 'ex.skeleton', x: 66, y: 82, w: 46, look: { now: 'skeleton', old: null }, kind: 'skeleton' },
      { id: 'workbench', nameKey: 'ex.workbench', x: 82, y: 97, w: 32, look: { now: 'workbench', old: null }, kind: 'skeleton' },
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
