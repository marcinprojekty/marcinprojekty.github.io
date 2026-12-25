// Fence maths only: no DOM, so `node calc.test.mjs` can check it. All lengths in feet, prices in CAD.
export const PANEL = 8, HST = 0.13, MIN_SIDE = 2, MAX_SIDE = 400, HOUSE = [-15, -36, 15, -8];
export const STYLES = {
  privacy: { name: 'Privacy', note: 'No gaps', rate: { 4: 46, 5: 52, 6: 58 } },
  lattice: { name: 'Lattice top', note: 'Open top', rate: { 4: 52, 5: 58, 6: 65 } },
  semi: { name: 'Semi-privacy', note: 'One-inch gaps', rate: { 4: 48, 5: 54, 6: 61 } },
  picket: { name: 'Picket', note: 'Open view', rate: { 4: 38, 5: 44, 6: 50 } },
};
export const COLOURS = {
  white: { name: 'White', hex: '#f4f5f2', extra: 0 },
  almond: { name: 'Almond', hex: '#dccfb2', extra: 0.05 },
  clay: { name: 'Clay', hex: '#b39f83', extra: 0.05 },
  grey: { name: 'Grey', hex: '#9b9f9f', extra: 0.05 },
};
export const GATES = { walk: { name: 'Walk gate', width: 4, price: { 4: 420, 5: 480, 6: 540 } }, drive: { name: 'Driveway gate', width: 10, price: { 4: 1290, 5: 1450, 6: 1620 } } };
export const REMOVAL = 6; // old fence, per foot
export const PRESETS = {
  yard: { name: 'Whole backyard', pts: [[-15, -8], [-25, -8], [-25, 45], [25, 45], [25, -8], [15, -8]], gates: [{ type: 'walk', side: 0, at: 0.5 }] },
  corner: { name: 'Two sides', pts: [[-25, -8], [-25, 45], [25, 45]], gates: [] },
  line: { name: 'One side', pts: [[-25, 45], [25, 45]], gates: [] },
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const sideLength = (pts, i) => Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);

/* Everything the drawing, the parts list and the price need, worked out once per change. */
export function layout(s) {
  const sides = [], misfits = [];
  for (let i = 0; i < s.pts.length - 1; i++) {
    const len = sideLength(s.pts, i), gates = [], runs = [], posts = [];
    let room = len, from = 0;
    const mine = s.gates.map((g, id) => ({ id, type: g.type, w: GATES[g.type].width, at: g.at })).filter((g) => s.gates[g.id].side === i).sort((a, b) => a.at - b.at);
    const fit = mine.filter((g) => (g.w <= room + 1e-6 ? (room -= g.w, true) : (misfits.push(g.id), false)));
    fit.forEach((g, k) => { // keep the gate where it was put, pushed just enough to clear the ends and other gates
      const after = fit.slice(k + 1).reduce((sum, x) => sum + x.w, 0);
      let a = clamp(g.at * len - g.w / 2, from, len - after - g.w);
      if (a - from < 0.99) a = from; // no slivers under a foot: the gate hangs on the post next to it
      if (len - after - g.w - a < 0.99) a = len - after - g.w;
      gates.push({ ...g, a, b: a + g.w });
      if (a - from > 0.01) runs.push([from, a]);
      from = a + g.w;
    });
    if (len - from > 0.01) runs.push([from, len]);
    const sections = [];
    for (const [a, b] of runs) {
      const n = Math.ceil((b - a) / PANEL - 1e-6);
      for (let k = 0; k < n; k++) sections.push([a + (b - a) * k / n, a + (b - a) * (k + 1) / n]);
    }
    const last = s.pts.length - 2;
    for (const at of [0, len, ...sections.flat(), ...gates.flatMap((g) => [g.a, g.b])]) {
      if (posts.some((p) => Math.abs(p.at - at) < 0.01)) continue;
      const end = at < 0.01 ? (i ? 'corner' : 'end') : at > len - 0.01 ? (i < last ? 'corner' : 'end') : '';
      posts.push({ at, kind: end || (gates.some((g) => Math.abs(g.a - at) < 0.01 || Math.abs(g.b - at) < 0.01) ? 'gate' : 'line'), shared: at < 0.01 && i > 0 });
    }
    sides.push({ len, gates, sections, posts, fence: runs.reduce((sum, [a, b]) => sum + b - a, 0) });
  }
  const posts = { end: 0, corner: 0, gate: 0, line: 0 };
  for (const p of sides.flatMap((x) => x.posts)) if (!p.shared) posts[p.kind]++;
  return { sides, posts, misfits, total: sum(sides, 'len'), fence: sum(sides, 'fence'), sections: sides.reduce((n, x) => n + x.sections.length, 0), postCount: Object.values(posts).reduce((a, b) => a + b) };
}
const sum = (list, key) => list.reduce((n, x) => n + x[key], 0);

export function price(s, l) {
  const k = 1 + COLOURS[s.colour].extra, rate = STYLES[s.style].rate[s.height] * k, gate = (type) => Math.round(GATES[type].price[s.height] * k), feet = Math.round(l.fence);
  const count = (type) => l.sides.flatMap((x) => x.gates).filter((g) => g.type === type).length;
  const lines = [{ label: `${STYLES[s.style].name} fence, ${feet} ft`, detail: `$${rate.toFixed(2)} per ft installed`, amount: Math.round(feet * rate) }];
  for (const type in GATES) if (count(type)) lines.push({ label: `${GATES[type].name}, ${GATES[type].width} ft${count(type) > 1 ? ` × ${count(type)}` : ''}`, detail: `$${gate(type).toLocaleString('en-CA')} each, ${s.height} ft tall`, amount: count(type) * gate(type) });
  if (s.removeOld) lines.push({ label: `Old fence removed, ${Math.round(l.total)} ft`, detail: `$${REMOVAL.toFixed(2)} per ft`, amount: Math.round(l.total) * REMOVAL });
  const subtotal = sum(lines, 'amount'), tax = Math.round(subtotal * HST);
  return { lines, subtotal, tax, total: subtotal + tax };
}

