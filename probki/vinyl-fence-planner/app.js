import { HOUSE, hitsHouse, STYLES, COLOURS, GATES, PRESETS, MIN_SIDE, MAX_SIDE, layout, price, clean, sideLength, addCorner, removeCorner, setLength } from './calc.js';

const $ = (id) => document.getElementById(id), money = (n) => n.toLocaleString('en-CA'), letter = (i) => String.fromCharCode(65 + i), MAX_CORNERS = 13;
const copyOf = (preset) => ({ pts: PRESETS[preset].pts.map((p) => [...p]), gates: PRESETS[preset].gates.map((g) => ({ ...g })) });
const toLink = () => btoa(JSON.stringify(s)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''); // survives mail and chat apps
const fromLink = () => { try { return clean(JSON.parse(atob(decodeURIComponent(location.hash.slice(1)).replace(/-/g, '+').replace(/_/g, '/').replace(/=/g, '')))); } catch { return null; } };
let s = fromLink() || { ...copyOf('yard'), style: 'privacy', height: 6, colour: 'white', removeOld: false };
let l, scene, box, picked = null, drag = null, queued = 0;
let note = location.hash.length > 1 && !fromLink() ? 'That link could not be read, so this is a sample yard.' : '';
const past = [];

/* ---------- state ---------- */
function change(next, { keep = false, refit = false } = {}) { // keep: part of a drag, already in the undo list
  if (!keep) { past.push(s); if (past.length > 60) past.shift(); }
  note = ''; s = next; if (picked !== null && picked >= s.pts.length) picked = null; show(refit);
}
function show(refit) {
  l = layout(s); if (!drag && (refit ||= !inView())) fit();
  drawPlan(); drawPanel(); drawPrice(); $('undo').disabled = !past.length;
  const bad = note || (hitsHouse(s.pts) ? 'The fence runs through the house.' : ''); $('hint').textContent = bad || 'Drag a corner. Tap + to add one.'; $('hint').classList.toggle('err', !!bad);
  if (scene) { cancelAnimationFrame(queued); queued = requestAnimationFrame(() => scene.update(s, l, refit)); }
}
const legal = (pts) => pts.every((p, i) => !i || (sideLength(pts, i - 1) >= MIN_SIDE && sideLength(pts, i - 1) <= MAX_SIDE));

