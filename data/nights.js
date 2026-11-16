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
//                         nights (while there are any left), so five nights meet all ten
//   absentAfter         : seconds a 'theory' anomaly stays unreported before the exhibit leaves its pedestal
//   corridorAfter       : seconds after that until it stands at the end of the corridor (CAM 6)
//   doorAfter           : seconds after that until it is at the door (does not run while CAM 6 is watched)
//   failAfter           : seconds at the door until the night is lost (does not run while CAM 6 is watched)
//   plainMissAfter      : seconds a 'plain' anomaly stays before it counts as missed and fades
//   falseReportLock     : seconds the cameras are locked after a wrong report
//   absentTip           : true -> explain the corridor the first time an exhibit leaves (once per night)
//   noise               : null, or { everyMin, everyMax, durMin, durMax } seconds: picture noise on the watched camera
//   signalLoss          : null, or { everyMin, everyMax, durMin, durMax } seconds: one camera shows NO SIGNAL
//                         (that room counts as not watched)
//   scripted            : fixed anomalies [{ at, anomaly, hintAfter, hintCam }]
//                         (waits until the player is not looking at that room)
//   fixtures            : fixed extra things in a room for the whole night, not anomalies
//                         [{ room, exhibit: { id, nameKey, x, y, w, kind: 'plaque' } }]
//                         (reporting one is a wrong report: "No anomaly")
//   finale              : null, or { hour, room, exhibit, look }: at this clock hour (5.5 = 5:30) every other
//                         anomaly and camera trouble stops, and the exhibit takes the look (src/silhouettes.js)
//                         that no restoration ever had. Reporting it offers two choices instead of a report.

export const NIGHT_SECONDS = 180;
export const LAST_NIGHT = 5;

const night1 = {
  night: 1,
  spawnMin: 25,
  spawnMax: 35,
  maxActive: 3,
  theoryRatio: 0.5,
  newTheory: 2,
  absentAfter: 45,
  corridorAfter: 20,
  doorAfter: 15,
  failAfter: 8,
  plainMissAfter: 60,
  falseReportLock: 5,
  absentTip: true,
  noise: null,
  signalLoss: null,
  scripted: [{ at: 15, anomaly: 'trex-upright', hintAfter: 30, hintCam: 3 }],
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
    spawnMin: 20,
    spawnMax: 30,
    absentAfter: 40,
    noise: { everyMin: 20, everyMax: 35, durMin: 0.3, durMax: 0.8 },
  },
  {
    // the cameras stop being trustworthy
    ...later,
    night: 3,
    spawnMin: 16,
    spawnMax: 26,
    maxActive: 4,
    absentAfter: 35,
    noise: { everyMin: 12, everyMax: 25, durMin: 0.3, durMax: 0.8 },
    signalLoss: { everyMin: 40, everyMax: 60, durMin: 3, durMax: 5 },
  },
  {
    // the busiest night
    ...later,
    night: 4,
    spawnMin: 14,
    spawnMax: 22,
    maxActive: 4,
    theoryRatio: 0.6,
    absentAfter: 30,
    noise: { everyMin: 12, everyMax: 25, durMin: 0.3, durMax: 0.8 },
    signalLoss: { everyMin: 25, everyMax: 45, durMin: 3, durMax: 6 },
  },
  {
    // the last night: the guard's plaque in the Prep Lab, and the unknown shape at 5:30
    ...later,
    night: 5,
    spawnMin: 12,
    spawnMax: 20,
    maxActive: 5,
    theoryRatio: 0.6,
    absentAfter: 28,
    noise: { everyMin: 8, everyMax: 16, durMin: 0.3, durMax: 0.8 },
    signalLoss: { everyMin: 25, everyMax: 45, durMin: 3, durMax: 6 },
    fixtures: [{ room: 'preplab', exhibit: { id: 'guard-plaque', nameKey: 'ex.guardPlaque', x: 38, y: 46, w: 12, kind: 'plaque' } }],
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