/* A shared link is outside input: anything odd falls back to a safe value, a broken outline to null. */
export function clean(raw) {
  const pts = Array.isArray(raw?.pts) ? raw.pts.slice(0, 13).map((p) => [0, 1].map((k) => clamp(Math.round(Number(p?.[k]) * 100) / 100, -500, 500))) : [];
  if (pts.length < 2 || pts.flat().some((n) => !Number.isFinite(n)) || pts.some((_, i) => i < pts.length - 1 && !(sideLength(pts, i) >= MIN_SIDE - 0.01 && sideLength(pts, i) <= MAX_SIDE + 0.01))) return null;
  const pick = (set, v, other) => (Object.hasOwn(set, v) ? v : other);
  return {
    pts,
    gates: (Array.isArray(raw.gates) ? raw.gates : []).slice(0, 6).map((g) => ({ type: pick(GATES, g?.type, 'walk'), side: clamp(Math.trunc(Number(g?.side)) || 0, 0, pts.length - 2), at: clamp(Number(g?.at) || 0, 0, 1) })),
    style: pick(STYLES, raw.style, 'privacy'), height: [4, 5, 6].includes(raw.height) ? raw.height : 6, colour: pick(COLOURS, raw.colour, 'white'), removeOld: raw.removeOld === true,
  };
}

/* Split or join sides without moving the gates that stand on them. */
export function addCorner(s, side, point) {
  const len = sideLength(s.pts, side), pts = [...s.pts.slice(0, side + 1), point, ...s.pts.slice(side + 1)], first = sideLength(pts, side), k = first / (first + sideLength(pts, side + 1)) || 0.5;
  return { ...s, pts, gates: s.gates.map((g) => (g.side < side ? g : g.side > side ? { ...g, side: g.side + 1 } : g.at < k ? { ...g, at: g.at / k } : { ...g, side: side + 1, at: (g.at - k) / (1 - k) })) };
}
export function removeCorner(s, i) {
  const last = s.pts.length - 1;
  if (last < 2) return s;
  const pts = s.pts.filter((_, k) => k !== i);
  if (i === 0) return { ...s, pts, gates: s.gates.filter((g) => g.side > 0).map((g) => ({ ...g, side: g.side - 1 })) };
  if (i === last) return { ...s, pts, gates: s.gates.filter((g) => g.side < last - 1) };
  const a = sideLength(s.pts, i - 1), k = a / (a + sideLength(s.pts, i));
  return { ...s, pts, gates: s.gates.map((g) => (g.side < i - 1 ? g : g.side === i - 1 ? { ...g, at: g.at * k } : g.side === i ? { ...g, side: i - 1, at: k + g.at * (1 - k) } : { ...g, side: g.side - 1 })) };
}
/* Does a side run through the house or along its wall? Touching the wall with an end is fine. */
export function hitsHouse(pts) {
  const [x0, y0, x1, y1] = [HOUSE[0] - 0.25, HOUSE[1] - 0.25, HOUSE[2] + 0.25, HOUSE[3] + 0.25];
  return pts.slice(1).some((b, i) => {
    const a = pts[i], d = [b[0] - a[0], b[1] - a[1]]; let from = 0, to = 1;
    for (const [p, q] of [[-d[0], a[0] - x0], [d[0], x1 - a[0]], [-d[1], a[1] - y0], [d[1], y1 - a[1]]]) { if (p === 0) { if (q < 0) return false; } else if (p < 0) from = Math.max(from, q / p); else to = Math.min(to, q / p); }
    return (to - from) * Math.hypot(...d) > 1;
  });
}
/* Typing a length keeps the yard closed: parallel sides take up the difference, so the ends stay on the house.
   Returns null when the only way to fit it is through the house. */
export function setLength(s, i, want) {
  const P = s.pts, len = sideLength(P, i), ux = (P[i + 1][0] - P[i][0]) / len, uy = (P[i + 1][1] - P[i][1]) / len, by = want - len;
  const parallel = (j) => Math.abs((P[j + 1][0] - P[j][0]) * ux + (P[j + 1][1] - P[j][1]) * uy) / sideLength(P, j) > 0.999;
  const next = P.findIndex((_, j) => j > i && j < P.length - 1 && parallel(j)); let prev = i - 1; while (prev >= 0 && !parallel(prev)) prev--;
  const move = (back, ahead) => P.map((p, n) => { const d = n > prev && n <= i ? -back : n > i && (next < 0 || n <= next) ? ahead : 0; return [p[0] + ux * d, p[1] + uy * d]; });
  const slide = P.map((p, n) => (n > i ? [p[0] + ux * by, p[1] + uy * by] : p)), tries = [next > 0 && prev >= 0 && move(by / 2, by / 2), next > 0 && move(0, by), prev >= 0 && move(by, 0), slide];
  const turned = (pts) => pts.some((p, n) => n && (p[0] - pts[n - 1][0]) * (P[n][0] - P[n - 1][0]) + (p[1] - pts[n - 1][1]) * (P[n][1] - P[n - 1][1]) <= 0);
  const pts = tries.find((x) => x && !turned(x) && x.every((_, n) => !n || (sideLength(x, n - 1) >= MIN_SIDE - 0.001 && sideLength(x, n - 1) <= MAX_SIDE)) && (hitsHouse(P) || !hitsHouse(x)));
  return pts ? { ...s, pts } : null;
}