/* ---------- plan ---------- */
const plan = $('plan');
function extent() { const xs = [HOUSE[0], HOUSE[2], ...s.pts.map((p) => p[0])], ys = [HOUSE[1] + 14, HOUSE[3], ...s.pts.map((p) => p[1])]; return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
function inView() { if (!box) return false; const [a, b, c, d] = extent(), m = box.u * 14; if (!drag && c - a < box.w / 2 && d - b < box.h / 2) return false; return a > box.x + m && c < box.x + box.w - m && -d > box.y + m && -b < box.y + box.h - m; }
function fit() { const [a, b, c, d] = extent(), W = plan.clientWidth || 340, H = plan.clientHeight || 280, u = Math.max((c - a) / (W - 104), (d - b) / (H - 84)); box = { u, w: W * u, h: H * u, x: (a + c) / 2 - W * u / 2, y: -(b + d) / 2 - H * u / 2 }; }
function planArt(live) {
  const u = box.u, P = s.pts, cx = P.reduce((n, p) => n + p[0], 0) / P.length, cy = P.reduce((n, p) => n + p[1], 0) / P.length; let o = '';
  o += `<rect class="house" x="${HOUSE[0]}" y="${-HOUSE[3]}" width="${HOUSE[2] - HOUSE[0]}" height="${HOUSE[3] - HOUSE[1]}"/><path class="ridge" d="M${HOUSE[0]} 22H${HOUSE[2]}" stroke-width="${u}"/><text class="t-house" x="0" y="${22 - 6 * u}" font-size="${12 * u}">House</text>`;
  l.sides.forEach((side, i) => {
    const [x0, y0] = P[i], [x1, y1] = P[i + 1], ux = (x1 - x0) / side.len, uy = (y1 - y0) / side.len, at = (t) => `${(x0 + ux * t).toFixed(2)} ${(-(y0 + uy * t)).toFixed(2)}`;
    o += `<path class="run" stroke-width="${3.5 * u}" d="M${at(0)}L${at(side.len)}"/>`;
    const leaf = (from, way, g) => { const w = g.type === 'drive' ? g.w / 2 : g.w; return `M${at(from)}l${((ux * 0.77 * way - uy * 0.64) * w).toFixed(2)} ${(-(uy * 0.77 * way + ux * 0.64) * w).toFixed(2)}`; }; // open leaves, hinged on their posts
    for (const p of side.posts) o += `<path class="post" stroke-width="${6 * u}" d="M${at(p.at)}h0"/>`;
    for (const g of side.gates) o += `<g ${live ? `class="gate" data-gate="${g.id}" tabindex="0" role="button" aria-label="${GATES[g.type].name} on side ${letter(i)}. Arrow keys slide it, Delete removes it."` : 'class="gate"'}><path class="hit" stroke-width="${30 * u}" d="M${at(g.a)}L${at(g.b)}"/><path class="gap" stroke-width="${5 * u}" d="M${at(g.a)}L${at(g.b)}"/><path class="leaf" stroke-width="${2.5 * u}" d="${leaf(g.a, 1, g)}${g.type === 'drive' ? leaf(g.b, -1, g) : ''}"/></g>`;
    let nx = -uy, ny = ux; if (nx * ((x0 + x1) / 2 - cx) + ny * ((y0 + y1) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
    const mx = (x0 + x1) / 2 + nx * 23 * u, my = (y0 + y1) / 2 + ny * 19 * u;
    o += `<text class="t-side" x="${mx}" y="${-my + 4 * u}" font-size="${13 * u}"><tspan>${letter(i)}</tspan> ${Math.round(side.len)}′</text>`;
    if (live && P.length < MAX_CORNERS && side.len / u > 64) { let t = side.len / 2; if (side.gates.some((g) => t > g.a - 14 * u && t < g.b + 14 * u)) t = side.len * 0.25; o += `<g class="plus" data-plus="${i}" data-t="${t / side.len}" tabindex="0" role="button" aria-label="Add a corner on side ${letter(i)}"><circle class="hit" r="${17 * u}" cx="${x0 + ux * t}" cy="${-(y0 + uy * t)}"/><circle r="${8 * u}" cx="${x0 + ux * t}" cy="${-(y0 + uy * t)}"/><path stroke-width="${1.6 * u}" d="M${at(t)}m${-4 * u} 0h${8 * u}m${-4 * u} ${-4 * u}v${8 * u}"/></g>`; }
  });
  if (live) P.forEach((p, i) => { o += `<g class="corner${picked === i ? ' on' : ''}" data-corner="${i}" tabindex="0" role="button" aria-label="Corner ${i + 1} of ${P.length}. Arrow keys move it one foot, Delete removes it."><circle class="hit" r="${21 * u}" cx="${p[0]}" cy="${-p[1]}"/><circle r="${7.5 * u}" stroke-width="${3 * u}" cx="${p[0]}" cy="${-p[1]}"/></g>`; });
  return o;
}
function drawPlan() {
  const f = document.activeElement?.closest?.('#plan [tabindex]'), key = f && Object.entries(f.dataset)[0];
  plan.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`); plan.innerHTML = planArt(true);
  if (key) plan.querySelector(`[data-${key[0]}="${key[1]}"]`)?.focus({ preventScroll: true });
  $('drop').hidden = picked === null || s.pts.length < 3;
}
const toPlan = (e) => { const r = plan.getBoundingClientRect(); return [box.x + (e.clientX - r.left) * box.u, -(box.y + (e.clientY - r.top) * box.u)]; };
function moveCorner(i, [x, y], options, free) {
  let p = [Math.round(x), Math.round(y)];
  if (!free) for (const n of [s.pts[i - 1], s.pts[i + 1]]) if (n) for (const k of [0, 1]) if (Math.abs(p[k] - n[k]) * 1 <= Math.max(1, 6 * box.u)) p[k] = n[k]; // square corners are easy to hit
  const pts = s.pts.map((q, n) => (n === i ? p : q)); if (legal(pts) && p.every((v) => Math.abs(v) <= 450)) change({ ...s, pts }, options);
}
const slideGate = (id, at, options) => change({ ...s, gates: s.gates.map((g, n) => (n === id ? { ...g, at: Math.min(1, Math.max(0, at)) } : g)) }, options);
const dropCorner = (i) => { if (s.pts.length < 3) return; picked = null; change(removeCorner(s, i)); };
const dropGate = (id) => change({ ...s, gates: s.gates.filter((_, n) => n !== id) });
function plusCorner(el) { const i = +el.dataset.plus, t = +el.dataset.t, a = s.pts[i], b = s.pts[i + 1]; picked = i + 1; change(addCorner(s, i, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])); }

/* On short sides the handles crowd together, so a press goes to whatever is closest, not to whatever is on top. */
function nearest(e) {
  const q = toPlan(e), px = (x, y) => Math.hypot(q[0] - x, q[1] - y) / box.u, on = (side, t) => { const a = s.pts[side], b = s.pts[side + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }, found = [];
  s.pts.forEach((p, i) => { const d = px(...p); found.push([d < 8 ? 0 : d, `[data-corner="${i}"]`]); });
  l.sides.forEach((x, i) => { for (const g of x.gates) for (const k of [0.25, 0.5, 0.75]) found.push([px(...on(i, (g.a + g.w * k) / x.len)), `[data-gate="${g.id}"]`]); });
  for (const p of plan.querySelectorAll('[data-plus]')) found.push([px(...on(+p.dataset.plus, +p.dataset.t)) + 4, `[data-plus="${p.dataset.plus}"]`]);
  const [d, pick] = found.sort((a, b) => a[0] - b[0])[0]; return d <= 24 ? plan.querySelector(pick) : null;
}
plan.addEventListener('pointerdown', (e) => {
  const el = nearest(e); if (!el || e.button) { if (picked !== null) { picked = null; drawPlan(); } return; }
  e.preventDefault(); plan.setPointerCapture(e.pointerId); const before = s;
  if (el.dataset.plus) plusCorner(el); else past.push(before);
  drag = el.dataset.gate ? { gate: +el.dataset.gate } : { corner: el.dataset.plus ? picked : +el.dataset.corner }; drag.before = before;
  if (drag.corner !== undefined) { picked = drag.corner; const q = toPlan(e); drag.off = [s.pts[picked][0] - q[0], s.pts[picked][1] - q[1]]; }
  drawPlan(); plan.querySelector(drag.gate !== undefined ? `[data-gate="${drag.gate}"]` : `[data-corner="${drag.corner}"]`)?.focus({ preventScroll: true });
});
plan.addEventListener('pointermove', (e) => {
  if (!drag) return; const q = toPlan(e);
  if (drag.corner !== undefined) return moveCorner(drag.corner, [q[0] + drag.off[0], q[1] + drag.off[1]], { keep: true });
  const g = s.gates[drag.gate], a = s.pts[g.side], b = s.pts[g.side + 1], len = sideLength(s.pts, g.side); slideGate(drag.gate, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / len ** 2, { keep: true });
});
for (const type of ['pointerup', 'pointercancel']) plan.addEventListener(type, () => { if (!drag) return; const still = drag.before === s; drag = null; if (still) past.pop(); show(); });
plan.addEventListener('keydown', (e) => {
  const el = e.target.closest('[tabindex]'); if (!el) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key], del = e.key === 'Delete' || e.key === 'Backspace', press = e.key === 'Enter' || e.key === ' ';
  if (!d && !del && !press) return; e.preventDefault();
  if (el.dataset.plus && press) { plusCorner(el); plan.querySelector(`[data-corner="${picked}"]`)?.focus(); }
  if (el.dataset.corner) { const i = +el.dataset.corner; if (d) { picked = i; moveCorner(i, [s.pts[i][0] + d[0], s.pts[i][1] + d[1]], {}, true); } else if (del) dropCorner(i); else { picked = i; drawPlan(); } }
  if (el.dataset.gate) { const id = +el.dataset.gate; if (d) { const i = s.gates[id].side, a = s.pts[i], b = s.pts[i + 1], len = sideLength(s.pts, i), along = (d[0] * (b[0] - a[0]) + d[1] * (b[1] - a[1])) / len; const g = l.sides[i].gates.find((x) => x.id === id); slideGate(id, ((g.a + g.b) / 2 + (Math.sign(Math.round(along * 100)) || d[0] || d[1])) / len); } else if (del) dropGate(id); }
});
$('drop').onclick = () => dropCorner(picked);
$('undo').onclick = () => { if (!past.length) return; s = past.pop(); picked = null; show(); };
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !e.target.matches('input:not([type=radio],[type=checkbox]),textarea') && !$('quote').open) { e.preventDefault(); $('undo').click(); } });
new ResizeObserver(() => { fit(); drawPlan(); }).observe(plan);

/* ---------- options ---------- */
const art = { // front view of one section, 36 x 24
  privacy: '<path d="M3 5.5h30M3 21h30" stroke-width="2.4"/><path d="M7 6v15M11 6v15M15 6v15M19 6v15M23 6v15M27 6v15" stroke-width=".7"/>',
  lattice: '<path d="M3 4h30M3 9.5h30M3 21h30" stroke-width="1.8"/><path d="M4 9l5-5M4 4l5 5 5-5M9 4l5 5 5-5M14 4l5 5 5-5M19 4l5 5 5-5M24 4l5 5 4-4M29 4l4 4" stroke-width=".7"/><path d="M8 10v11M13 10v11M18 10v11M23 10v11M28 10v11" stroke-width=".7"/>',
  semi: '<path d="M3 5.5h30M3 21h30" stroke-width="2"/><path d="M6.5 6v15M11.1 6v15M15.7 6v15M20.3 6v15M24.9 6v15M29.5 6v15" stroke-width="2.8"/>',
  picket: '<path d="M3 11h30M3 19h30" stroke-width="1.6"/><path d="M7 22V7l1.2-2L9.4 7v15M13 22V7l1.2-2L15.4 7v15M19 22V7l1.2-2L21.4 7v15M25 22V7l1.2-2L27.4 7v15" stroke-width="1"/>',
};
const radio = (name, value, inner) => `<label><input type="radio" name="${name}" value="${value}"><span>${inner}</span></label>`;
$('presets').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<button type="button" data-preset="${k}">${p.name}</button>`).join('');
$('styles').innerHTML = Object.entries(STYLES).map(([k, v]) => radio('style', k, `<svg viewBox="0 0 36 24" aria-hidden="true"><path d="M2 23V3M34 23V3" stroke-width="2.6"/>${art[k]}</svg><span><b>${v.name}</b><small>${v.note}</small></span>`)).join('');
$('heights').innerHTML = [4, 5, 6].map((h) => radio('height', h, `${h} ft`)).join('');
$('colours').innerHTML = Object.entries(COLOURS).map(([k, v]) => radio('colour', k, `<i style="background:${v.hex}"></i><em class="sr">${v.name}</em>`)).join('');
$('addGate').innerHTML = Object.entries(GATES).map(([k, g]) => `<button type="button" data-add="${k}">Add ${g.name.toLowerCase()} <small>${g.width} ft</small></button>`).join('');

const panel = $('panel'); panel.addEventListener('submit', (e) => e.preventDefault());
panel.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'style' || t.name === 'colour') change({ ...s, [t.name]: t.value });
  else if (t.name === 'height') change({ ...s, height: +t.value });
  else if (t.id === 'removeOld') change({ ...s, removeOld: t.checked });
  else if (t.dataset.len) { const v = parseFloat(t.value), next = v >= MIN_SIDE && v <= MAX_SIDE && setLength(s, +t.dataset.len, v); if (next) change(next, { refit: true }); else { drawPanel(true); $('sideErr').textContent = next === null ? 'With that length the fence would run into the house. Move a corner on the plan first.' : `Type a length from ${MIN_SIDE} to ${MAX_SIDE} ft.`; } }
  else if (t.dataset.side) change({ ...s, gates: s.gates.map((g, n) => (n === +t.dataset.side ? { ...g, side: +t.value, at: 0.5 } : g)) });
});
panel.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.preset) { picked = null; change({ ...s, ...copyOf(b.dataset.preset) }, { refit: true }); }
  if (b.dataset.add) { const room = (i) => l.sides[i].len - l.sides[i].gates.reduce((n, g) => n + g.w, 0), byHouse = [0, l.sides.length - 1].filter((i) => { const [x, y] = s.pts[i && i + 1]; return x >= HOUSE[0] - 1 && x <= HOUSE[2] + 1 && y >= HOUSE[1] - 1 && y <= HOUSE[3] + 1 && room(i) >= GATES[b.dataset.add].width; }), side = byHouse.at(-1) ?? l.sides.reduce((m, _, i) => (room(i) > room(m) ? i : m), 0); // beside the house first, that is where gates go
    change({ ...s, gates: [...s.gates, { type: b.dataset.add, side, at: 0.75 }] }); }
  if (b.dataset.off) { dropGate(+b.dataset.off); $('addGate').querySelector('button').focus(); }
});
let built = '';
function drawPanel(force) {
  $('sideErr').textContent = '';
  for (const k of ['style', 'height', 'colour']) panel.querySelector(`[name=${k}][value="${s[k]}"]`).checked = true;
  $('removeOld').checked = s.removeOld; $('colourName').textContent = COLOURS[s.colour].name;
  for (const b of $('presets').children) b.setAttribute('aria-pressed', String(JSON.stringify(PRESETS[b.dataset.preset].pts) === JSON.stringify(s.pts)));
  const shape = `${s.pts.length}|${s.gates.map((g) => g.type + g.side)}|${l.misfits}`;
  if (force || shape !== built) { // rebuild rows only when their number changes, so typing keeps its focus
    built = shape; const f = document.activeElement?.id;
    $('sides').innerHTML = l.sides.map((_, i) => `<li><label for="len${i}">Side ${letter(i)}</label><input id="len${i}" data-len="${i}" type="number" inputmode="numeric" min="${MIN_SIDE}" max="${MAX_SIDE}" step="1"><span>ft</span></li>`).join('');
    $('gates').innerHTML = s.gates.map((g, n) => `<li><b>${GATES[g.type].name}</b><label class="sr" for="gate${n}">Side for ${GATES[g.type].name.toLowerCase()} ${n + 1}</label><select id="gate${n}" data-side="${n}">${l.sides.map((_, i) => `<option value="${i}"${i === g.side ? ' selected' : ''}>Side ${letter(i)}</option>`).join('')}</select><button type="button" data-off="${n}" aria-label="Remove ${GATES[g.type].name.toLowerCase()} ${n + 1}">Remove</button>${l.misfits.includes(n) ? `<p class="err">Side ${letter(g.side)} is too short for this gate, so it is not in the price. Pick another side.</p>` : ''}</li>`).join('');
    for (const b of $('addGate').children) b.disabled = s.gates.length >= 6; if (f) $(f)?.focus();
  }
  l.sides.forEach((x, i) => { const el = $(`len${i}`); if (force || el !== document.activeElement || !drag) el.value = Math.round(x.len * 10) / 10; });
}

