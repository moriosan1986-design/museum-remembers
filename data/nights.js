// Per-night settings. Every number of the rules lives here (no numbers in the code).
//
// NIGHT_SECONDS : real seconds for one night (0:00 -> 6:00) at normal speed.
//
// Night fields
//   spawnMin / spawnMax : seconds between anomalies (measured from the previous one)
//   maxActive           : max unresolved anomalies at the same time (every stage counts)
//   theoryRatio         : chance (0-1) that a new anomaly is a 'theory' one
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
//
// Nights 2 and 3 only add the camera trouble for now; their difficulty is designed separately.

export const NIGHT_SECONDS = 180;

const night1 = {
  night: 1,
  spawnMin: 25,
  spawnMax: 35,
  maxActive: 3,
  theoryRatio: 0.4,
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
};

export const nights = [
  night1,
  {
    ...night1,
    night: 2,
    absentTip: false,
    noise: { everyMin: 15, everyMax: 30, durMin: 0.3, durMax: 0.8 },
    scripted: [],
  },
  {
    ...night1,
    night: 3,
    absentTip: false,
    noise: { everyMin: 12, everyMax: 25, durMin: 0.3, durMax: 0.8 },
    signalLoss: { everyMin: 25, everyMax: 45, durMin: 3, durMax: 6 },
    scripted: [],
  },
];

// Nights not designed yet: fall back to the last defined night (without its script).
export function nightConfig(n) {
  const found = nights.find((x) => x.night === n);
  if (found) return found;
  const last = nights[nights.length - 1];
  return { ...last, night: n, scripted: [] };
}
