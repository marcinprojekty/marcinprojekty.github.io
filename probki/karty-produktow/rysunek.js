// Rysunek pompy w skali z tabeli wymiarów (mm) i wykres Q-H
import { curve, Q_MAX, num } from './dane.js';
const r1 = v => Math.round(v * 10) / 10;

export function pump(p, { dims = false } = {}) {
  const fit = (v, min, max) => Math.min(max, Math.max(min, v || 300)), L = fit(p.L, 200, 2000), H = fit(p.H, 200, 2000), ax = p.axis, W = p.W;
  const S = Math.max(L, H * 1.15), fs = S * 0.045, pad = dims ? S * 0.17 : S * 0.05;
  const top = H + pad * (dims ? 0.45 : 1), left = -pad, w = L + 2 * pad, h = top + pad * (dims ? 0.95 : 0.9);
  const Y = v => r1(top - v);
  const F = 'fill="#fff" stroke="#141613"', f = () => F, dark = F;
  const st = 'stroke-width="1.1" vector-effect="non-scaling-stroke"';
  // prostokąt w mm: x, dół, szerokość, wysokość
  const R = (x, y, ww, hh, fill, rx = 0) => `<rect x="${r1(x)}" y="${Y(y + hh)}" width="${r1(Math.max(0, ww))}" height="${r1(Math.max(0, hh))}" rx="${r1(rx)}" ${fill} ${st}/>`;
  const ln = (x1, y1, x2, y2) => `<line x1="${r1(x1)}" y1="${Y(y1)}" x2="${r1(x2)}" y2="${Y(y2)}" stroke="#141613" stroke-opacity=".8" stroke-width=".7" vector-effect="non-scaling-stroke"/>`;
  p = { ...p, dn1: fit(p.dn1 || 50, 15, 300), dn2: fit(p.dn2 || 40, 15, 300) };
  const od1 = p.dn1 * 1.25 + 95, od2 = p.dn2 * 1.25 + 95, ft = Math.max(14, S * 0.024);
  let s = '';
  if (p.typ === 'poz') {
    const cx = L * 0.8, cw = L * 0.17, cr = ax * 0.9, mr = ax * 0.8, m1 = L * 0.6;
    s += R(L * 0.12, 0, L * 0.4, ax - mr * .7, dark, 2) + R(cx - cw * .38, 0, cw * .76, ax * .5, dark, 2);
    s += R(L * 0.07, ax - mr, m1 - L * 0.07, 2 * mr, f(), mr * .12) + R(0, ax - mr * .96, L * 0.09, 1.92 * mr, f(), mr * .22);
    for (let i = 1; i < 10; i++) { const y = ax - mr + (2 * mr * i) / 10; s += ln(L * .115, y, m1 - L * .03, y); }
    s += R(L * .2, ax + mr * .93, L * .2, ax * .34, f(), 4);
    s += R(m1, ax - cr * .62, cx - cw / 2 - m1 + 2, cr * 1.24, f());
    s += R(cx - (p.dn2 || 40) * .72, ax + cr * .6, (p.dn2 || 40) * 1.44, H - ax - cr * .6 - ft / 2, f()) + R(cx - od2 / 2, H - ft, od2, ft, f(), 2);
    s += R(cx - cw / 2, ax - cr, cw, 2 * cr, f(), cw * .32);
    s += R(cx + cw / 2 - 4, ax - (p.dn1 || 50) * .72, L - cx - cw / 2, (p.dn1 || 50) * 1.44, f()) + R(L - ft, ax - Math.min(od1 / 2, ax * .97), ft, 2 * Math.min(od1 / 2, ax * .97), f(), 2);
    s += ln(cx, ax - cr * .92, cx, ax + cr * .92);
  } else {
    const cx = L / 2, col = W * .27, m0 = H * .62, mr = W * .37, o = Math.min(od1, ax * 1.9);
    s += R(cx - W * .46, 0, W * .92, ax * .22, dark, 2);
    s += R(ft / 2, ax - (p.dn1 || 40) * .62, L - ft, (p.dn1 || 40) * 1.24, f()) + R(0, ax - o / 2, ft, o, f(), 2) + R(L - ft, ax - o / 2, ft, o, f(), 2);
    s += R(cx - col * 1.2, ax * .2, col * 2.4, ax * 1.6, f(), 5);
    s += R(cx - col, ax * 1.8, col * 2, m0 - ax * 1.8 - H * .05, f());
    const n = +(p.id.match(/-(\d+)$/)?.[1] || 6), a = ax * 1.8, b = m0 - H * .05;
    for (let i = 1; i < n; i++) { const y = a + (b - a) * i / n; s += ln(cx - col, y, cx + col, y); }
    for (const x of [-1.12, 1.12]) s += R(cx + col * x - 3, ax * 1.7, 6, b - ax * 1.7, f());
    s += R(cx - col * 1.3, m0 - H * .055, col * 2.6, H * .06, f(), 3) + R(cx - mr, m0, mr * 2, H - m0 - H * .05, f(), 6) + R(cx - mr * .96, H - H * .06, mr * 1.92, H * .06, f(), mr * .2);
    for (let i = 1; i < 9; i++) { const x = cx - mr + (2 * mr * i) / 9; s += ln(x, m0 + H * .03, x, H - H * .075); }
    s += R(cx + mr * .5, m0 + H * .1, mr * .75, H * .12, f(), 4);
  }
  if (dims) {
    const c = '#141613', t = S * .012;
    const D = (x1, y1, x2, y2) => `<line x1="${r1(x1)}" y1="${Y(y1)}" x2="${r1(x2)}" y2="${Y(y2)}" stroke="${c}" stroke-width=".9" vector-effect="non-scaling-stroke"/>`;
    const T = (x, y, txt, rot) => `<text x="${r1(x)}" y="${Y(y)}" font-size="${r1(fs)}" fill="${c}" text-anchor="middle" ${rot ? `transform="rotate(-90 ${r1(x)} ${Y(y)})"` : ''}>${txt}</text>`;
    const hx = L + pad * .5, ly = -pad * .5;
    s += D(0, ly, L, ly) + D(0, ly - t, 0, 0) + D(L, ly - t, L, 0) + D(-t, ly - t, t, ly + t) + D(L - t, ly - t, L + t, ly + t) + T(L / 2, ly - fs * 1.05, `L ${p.L ?? '–'}`);
    s += D(hx, 0, hx, H) + D(L * .5, 0, hx + t, 0) + D(p.typ === 'poz' ? L * .8 + od2 / 2 : L * .5 + W * .37, H, hx + t, H) + D(hx - t, -t, hx + t, t) + D(hx - t, H - t, hx + t, H + t) + T(hx + fs * 1.05, H / 2, `H ${p.H ?? '–'}`, 1);
    s += D(-pad * .45, 0, -pad * .45, ax) + D(-pad * .45 - t, 0, L * .1, 0) + D(-pad * .45 - t, ax, 0, ax) + D(-pad * .45 - t, -t, -pad * .45 + t, t) + D(-pad * .45 - t, ax - t, -pad * .45 + t, ax + t) + T(-pad * .45 - fs * .4, ax / 2, ax, 1);
  }
  return `<svg class="rys" viewBox="${r1(left)} 0 ${r1(w)} ${r1(h)}" role="img" aria-label="${p.id}: L ${p.L} mm, H ${p.H} mm">${s}</svg>`;
}

