// Which art files exist. The game uses a picture when its name is listed here, the placeholder
// silhouette (src/silhouettes.js) otherwise. To add art: put the file in assets/ and add its name here.
// npm test fails if this list and the files in assets/ do not match.
//
//   now     : exhibit ids with assets/exhibits/<id>.webp      (the exhibit as it is now)
//   old     : exhibit ids with assets/exhibits/<id>_old.webp  (its old-theory look; also the corridor shadow)
//   old2    : exhibit ids with assets/exhibits/<id>_old2.webp (its second old look, look.old2 in data/rooms.js)
//   unknown : true when assets/exhibits/<finale exhibit>_unknown.webp exists (night 5: trex_unknown.webp)
//   rooms   : room ids with a camera background assets/rooms/room_<file name>.webp (16:9)
//
// Pictures: 1024 x 1024 transparent WebP, facing right, the pedestal drawn in the picture
// (hung models: no pedestal, two thin rods on top). Room backgrounds: 16:9 WebP.

export const art = {
  now: [
    'coelophysis',
    'plateosaurus',
    'eoraptor',
    'apatosaurus',
    'diplodocus',
    'brachiosaurus',
    'stegosaurus',
    'trex',
    'iguanodon',
    'velociraptor',
    'spinosaurus',
    'oviraptor',
    'elasmosaurus',
    'mosasaurus',
    'pteranodon',
    'triceratops-skull',
    'skeleton',
    'workbench',
  ],
  old: [
    'trex',
    'iguanodon',
    'velociraptor',
    'spinosaurus',
    'elasmosaurus',
    'diplodocus',
    'brachiosaurus',
    'stegosaurus',
    'plateosaurus',
    'mosasaurus',
    'apatosaurus',
    'oviraptor',
  ],
  old2: ['iguanodon'],
  unknown: true,
  plinth: true,
  rooms: ['triassic', 'jurassic', 'cretaceous', 'seasky', 'preplab', 'corridor'],
};

// Room id -> background file name (room_<name>.webp) where they differ
export const ROOM_FILE = { preplab: 'lab' };

export const exhibitSrc = (id, variant = '') => `assets/exhibits/${id}${variant ? `_${variant}` : ''}.webp`;
// The empty plinth an exhibit leaves behind (plinth_empty.webp), listed with plinth: true
export const PLINTH_SRC = 'assets/exhibits/plinth_empty.webp';
export const roomSrc = (roomId) => `assets/rooms/room_${ROOM_FILE[roomId] || roomId}.webp`;

export const hasNow = (id, m = art) => m.now.includes(id);
// variant: which old look ('old', 'old2'); a list left out counts as empty
export const hasOld = (id, m = art, variant = 'old') => (m[variant] || []).includes(id);
export const hasRoom = (roomId, m = art) => m.rooms.includes(roomId);

// The old-look lists of the manifest
export const OLD_VARIANTS = ['old', 'old2'];

// Every file the list above promises, relative to the project root
export function manifestFiles(m = art, finaleExhibit = 'trex') {
  return [
    ...m.now.map((id) => exhibitSrc(id)),
    ...OLD_VARIANTS.flatMap((v) => (m[v] || []).map((id) => exhibitSrc(id, v))),
    ...(m.unknown ? [exhibitSrc(finaleExhibit, 'unknown')] : []),
    ...(m.plinth ? [PLINTH_SRC] : []),
    ...m.rooms.map((r) => roomSrc(r)),
  ];
}
