// Per-night settings. Every number of the rules lives here (no numbers in the code).
// The numbers are first values, to be tuned after play tests.
//
// NIGHT_SECONDS : real seconds for one night (0:00 -> 6:00) at normal speed.
// LAST_NIGHT    : the story has this many nights (night 5 ends the game).
//
// Night fields
//   spawnMin / spawnMax : seconds between anomalies (measured from the previous one)
//   maxActive           : max unresolved anomalies at the same time (every stage counts)
//   theoryRatio         : chance (0-1) that a new anomaly is a 'theory' one
//   newTheory           : this night shows at least this many 'theory' anomalies never seen in earlier
//                         nights (while there are any left). The five nights add up to at least the number
//                         of theory anomalies (3 + 3 + 4 + 4 + 3 = 17), so five nights meet them all
//   newKinds            : null, or { count, types }: this night shows at least count anomalies of these kinds (the
//                         newest ones, NEW_TYPES), after the new theory ones; a kind not shown tonight comes first
//   absentAfter         : seconds a 'theory' anomaly stays unreported before the exhibit leaves its pedestal
//   corridorAfter       : seconds after that until it stands at the end of the corridor (CAM 6)
//   doorAfter           : seconds after that until it is at the door (does not run while CAM 6 is watched)
//   failAfter           : seconds at the door until the night is lost (does not run while CAM 6 is watched)
//   plainMissAfter      : seconds a 'plain' anomaly stays before it counts as missed and fades
//   falseReportLock     : seconds the cameras are locked after a wrong report
//   photoUses           : how many times the daytime record photo can be used this night (back to it each night / retry)
//   photoSeconds        : seconds one use of the photo stays on screen, then the live feed comes back
//   absentTip           : true -> explain the corridor the first time an exhibit leaves (once per night)
//   noise               : null, or { everyMin, everyMax, durMin, durMax } seconds: picture noise on the watched camera
//   signalLoss          : null, or { everyMin, everyMax, durMin, durMax } seconds: one camera shows NO SIGNAL
//                         (that room counts as not watched)
//   types               : anomaly kinds that can appear this night (effect types of data/anomalies.js, see
//                         ANOMALY_TYPES). The night start screen and the monitor list them ("Watch for tonight").
//                         Scripted / debug-forced anomalies are not limited by it.
//   scripted            : fixed anomalies [{ at, anomaly, hintAfter, hintCam, hintTip }]
//                         (waits until the player is not looking at that room; hintTip: i18n key of a tip
//                         shown with the hint)
//   fixtures            : fixed extra things in a room for the whole night, not anomalies
//                         [{ room, exhibit: { id, nameKey, x, y, w, kind: 'plaque' }, note, flag }]
//                         (reporting one is a wrong report: "No anomaly". With note (i18n key) it is not:
//                         that one line shows instead, no count, no lock. flag: save field set true once
//                         it has been reported, e.g. foundPlaque for a line in the duty record)
//   finale              : null, or { hour, room, exhibit, look }: at this clock hour (5.5 = 5:30) every other
//                         anomaly and camera trouble stops, and the exhibit takes the look (src/silhouettes.js)
//                         that no restoration ever had. Reporting it offers two choices instead of a report.

export const NIGHT_SECONDS = 120;
export const LAST_NIGHT = 5;

// Every kind of anomaly, in the order they are listed to the player
export const ANOMALY_TYPES = ['old', 'duplicate', 'vanish', 'label', 'dark', 'flip', 'swap', 'upside', 'prints', 'intruder'];
// The kinds of nights 1-3, and the newest ones (night 4: swap / upside / prints, night 5: intruder too)
const FIRST_TYPES = ['old', 'duplicate', 'vanish', 'label', 'dark', 'flip'];
export const NEW_TYPES = ['swap', 'upside', 'prints', 'intruder'];

