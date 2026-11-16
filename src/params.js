// Debug URL parameters: ?night=N ?fast=N ?seed=N ?anomaly=id ?lang=en|ja ?reset

export function parseParams(search) {
  const p = new URLSearchParams(search || '');
  const int = (k) => {
    if (!p.has(k)) return null;
    const v = Math.floor(Number(p.get(k)));
    return Number.isFinite(v) ? v : null;
  };
  const night = int('night');
  const seed = int('seed');
  const fastRaw = p.has('fast') ? Number(p.get('fast')) : NaN;
  const lang = p.get('lang');
  return {
    night: night !== null && night >= 1 ? night : null,
    fast: Number.isFinite(fastRaw) && fastRaw > 0 ? Math.min(100, fastRaw) : 1,
    seed: seed !== null && seed > 0 ? seed : null,
    anomaly: p.get('anomaly') || null,
    lang: lang === 'en' || lang === 'ja' ? lang : null,
    reset: p.has('reset'),
  };
}