/* ---------- price ---------- */
function roll(el, text) {
  while (el.children.length > text.length) el.firstChild.remove(); while (el.children.length < text.length) { const c = document.createElement('span'); c.innerHTML = '<i></i>'; el.prepend(c); }
  [...text].forEach((ch, i) => { const c = el.children[i], strip = c.firstChild, digit = /\d/.test(ch); c.className = digit ? 'd' : 'c'; if (digit) { if (strip.childElementCount !== 10) strip.innerHTML = '0123456789'.replace(/./g, '<u>$&</u>'); strip.style.transform = `translateY(${-ch * 10}%)`; } else { strip.textContent = ch; strip.style.transform = ''; } });
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const partList = () => [plural(l.sections, 'fence section'), `${plural(l.postCount, 'post')} with caps (${Object.entries(l.posts).filter(([, n]) => n).map(([k, n]) => `${n} ${k}`).join(', ')})`];
let saying;
function drawPrice() {
  const p = price(s, l); roll($('roll'), money(p.total)); $('feet').textContent = `${Math.round(l.fence)} ft of ${STYLES[s.style].name.toLowerCase()}, ${s.height} ft tall`;
  $('lines').replaceChildren(...[...p.lines, { label: 'HST 13%', amount: p.tax }, { label: 'Total', amount: p.total }].map((x) => { const tr = document.createElement('tr'), a = document.createElement('th'), b = document.createElement('td'); a.scope = 'row'; a.append(x.label); if (x.detail) a.append(Object.assign(document.createElement('small'), { textContent: x.detail })); b.textContent = `$${money(x.amount)}`; tr.append(a, b); return tr; }));
  $('parts').textContent = `${partList().join('. ')}.`;
  clearTimeout(saying); saying = setTimeout(() => { $('said').textContent = `Sample estimate ${money(p.total)} dollars with tax`; }, 700);
}

/* ---------- quote ---------- */
const dlg = $('quote'), contact = $('contact');
$('ask').onclick = () => { contact.hidden = false; $('done').hidden = true; $('err').textContent = ''; $('quoteSum').textContent = `${$('feet').textContent}. Sample estimate $${money(price(s, l).total)} with HST.${l.misfits.length ? ` ${plural(l.misfits.length, 'gate')} did not fit and will be flagged.` : ''}`; dlg.showModal(); };
dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
contact.addEventListener('submit', (e) => {
  e.preventDefault(); const f = contact.elements, bad = !f.name.value.trim() ? [f.name, 'Add your name so they know who to ask for.'] : !f.email.value.trim() || !f.email.validity.valid ? [f.email, 'Check the email address, for example name@example.com.'] : null;
  for (const x of [f.name, f.email]) x.setAttribute('aria-invalid', String(bad?.[0] === x)); $('err').textContent = bad?.[1] || ''; if (bad) return bad[0].focus();
  const p = price(s, l), gates = l.sides.flatMap((x, i) => x.gates.map((g) => `${GATES[g.type].name}, ${g.w} ft, side ${letter(i)}, ${Math.round(g.a)} ft from ${i ? `side ${letter(i - 1)}` : 'its open end'}`));
  for (const id of l.misfits) gates.push(`${GATES[s.gates[id].type].name} wanted on side ${letter(s.gates[id].side)}, too short for it. Not in the estimate.`);
  $('mail').textContent = [`New fence request from ${f.name.value.trim()}`, f.email.value.trim(), '', `${STYLES[s.style].name}, ${s.height} ft, ${COLOURS[s.colour].name.toLowerCase()}`, ...l.sides.map((x, i) => `Side ${letter(i)}: ${Math.round(x.len * 10) / 10} ft`), ...gates, ...(s.removeOld ? ['Old fence to be removed'] : []), '', ...partList(), `Sample estimate: $${money(p.subtotal)} + HST $${money(p.tax)} = $${money(p.total)}`, ...(f.note.value.trim() ? ['', `Note: ${f.note.value.trim()}`] : [])].join('\n');
  $('mailPlan').innerHTML = `<svg viewBox="${box.x} ${box.y} ${box.w} ${box.h}" role="img" aria-label="Plan of the fence">${planArt(false)}</svg>`; contact.hidden = true; $('done').hidden = false; $('done').querySelector('h2').focus();
});
$('copy').onclick = async () => { const url = `${location.origin}${location.pathname}#${toLink()}`, b = $('copy'); try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } catch { location.hash = url.split('#')[1]; b.textContent = 'Link is in the address bar'; } setTimeout(() => { b.textContent = 'Copy link to this plan'; }, 2500); };
addEventListener('hashchange', () => { const n = fromLink(); if (n && JSON.stringify(n) !== JSON.stringify(s)) change(n, { refit: true }); else if (!n && location.hash.length > 1) { note = 'That link could not be read. Your plan is unchanged.'; show(); } });

/* ---------- start: the plan and price work even if 3D cannot ---------- */
fit(); show();
try {
  scene = (await import('./scene.js')).createScene($('scene')); scene.update(s, l); $('wait').remove();
  for (const b of document.querySelectorAll('[data-view]')) b.onclick = () => { for (const x of document.querySelectorAll('[data-view]')) x.setAttribute('aria-pressed', String(x === b)); scene.view(b.dataset.view); };
} catch (e) { console.warn(e); $('wait').textContent = 'The 3D view needs WebGL and a connection. The plan and the price still work.'; document.querySelector('.cam').hidden = true; }