const night1 = {
  night: 1,
  spawnMin: 15,
  spawnMax: 22,
  maxActive: 3,
  theoryRatio: 0.5,
  newTheory: 3,
  newKinds: null,
  absentAfter: 25,
  corridorAfter: 12,
  doorAfter: 10,
  failAfter: 6,
  plainMissAfter: 35,
  falseReportLock: 5,
  photoUses: 3,
  photoSeconds: 3,
  absentTip: true,
  noise: null,
  signalLoss: null,
  types: ['old', 'duplicate', 'vanish'],
  scripted: [{ at: 8, anomaly: 'trex-upright', hintAfter: 20, hintCam: 3, hintTip: 'tip.archive' }],
  fixtures: [],
  finale: null,
};

const later = { ...night1, absentTip: false, scripted: [] };

export const nights = [
  night1,
  {
    // the plain anomalies get harder to tell apart: a little picture noise
    ...later,
    night: 2,
    spawnMin: 13,
    spawnMax: 20,
    absentAfter: 22,
    corridorAfter: 11,
    doorAfter: 9,
    failAfter: 6,
    types: ['old', 'duplicate', 'vanish', 'label'],
    noise: { everyMin: 20, everyMax: 35, durMin: 0.3, durMax: 0.8 },
  },
  {
    // the cameras stop being trustworthy
    ...later,
    night: 3,
    spawnMin: 11,
    spawnMax: 17,
    maxActive: 4,
    newTheory: 4,
    absentAfter: 20,
    corridorAfter: 10,
    doorAfter: 8,
    failAfter: 5,
    types: [...FIRST_TYPES],
    noise: { everyMin: 12, everyMax: 25, durMin: 0.3, durMax: 0.8 },
    signalLoss: { everyMin: 40, everyMax: 60, durMin: 3, durMax: 5 },
  },
  {
    // the busiest night
    ...later,
    night: 4,
    spawnMin: 10,
    spawnMax: 15,
    maxActive: 4,
    theoryRatio: 0.6,
    newTheory: 4,
    absentAfter: 18,
    corridorAfter: 9,
    doorAfter: 7,
    failAfter: 5,
    // new: things out of place (swap), upside down, footprints
    types: [...FIRST_TYPES, 'swap', 'upside', 'prints'],
    newKinds: { count: 2, types: ['swap', 'upside', 'prints'] },
    noise: { everyMin: 12, everyMax: 25, durMin: 0.3, durMax: 0.8 },
    signalLoss: { everyMin: 25, everyMax: 45, durMin: 3, durMax: 6 },
  },
  {
    // the last night: the guard's plaque in the Prep Lab, and the unknown shape at 5:30
    ...later,
    night: 5,
    spawnMin: 9,
    spawnMax: 14,
    maxActive: 5,
    theoryRatio: 0.6,
    absentAfter: 16,
    corridorAfter: 8,
    doorAfter: 7,
    failAfter: 5,
    // new: someone standing in a room
    types: [...ANOMALY_TYPES],
    newKinds: { count: 2, types: [...NEW_TYPES] },
    noise: { everyMin: 8, everyMax: 16, durMin: 0.3, durMax: 0.8 },
    signalLoss: { everyMin: 25, everyMax: 45, durMin: 3, durMax: 6 },
    fixtures: [
      {
        room: 'preplab',
        exhibit: { id: 'guard-plaque', nameKey: 'ex.guardPlaque', x: 30, y: 46, w: 12, kind: 'plaque' },
        note: 'fixture.guardPlaque',
        flag: 'foundPlaque',
      },
    ],
    finale: { hour: 5.5, room: 'cretaceous', exhibit: 'trex', look: 'trex-unknown' },
  },
];

// Nights past the story (debug ?night=N only): fall back to the last night without its script / ending.
export function nightConfig(n) {
  const found = nights.find((x) => x.night === n);
  if (found) return found;
  const last = nights[nights.length - 1];
  return { ...last, night: n, scripted: [], fixtures: [], finale: null };
}

// "Watch for tonight": the kinds of anomaly of night n, in ANOMALY_TYPES order.
// isNew: the night before did not have it (night 1: all of its kinds are new).
export function typesNotice(n) {
  const cur = nightConfig(n).types || ANOMALY_TYPES;
  const prev = n > 1 ? nightConfig(n - 1).types || ANOMALY_TYPES : [];
  return ANOMALY_TYPES.filter((type) => cur.includes(type)).map((type) => ({ type, isNew: !prev.includes(type) }));
}
