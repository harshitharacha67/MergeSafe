// Entity resolution engine: blocking -> logistic regression -> constrained clustering.
export type Row = { name: string; email: string; phone: string; city: string; tax_id: string };
const norm = (s = "") => s.toLowerCase().replace(/[^a-z0-9@.]/g, "");
const grams = (s: string) => new Set(Array.from({ length: s.length + 1 }, (_, i) => ` ${s} `.slice(i, i + 3)));
function similarity(a: string, b: string) {
  const x = grams(norm(a)), y = grams(norm(b));
  return (2 * [...x].filter((g) => y.has(g)).length) / (x.size + y.size);
}
// 1 = agree, -1 = disagree, 0 = unknown
const agree = (a: string, b: string) => (!norm(a) || !norm(b) ? 0 : norm(a) === norm(b) ? 1 : -1);
export const FEATURES = ["name", "email", "phone", "city", "tax_id"] as const;
const features = (a: Row, b: Row) => [similarity(a.name, b.name), ...FEATURES.slice(1).map((k) => agree(a[k], b[k]))];

// Seeded synthetic pairs, including look-alike non-matches.
function dataset(n: number, seed: number) {
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const pick = (a: string[]) => a[Math.floor(rnd() * a.length)];
  const person = (): Row => {
    const f = pick(["Asha","Ravi","Meera","John","Sara","Imran","Lee","Nina","Arjun","Carla"]);
    const l = pick(["Rao","Sharma","Smith","Khan","Chen","Reddy","Lopez","Iyer","Brown","Das"]);
    const id = Math.floor(rnd() * 1e8);
    return { name: `${f} ${l}`, email: `${f}${id % 997}@mail.com`, phone: `9${id}`, city: pick(["Hyderabad","Pune","Delhi","Chennai"]), tax_id: `T${id}` };
  };
  return Array.from({ length: n }, (_, i) => {
    const a = person(), match = i % 2 === 0;
    let b: Row;
    if (match) {
      const cut = Math.floor(rnd() * a.name.length);
      b = { ...a, name: a.name.slice(0, cut) + a.name.slice(cut + 1) };
      for (const k of ["email", "phone", "city", "tax_id"] as const) if (rnd() < 0.3) b[k] = rnd() < 0.7 ? "" : person()[k];
    } else {
      b = person();
      if (rnd() < 0.5) { b.name = a.name; b.city = a.city; }
      if (rnd() < 0.4) b.tax_id = "";
    }
    return { x: features(a, b), y: match ? 1 : 0 };
  });
}
const predict = (w: number[], x: number[]) => 1 / (1 + Math.exp(-x.reduce((s, v, i) => s + v * w[i + 1], w[0])));

const weights = [0, 0, 0, 0, 0, 0];
const train = dataset(1200, 7);
for (let epoch = 0; epoch < 300; epoch++) {
  const grad = weights.map(() => 0);
  for (const { x, y } of train) {
    const err = predict(weights, x) - y;
    [1, ...x].forEach((v, i) => (grad[i] += err * v));
  }
  weights.forEach((w, i) => (weights[i] -= 0.5 * (grad[i] / train.length + 0.001 * w)));
}
const test = dataset(600, 99);

function evaluate(threshold: number) {
  let tp = 0, fp = 0, fn = 0;
  for (const { x, y } of test) {
    const hit = predict(weights, x) >= threshold;
    if (hit && y) tp++; else if (hit) fp++; else if (y) fn++;
  }
  return { precision: tp / (tp + fp || 1), recall: tp / (tp + fn || 1) };
}

export function resolve(rows: Row[], threshold: number) {
  // Blocking: only compare rows that share a cheap key.
  const blocks = new Map<string, number[]>();
  rows.forEach((r, i) => [`n${norm(r.name).slice(0, 3)}`, `e${norm(r.email)}`, `p${norm(r.phone)}`]
    .filter((k) => k.length > 1).forEach((k) => blocks.set(k, [...(blocks.get(k) ?? []), i])));
  const candidates = new Set<string>();
  blocks.forEach((ids) => ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => candidates.add(`${a}:${b}`))));

  const pairs = [...candidates].map((key) => {
    const [a, b] = key.split(":").map(Number);
    const x = features(rows[a], rows[b]);
    return { a, b, score: predict(weights, x), why: x.map((v, i) => v * weights[i + 1]), blocked: false };
  }).sort((p, q) => q.score - p.score);

  // Cannot-link: a cluster may never hold two different tax IDs, even through a chain.
  const cluster = rows.map((_, i) => i);
  for (const p of pairs.filter((p) => p.score >= threshold)) {
    const from = cluster[p.b], to = cluster[p.a];
    if (from === to) continue;
    const ids = new Set(rows.filter((_, i) => cluster[i] === from || cluster[i] === to).map((r) => norm(r.tax_id)).filter(Boolean));
    if (ids.size > 1) p.blocked = true;
    else cluster.forEach((c, i) => c === from && (cluster[i] = to));
  }
  return { cluster, pairs: pairs.slice(0, 50), compared: candidates.size, metrics: evaluate(threshold) };
}