const step = max => { const m = 10 ** Math.floor(Math.log10(max / 4)); return [1, 2, 2.5, 5, 10].map(k => k * m).find(k => max / k <= 5.5); };
export function chart(p, l, t, pt) {
  if (!(p.q > 0 && p.h > 0)) return `<p class="brak-wykresu">${{ pl: 'Wykres pojawi się po wpisaniu wydajności i podnoszenia.', en: 'Enter flow and head to see the curve.', de: 'Förderstrom und Förderhöhe eingeben.' }[l]}</p>`;
  const w = 520, h = 270, x0 = 34, y0 = 236, x1 = 512, y1 = 14;
  const qm = Math.max(p.q * 1.5, pt ? Math.min(pt.q * 1.1, p.q * 3) : 0), hm = Math.max(p.h * 1.32, pt ? Math.min(pt.h * 1.1, p.h * 3) : 0);
  const X = q => r1(x0 + (x1 - x0) * Math.min(q / qm, 1)), Y = v => r1(y0 - (y0 - y1) * Math.min(v / hm, 1));
  let s = '';
  for (let q = 0, d = step(qm); q <= qm; q += d) s += `<path class="siatka" d="M${X(q)} ${y0}V${y1}"/><text class="os" x="${X(q)}" y="${y0 + 16}" text-anchor="middle">${num(q, l)}</text>`;
  for (let v = 0, d = step(hm); v <= hm; v += d) s += `<path class="siatka" d="M${x0} ${Y(v)}H${x1}"/>${v ? `<text class="os" x="${x0 - 7}" y="${Y(v) + 4}" text-anchor="end">${num(v, l)}</text>` : ''}`;
  const pts = Array.from({ length: 41 }, (_, i) => { const q = p.q * Q_MAX * i / 40; return `${X(q)} ${Y(curve(p, q))}`; });
  s += `<path class="pole" d="M${X(0)} ${y0}L${pts.join('L')}L${X(p.q * Q_MAX)} ${y0}Z"/><path class="krzywa" d="M${pts.join('L')}"/>`;
  s += `<circle class="punkt" cx="${X(p.q)}" cy="${Y(p.h)}" r="5.5"/>`;
  if (pt) s += `<path class="celownik ${pt.ok ? 'ok' : 'nie'}" d="M${X(pt.q)} ${y0}V${Y(pt.h)}H${x0}"/><circle class="moj ${pt.ok ? 'ok' : 'nie'}" cx="${X(pt.q)}" cy="${Y(pt.h)}" r="7"/>`;
  return `<svg class="wykres" viewBox="0 0 ${w} ${h}" role="img" aria-label="${t}">${s}<text class="os jedn" x="${x1 - 4}" y="${y0 - 8}" text-anchor="end">m³/h</text><text class="os jedn" x="${x0 + 6}" y="${y1 + 8}">m</text></svg>`;
}
