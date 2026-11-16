// Debug URL parameters: ?night=N ?fast=N ?seed=N ?anomaly=id ?lang=en|ja ?reset ?ending=1|2|true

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
  const endingRaw = p.get('ending');
  const ending = endingRaw === '1' ? 'restore' : endingRaw === '2' ? 'keep' : endingRaw === 'true' ? 'true' : null;
  return {
    ending, // ?ending=1 | 2 | true -> 'restore' | 'keep' | 'true': play that ending right away (save untouched)
    night: night !== null && night >= 1 ? night : null,
    fast: Number.isFinite(fastRaw) && fastRaw > 0 ? Math.min(100, fastRaw) : 1,
    seed: seed !== null && seed > 0 ? seed : null,
    anomaly: p.get('anomaly') || null,
    lang: lang === 'en' || lang === 'ja' ? lang : null,
    reset: p.has('reset'),
  };
}
