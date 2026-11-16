// Which art files exist. The game uses a picture when its name is listed here, the placeholder
// silhouette (src/silhouettes.js) otherwise. To add art: put the file in assets/ and add its name here.
// npm test fails if this list and the files in assets/ do not match.
//
//   now     : exhibit ids with assets/exhibits/<id>.webp      (the exhibit as it is now)
//   old     : exhibit ids with assets/exhibits/<id>_old.webp  (its old-theory look; also the corridor shadow)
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
  ],
  unknown: false,
  rooms: ['jurassic', 'cretaceous'],
};

// Room id -> background file name (room_<name>.webp) where they differ
export const ROOM_FILE = { preplab: 'lab' };

export const exhibitSrc = (id, variant = '') => `assets/exhibits/${id}${variant ? `_${variant}` : ''}.webp`;
export const roomSrc = (roomId) => `assets/rooms/room_${ROOM_FILE[roomId] || roomId}.webp`;

export const hasNow = (id, m = art) => m.now.includes(id);
export const hasOld = (id, m = art) => m.old.includes(id);
export const hasRoom = (roomId, m = art) => m.rooms.includes(roomId);

// Every file the list above promises, relative to the project root
export function manifestFiles(m = art, finaleExhibit = 'trex') {
  return [
    ...m.now.map((id) => exhibitSrc(id)),
    ...m.old.map((id) => exhibitSrc(id, 'old')),
    ...(m.unknown ? [exhibitSrc(finaleExhibit, 'unknown')] : []),
    ...m.rooms.map((r) => roomSrc(r)),
  ];
}
