// Rooms and exhibits. Edit this file only to move / swap exhibits.
//
// Exhibit fields
//   id       : unique id (also the image file name: assets/exhibits/<id>.webp, <id>_old.webp)
//   nameKey  : i18n key of the species name (also the default plaque text)
//   x        : horizontal centre on the camera feed, in % of feed width
//   y        : bottom of the exhibit (plaque included), in % of feed height
//   w        : width, in % of feed width
//   look     : { now, old } placeholder silhouette keys (src/silhouettes.js). old may be null.
//   image    : true -> use assets/exhibits/<id>.webp (and <id>_old.webp) instead of the silhouette
//   hang     : true -> hung from the ceiling (no pedestal)
//   kind     : 'model' (restoration model) or 'skeleton'

export const rooms = [
  {
    id: 'triassic',
    nameKey: 'room.triassic',
    theme: { wall: '#1d2a2c', floor: '#141c1d', accent: '#3d4f47' },
    exhibits: [
      { id: 'coelophysis', nameKey: 'ex.coelophysis', x: 22, y: 92, w: 20, look: { now: 'coelophysis', old: null }, kind: 'model' },
      { id: 'plateosaurus', nameKey: 'ex.plateosaurus', x: 52, y: 94, w: 26, look: { now: 'plateosaurus', old: null }, kind: 'model' },
      { id: 'eoraptor', nameKey: 'ex.eoraptor', x: 80, y: 90, w: 14, look: { now: 'eoraptor', old: null }, kind: 'model' },
    ],
  },
  {
    id: 'jurassic',
    nameKey: 'room.jurassic',
    theme: { wall: '#1a2630', floor: '#12191f', accent: '#34485a' },
    exhibits: [
      { id: 'apatosaurus', nameKey: 'ex.apatosaurus', x: 15, y: 88, w: 24, look: { now: 'apatosaurus', old: null }, kind: 'model' },
      { id: 'diplodocus', nameKey: 'ex.diplodocus', x: 39, y: 95, w: 23, look: { now: 'diplodocus', old: 'diplodocus-sprawl' }, kind: 'model' },
      { id: 'brachiosaurus', nameKey: 'ex.brachiosaurus', x: 63, y: 88, w: 21, look: { now: 'brachiosaurus', old: 'brachiosaurus-swamp' }, kind: 'model' },
      { id: 'stegosaurus', nameKey: 'ex.stegosaurus', x: 86, y: 95, w: 18, look: { now: 'stegosaurus', old: 'stegosaurus-flat' }, kind: 'model' },
    ],
  },
  {
    id: 'cretaceous',
    nameKey: 'room.cretaceous',
    theme: { wall: '#28231f', floor: '#1a1714', accent: '#4e4234' },
    exhibits: [
      { id: 'trex', nameKey: 'ex.trex', x: 15, y: 92, w: 22, look: { now: 'trex', old: 'trex-upright' }, kind: 'model' },
      { id: 'iguanodon', nameKey: 'ex.iguanodon', x: 36, y: 86, w: 18, look: { now: 'iguanodon', old: 'iguanodon-horn' }, kind: 'model' },
      { id: 'velociraptor', nameKey: 'ex.velociraptor', x: 54, y: 95, w: 13, look: { now: 'velociraptor', old: 'velociraptor-scaly' }, kind: 'model' },
      { id: 'spinosaurus', nameKey: 'ex.spinosaurus', x: 72, y: 88, w: 20, look: { now: 'spinosaurus', old: 'spinosaurus-upright' }, kind: 'model' },
      { id: 'oviraptor', nameKey: 'ex.oviraptor', x: 91, y: 95, w: 11, look: { now: 'oviraptor', old: null }, kind: 'model' },
    ],
  },
  {
    id: 'seasky',
    nameKey: 'room.seasky',
    theme: { wall: '#16252e', floor: '#0f171d', accent: '#2c4a5c' },
    exhibits: [
      { id: 'elasmosaurus', nameKey: 'ex.elasmosaurus', x: 25, y: 93, w: 30, look: { now: 'elasmosaurus', old: 'elasmosaurus-head' }, kind: 'model' },
      { id: 'pteranodon', nameKey: 'ex.pteranodon', x: 50, y: 48, w: 28, look: { now: 'pteranodon', old: null }, kind: 'model', hang: true },
      { id: 'mosasaurus', nameKey: 'ex.mosasaurus', x: 73, y: 95, w: 32, look: { now: 'mosasaurus', old: null }, kind: 'model' },
    ],
  },
  {
    id: 'preplab',
    nameKey: 'room.preplab',
    theme: { wall: '#22262a', floor: '#16191b', accent: '#454c52' },
    exhibits: [
      { id: 'triceratops-skull', nameKey: 'ex.triceratops-skull', x: 22, y: 90, w: 20, look: { now: 'triceratops-skull', old: null }, kind: 'skeleton' },
      { id: 'skeleton', nameKey: 'ex.skeleton', x: 54, y: 92, w: 30, look: { now: 'skeleton', old: null }, kind: 'skeleton' },
      { id: 'workbench', nameKey: 'ex.workbench', x: 85, y: 95, w: 22, look: { now: 'workbench', old: null }, kind: 'skeleton' },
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
