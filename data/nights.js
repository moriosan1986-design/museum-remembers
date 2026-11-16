// Per-night settings.
//
// NIGHT_SECONDS : real seconds for one night (0:00 -> 6:00) at normal speed.
//
// Night fields
//   spawnMin / spawnMax : seconds between anomalies (measured from the previous one)
//   maxActive           : max unresolved anomalies at the same time
//   theoryRatio         : chance (0-1) that a new anomaly is a 'theory' one
//   failActive          : this many unresolved anomalies ...
//   failSeconds         : ... for this many seconds -> the night is lost
//   falseReportLock     : seconds the cameras are locked after a wrong report
//   scripted            : fixed anomalies [{ at, anomaly, hintAfter, hintCam }]
//                         (waits until the player is not looking at that room)

export const NIGHT_SECONDS = 180;

export const nights = [
  {
    night: 1,
    spawnMin: 25,
    spawnMax: 35,
    maxActive: 3,
    theoryRatio: 0.4,
    failActive: 3,
    failSeconds: 20,
    falseReportLock: 5,
    scripted: [{ at: 15, anomaly: 'trex-upright', hintAfter: 30, hintCam: 3 }],
  },
];

// Nights 2+ are not designed yet: fall back to the last defined night (without its script).
export function nightConfig(n) {
  const found = nights.find((x) => x.night === n);
  if (found) return found;
  const last = nights[nights.length - 1];
  return { ...last, night: n, scripted: [] };
}
