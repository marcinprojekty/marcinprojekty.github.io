// Model 3D pompy budowany z tabeli produktu (milimetry). Jedna scena na całą stronę,
// renderowana tylko wtedy, gdy coś się zmienia.
import * as T from './three/three.module.min.js';
import { RoomEnvironment } from './three/RoomEnvironment.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const fit = (v, min, max) => Math.min(max, Math.max(min, Number.isFinite(v) ? v : min));
const still = matchMedia('(prefers-reduced-motion: reduce)');
let R, scene, cam, group, M, light, ready = false;

/* ---------- bryły ---------- */
// profil obrotowy [promień, wzdłuż osi] z zaokrąglonymi narożnikami
function profile(pts, b) {
  const out = [new T.Vector2(...pts[0])];
  for (let i = 1; i < pts.length - 1; i++) {
    const v = new T.Vector2(...pts[i]), a = new T.Vector2(...pts[i - 1]), c = new T.Vector2(...pts[i + 1]);
    const da = a.sub(v), dc = c.sub(v), k = Math.min(b, da.length() * .45, dc.length() * .45);
    if (k < .01) { out.push(v); continue; }
    da.normalize(); dc.normalize();
    const p0 = v.clone().addScaledVector(da, k), p1 = v.clone().addScaledVector(dc, k);
    out.push(p0.clone().addScaledVector(da, k * .04));
    for (let t = 0; t <= 5; t++) { const u = t / 5; out.push(p0.clone().multiplyScalar((1 - u) ** 2).addScaledVector(v, 2 * u * (1 - u)).addScaledVector(p1, u * u)); }
    out.push(p1.clone().addScaledVector(dc, k * .04));
  }
  out.push(new T.Vector2(...pts.at(-1)));
  return out;
}
const lathe = (pts, b, mat, axis = 'x', seg = 96) => {
  const g = new T.LatheGeometry(profile(pts, b), seg);
  if (axis === 'x') g.rotateZ(-Math.PI / 2);
  return new T.Mesh(g, mat);
};
function box(w, h, d, r, mat) { // zaokrąglony prostopadłościan, środek w (0,0,0)
  r = Math.min(r, w * .45, h * .45, d * .45);
  const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, -y, r, -Math.PI / 2, 0); s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
  const b = r * .5;
  const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 4, curveSegments: 6 });
  g.translate(0, 0, -(d - 2 * b) / 2);
  return new T.Mesh(g, mat);
}
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };

function flange(g, { x, y, r, bore, t, mat, axis, dir = 1 }) {
  // tarcza z podniesioną przylgą i otworami; dir: w którą stronę patrzy
  const pts = [[bore, -t * 1.6], [bore, t * .12], [bore + (r - bore) * .48, t * .12], [bore + (r - bore) * .5, 0], [r, 0], [r, -t], [bore * 1.15, -t], [bore * 1.15, -t * 1.6]];
  pts.reverse();
  const f = new T.Group(), m = lathe(pts, t * .16, mat, 'y');
  f.add(m);
  const hole = new T.CylinderGeometry(bore * .995, bore * .995, 1, 48); f.add(at(new T.Mesh(hole, M.hole), 0, -t * 1.5, 0));
  const n = r > 95 ? 8 : 4, bg = new T.CylinderGeometry(r * .085, r * .085, t * .1, 20);
  for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2, d = bore + (r - bore) * .74; f.add(at(new T.Mesh(bg, M.hole), Math.cos(a) * d, -t * .03, Math.sin(a) * d)); }
  if (axis === 'x') f.rotation.z = -Math.PI / 2 * dir;
  f.position.set(x, y, 0); g.add(f);
}
function bolts(g, { x, y, r, n, s, mat = M.steel, axis = 'x', from = 0 }) {
  const geo = new T.CylinderGeometry(s, s, s * 1.1, 6), im = new T.InstancedMesh(geo, mat, n), o = new T.Object3D();
  for (let i = 0; i < n; i++) {
    const a = from + i / n * Math.PI * 2;
    if (axis === 'x') { o.position.set(x, y + Math.cos(a) * r, Math.sin(a) * r); o.rotation.set(0, 0, Math.PI / 2); } else { o.position.set(x + Math.cos(a) * r, y, Math.sin(a) * r); o.rotation.set(0, a, 0); }
    o.updateMatrix(); im.setMatrixAt(i, o.matrix);
  }
  g.add(im);
}
// silnik z żebrami wzdłuż osi y (od 0 do h), promień r; dla pompy poziomej obracany
function motor(r, h, p) {
  const g = new T.Group(), a = h * .1, b = h * .8;
  g.add(lathe([[0, a * .4], [r * .9, a * .4], [r * .9, b + a * .4], [0, b + a * .4]], r * .03, M.paint, 'y'));
  g.add(lathe([[0, 0], [r * .97, 0], [r * .97, a], [r * .88, a * 1.35], [0, a * 1.35]], r * .06, M.paint, 'y'));
  const n = 44, fg = new T.BoxGeometry(r * .15, b - a * 1.5, r * .032), im = new T.InstancedMesh(fg, M.paint, n), o = new T.Object3D();
  for (let i = 0; i < n; i++) { const t = (i + .5) / n * Math.PI * 2; o.position.set(Math.cos(t) * r * .92, a * 1.35 + (b - a * 1.5) / 2, Math.sin(t) * r * .92); o.rotation.set(0, -t, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  g.add(im);
  g.add(lathe([[r * .84, b], [r, b + a * .12], [r, h - r * .16], [r * .8, h], [r * .62, h]], r * .12, M.paint, 'y'));
  g.add(at(new T.Mesh(new T.CircleGeometry(r * .8, 48).rotateX(-Math.PI / 2), M.hole), 0, h - r * .1, 0));
  for (let i = 1; i <= 6; i++) g.add(at(new T.Mesh(new T.TorusGeometry(r * .1 * i, r * .014, 6, 48).rotateX(Math.PI / 2), M.paint), 0, h - r * .02, 0));
  for (let i = 0; i < 4; i++) { const s = new T.Mesh(new T.BoxGeometry(r * 1.24, r * .03, r * .03), M.paint); s.rotation.y = i * Math.PI / 4; g.add(at(s, 0, h - r * .03, 0)); }
  return g;
}
function plate(p, w) { // tabliczka znamionowa z danymi z tabeli
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#d3d6d2'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#161a16';
  x.font = '600 50px "Hanken Grotesk",sans-serif'; x.fillText('Nurowa', 28, 66); x.textAlign = 'right'; x.fillText(p.id, 484, 66); x.textAlign = 'left';
  x.fillRect(28, 88, 456, 3); x.font = '500 38px "Hanken Grotesk",sans-serif';
  x.fillText(`Q ${p.q ?? '–'} m³/h`, 28, 146); x.fillText(`H ${p.h ?? '–'} m`, 300, 146); x.fillText(`P ${p.kw ?? '–'} kW`, 28, 210); x.fillText(`PN ${p.pn ?? '–'}`, 300, 210);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return new T.Mesh(new T.PlaneGeometry(w, w / 2), new T.MeshStandardMaterial({ map: t, roughness: .42, metalness: .25 }));
}
function terminal(p, w, h, d) {
  const g = new T.Group(); g.add(at(box(w, h * .7, d, h * .12, M.paint), 0, h * .35, 0)); g.add(at(box(w * 1.05, h * .3, d * 1.05, h * .1, M.paint), 0, h * .85, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(new T.Mesh(new T.CylinderGeometry(h * .06, h * .06, h * .06, 12), M.steel), x * w * .44, h * 1.01, z * d * .44));
  return g;
}

function build(p) {
  const g = new T.Group(), L = fit(p.L, 200, 2000), H = fit(p.H, 180, 2000), ax = Math.min(p.axis, H * .55), body = p.mat === 'nierdzewna' ? M.steel : M.paint;
  const d1 = fit(p.dn1, 15, 300) / 2, d2 = fit(p.dn2, 15, 300) / 2, ft = Math.max(13, Math.max(L, H) * .021);
  if (p.typ === 'poz') {
    const cx = L * .79, cw = L * .17, cr = ax * .92, mr = ax * .8, ml = L * .58, r1 = Math.min(d1 * 1.25 + 47, ax * .97), r2 = Math.min(d2 * 1.25 + 47, L * .2);
    const m = motor(mr, ml, p); m.rotation.z = Math.PI / 2; m.position.set(ml, ax, 0); g.add(m);
    for (const x of [.17, .45]) { // łapy silnika
      g.add(at(box(L * .075, ax * .13, mr * 2.3, 4, M.paint), L * x, ax * .065, 0));
      g.add(at(box(L * .045, ax - mr * .72, mr * 1.5, 4, M.paint), L * x, (ax - mr * .72) / 2 + ax * .06, 0));
      for (const z of [-1, 1]) g.add(at(new T.Mesh(new T.CylinderGeometry(ax * .045, ax * .045, 2, 20), M.hole), L * x, ax * .13, z * mr * 1.0));
    }
    const tb = terminal(p, L * .19, ax * .42, mr * 1.05); g.add(at(tb, L * .3, ax + mr * .86, 0));
    g.add(at(plate(p, L * .13), L * .3, ax + mr * .86 + ax * .15, mr * .535));
    for (const x of [-.045, .045]) { const k = new T.Mesh(new T.CylinderGeometry(ax * .055, ax * .055, ax * .14, 8), M.black); k.rotation.x = Math.PI / 2; k.position.set(L * (.3 + x), ax + mr * .86 + ax * .14, -mr * .6); g.add(k); }
    // latarnia i pokrywa korpusu
    g.add(at(lathe([[0, 0], [mr * .86, 0], [mr * .8, L * .035], [cr * .6, L * .06], [cr * .66, cx - cw / 2 - ml], [0, cx - cw / 2 - ml]], 6, body), ml, ax, 0));
    g.add(at(lathe([[0, 0], [cr * .86, 0], [cr * .86, cw * .16], [0, cw * .16]], 5, body), cx - cw * .56, ax, 0));
    bolts(g, { x: cx - cw * .58, y: ax, r: cr * .76, n: 8, s: ax * .05, from: .2 });
    // spirala
    const vg = new T.LatheGeometry(profile([[0, 0], [cr, 0], [cr, cw], [0, cw]], cw * .3), 144), vp = vg.attributes.position;
    for (let i = 0; i < vp.count; i++) { // promień rośnie z kątem, a pod króćcem łagodnie wraca
      const x = vp.getX(i), z = vp.getZ(i), t = (Math.atan2(z, x) / Math.PI / 2 + 1) % 1, k = t < .88 ? .82 + .18 * t / .88 : 1 - .18 * (1 - Math.cos((t - .88) / .12 * Math.PI)) / 2;
      vp.setX(i, x * k); vp.setZ(i, z * k);
    }
    vg.computeVertexNormals(); vg.rotateZ(-Math.PI / 2); vg.rotateX(Math.PI / 2 * 3);
    g.add(at(new T.Mesh(vg, body), cx - cw / 2, ax, 0));
    g.add(at(box(cw * .7, ax * .13, cr * 1.5, 4, body), cx, ax * .065, 0)); g.add(at(box(cw * .3, ax * .4, cr * .8, 4, body), cx, ax * .2, 0));
    // króciec ssawny i tłoczny
    const sx = cx + cw * .38; g.add(at(lathe([[d1 * 1.75, 0], [d1 * 1.5, cw * .16], [d1 * 1.2, cw * .34], [d1 * 1.15, L - ft - sx]], 9, body), sx, ax, 0));
    flange(g, { x: L, y: ax, r: r1, bore: d1, t: ft, mat: body, axis: 'x' });
    const dy = ax + cr * .55; g.add(at(lathe([[d2 * 2, 0], [d2 * 1.7, (H - dy) * .3], [d2 * 1.2, (H - dy) * .72], [d2 * 1.15, H - ft - dy]], 9, body, 'y'), cx, dy, 0));
    flange(g, { x: cx, y: H, r: r2, bore: d2, t: ft, mat: body, axis: 'y' });
    const plug = new T.Mesh(new T.CylinderGeometry(ax * .05, ax * .05, ax * .08, 6), M.brass); plug.rotation.z = Math.PI / 2; g.add(at(plug, cx + cw * .5, ax + cr * .62, cr * .2));
    g.userData = { L, H, ax, z: Math.max(mr * 1.15, cr), hx: cx + r2, lx: 0 };
  } else {
    const W = Math.min(p.W, L * .95), cx = L / 2, m0 = H * .6, mr = W * .37, col = W * .27, rim = r => Math.min(r * 1.25 + 47, ax * .97, W * .4);
    g.add(at(box(W * .95, ax * .2, W * .82, 5, M.paint), cx, ax * .1, 0));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(new T.Mesh(new T.CylinderGeometry(W * .035, W * .035, 2, 20), M.hole), cx + x * W * .4, ax * .2, z * W * .33));
    g.add(at(lathe([[0, 0], [col * 1.28, 0], [col * 1.28, ax * 1.35], [col * 1.12, ax * 1.6], [0, ax * 1.6]], 9, body, 'y'), cx, ax * .18, 0));
    for (const [d, r] of [[-1, d1], [1, d2]]) {
      const n = lathe([[r * 1.5, 0], [r * 1.3, L * .12], [r * 1.15, L / 2 - ft - col * .9]], 6, body); if (d < 0) n.rotation.y = Math.PI; g.add(at(n, cx + d * col * .9, ax, 0));
      flange(g, { x: d < 0 ? 0 : L, y: ax, r: rim(r), bore: r, t: ft, mat: body, axis: 'x', dir: d });
    }
    const a = ax * 1.75, b = m0 - H * .055, n = +(p.id.match(/-(\d+)$/)?.[1] || 6), pr = [[0, 0]];
    for (let i = 0; i < n; i++) { const y = (b - a) * i / n, h = (b - a) / n; pr.push([col * .97, y + h * .02], [col, y + h * .08], [col, y + h * .92], [col * .97, y + h * .98]); }
    pr.push([0, b - a]); g.add(at(lathe(pr, 1.2, M.steel, 'y'), cx, a, 0));
    for (let i = 0; i < 4; i++) { const t = Math.PI / 4 + i * Math.PI / 2; g.add(at(new T.Mesh(new T.CylinderGeometry(W * .022, W * .022, b - a + ax * .3, 16), M.steel), cx + Math.cos(t) * col * 1.13, (a + b) / 2, Math.sin(t) * col * 1.13)); }
    g.add(at(lathe([[0, 0], [col * 1.32, 0], [col * 1.32, H * .03], [mr * .8, H * .058], [0, H * .058]], 6, M.paint, 'y'), cx, b, 0));
    bolts(g, { x: cx, y: b + H * .033, r: col * 1.13, n: 4, s: W * .035, axis: 'y', from: Math.PI / 4 });
    const m = motor(mr, H - m0, p); m.position.set(cx, m0, 0); g.add(m);
    const tb = terminal(p, H * .12, W * .2, mr * .95); const w = new T.Group(); tb.rotation.x = Math.PI / 2; w.add(tb); w.position.set(cx, m0 + (H - m0) * .47, mr * .86); g.add(w);
    g.add(at(plate(p, H * .1), cx, m0 + (H - m0) * .47, mr * .86 + W * .2 * 1.002));
    g.userData = { L, H, ax, z: Math.max(W * .41, mr * .86 + W * .2), hx: cx + mr, lx: 0 };
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const u = g.userData, blob = new T.Mesh(new T.PlaneGeometry(u.L * 1.5, u.z * 4), M.blob); blob.rotation.x = -Math.PI / 2; blob.position.set(u.L / 2, .6, 0); g.add(blob);
  return g;
}
function clear(g) { g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map && o.material !== M.blob) { o.material.map.dispose(); o.material.dispose(); } } }); scene.remove(g); }

/* ---------- scena ---------- */
export function init() {
  if (ready) return true;
  try { R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { return false; }
  R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.0; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  scene = new T.Scene(); cam = new T.PerspectiveCamera(20, 1, 10, 20000);
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .62;
  light = new T.DirectionalLight(0xffffff, 2.4); light.castShadow = true; light.shadow.mapSize.set(2048, 2048); light.shadow.radius = 5; light.shadow.bias = -.0004; light.shadow.normalBias = 1.2; scene.add(light, light.target);
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(20,28,18,.55)'); gr.addColorStop(.55, 'rgba(20,28,18,.2)'); gr.addColorStop(1, 'rgba(20,28,18,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  M = {
    paint: new T.MeshPhysicalMaterial({ color: '#4f7350', roughness: .46, metalness: 0, clearcoat: .35, clearcoatRoughness: .35 }),
    steel: new T.MeshStandardMaterial({ color: '#c3c8c4', roughness: .3, metalness: .92 }),
    brass: new T.MeshStandardMaterial({ color: '#b08d4a', roughness: .35, metalness: .9 }),
    black: new T.MeshStandardMaterial({ color: '#1d1f1c', roughness: .6 }), hole: new T.MeshStandardMaterial({ color: '#0d0f0c', roughness: .9 }),
    blob: new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }),
  };
  const floor = new T.Mesh(new T.PlaneGeometry(9000, 9000), new T.ShadowMaterial({ opacity: .16, color: '#141c12' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  return ready = true;
}
function lines(u) { // linie wymiarowe w mm: [klucz, od, do, linie pomocnicze]
  const gap = Math.max(u.L, u.H) * .09, z = u.z + gap * .9, x = Math.max(u.L, u.hx) + gap * (u.L > u.H ? 1.9 : 1);
  return [
    ['L', V(0, 0, z), V(u.L, 0, z), [[V(0, 0, 0), V(0, 0, z + gap * .3)], [V(u.L, 0, 0), V(u.L, 0, z + gap * .3)]]],
    ['H', V(x, 0, 0), V(x, u.H, 0), [[V(u.L * .9, 0, 0), V(x + gap * .3, 0, 0)], [V(u.hx, u.H, 0), V(x + gap * .3, u.H, 0)]]],
  ];
}
function aim(u, az, el, w, h, pad) {
  cam.aspect = w / h; cam.updateProjectionMatrix();
  const pts = lines(u).flatMap(l => [l[1], l[2]]); for (const x of [0, u.L]) for (const y of [0, u.H]) for (const z of [-u.z, u.z]) pts.push(V(x, y, z));
  const dir = V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), t = V(u.L / 2, u.H / 2, 0); let d = Math.max(u.L, u.H) * 4;
  for (let i = 0; i < 7; i++) {
    cam.position.copy(t).addScaledVector(dir, d); cam.lookAt(t); cam.updateMatrixWorld();
    let a = 9, b = -9, c = 9, e = -9; for (const q of pts) { const s = q.clone().project(cam); a = Math.min(a, s.x); b = Math.max(b, s.x); c = Math.min(c, s.y); e = Math.max(e, s.y); }
    const hh = Math.tan(cam.fov * Math.PI / 360) * d, right = V(1, 0, 0).applyQuaternion(cam.quaternion), up = V(0, 1, 0).applyQuaternion(cam.quaternion);
    t.addScaledVector(right, ((a + b) / 2 - (pad.x || 0)) * hh * cam.aspect).addScaledVector(up, ((c + e) / 2 - (pad.y || 0)) * hh);
    d *= Math.max((b - a) / 2 / pad.w, (e - c) / 2 / pad.h);
  }
  cam.position.copy(t).addScaledVector(dir, d); cam.lookAt(t); cam.updateMatrixWorld();
  const S = Math.max(u.L, u.H); light.position.set(u.L / 2 + S * .5, S * 2.2, S * 1.3); light.target.position.set(u.L / 2, 0, 0); light.target.updateMatrixWorld();
  Object.assign(light.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: 10, far: S * 6 }); light.shadow.camera.updateProjectionMatrix();
}

/* ---------- podgląd na stronie ---------- */
// ile kadru zajmuje pompa: numer modelu stoi nad poziomą i obok pionowej
const FRAME = { poz: w => w < 560 ? { w: .86, h: .62, y: -.16 } : w < 780 ? { w: .8, h: .64, y: -.26 } : { w: .8, h: .74, y: -.17 }, pion: w => w < 560 ? { w: .8, h: .68, y: -.24 } : { w: .5, h: .88, x: .3 } };
const AZ = { poz: .62, pion: .42 }, EL = .2;
const view = { el: null, p: null, az: .5, tilt: EL, from: null, raf: 0, dims: null, onPick: null };
const key = p => [p.id, p.L, p.H, p.dn1, p.dn2, p.mat, p.q, p.h, p.kw, p.pn].join('|');
function paint() {
  const { el } = view; if (!el?.isConnected) return; const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(w, h); const u = group.userData;
  aim(u, view.az, view.tilt, w, h, FRAME[view.p.typ](w)); R.render(scene, cam);
  const P = v => { const s = v.clone().project(cam); return [((s.x + 1) / 2 * w).toFixed(1), ((1 - s.y) / 2 * h).toFixed(1)]; };
  let svg = ''; for (const [k, a, b, ext] of lines(u)) {
    const [x1, y1] = P(a), [x2, y2] = P(b); svg += `<g data-k="${k}"><path d="M${x1} ${y1}L${x2} ${y2}${ext.map(e => { const s = P(e[0]), f = P(e[1]); return `M${s}L${f}`; }).join('')}"/><circle cx="${x1}" cy="${y1}" r="2.5"/><circle cx="${x2}" cy="${y2}" r="2.5"/></g>`;
    const lab = view.dims[k]; lab.style.left = (+x1 + +x2) / 2 + 'px'; lab.style.top = (+y1 + +y2) / 2 + 'px';
  }
  view.svg.setAttribute('viewBox', `0 0 ${w} ${h}`); view.svg.innerHTML = svg; mark(view.on);
  el.classList.toggle('tyl', Math.cos(view.az) < .3); // od tyłu i z boku linie wymiarowe zasłaniałyby pompę
}
export function mark(k) { view.on = k; view.svg?.querySelectorAll('g').forEach(g => g.classList.toggle('on', g.dataset.k === k)); if (view.dims) for (const d of Object.keys(view.dims)) view.dims[d].classList.toggle('on', d === k); }
function run(ms, step) {
  cancelAnimationFrame(view.raf); if (still.matches || document.hidden) { step(1); paint(); return; }
  const t0 = performance.now(); const f = now => { const t = Math.min(1, Math.max(0, (now - t0) / ms)); step(1 - (1 - t) ** 4); paint(); if (t < 1) view.raf = requestAnimationFrame(f); }; f(t0);
}
export function mount(el, p, { label, onPick }) {
  if (!init()) return false;
  const fresh = view.p?.id !== p.id, old = view.p && { L: view.p.L, H: view.p.H }, same = view.k === key(p);
  if (view.el !== el || !R.domElement.isConnected) {
    el.innerHTML = '<svg class="wym" aria-hidden="true"></svg><button type="button" class="wymiar" data-dim="L"></button><button type="button" class="wymiar" data-dim="H"></button>';
    el.prepend(R.domElement); R.domElement.tabIndex = 0; R.domElement.setAttribute('role', 'img');
    view.el = el; view.svg = el.querySelector('svg'); view.dims = { L: el.querySelector('[data-dim=L]'), H: el.querySelector('[data-dim=H]') };
    view.ro?.disconnect(); view.ro = new ResizeObserver(paint); view.ro.observe(el);
  }
  R.domElement.setAttribute('aria-label', label); view.dims.L.textContent = `L ${p.L ?? '–'}`; view.dims.H.textContent = `H ${p.H ?? '–'}`; view.onPick = onPick;
  view.p = { ...p }; view.k = key(p);
  const put = q => { if (group) clear(group); group = build(q); scene.add(group); };
  if (fresh || !group) { put(p); const a = AZ[p.typ]; view.tilt = EL; run(900, t => { view.az = a - .9 * (1 - t); }); }
  else if (!same) { const c = p.L && p.H && old.L && old.H && (p.L !== old.L || p.H !== old.H); if (c) run(320, t => put({ ...p, L: old.L + (p.L - old.L) * t, H: old.H + (p.H - old.H) * t })); else { put(p); paint(); } }
  else paint();
  return true;
}
export function drag(root) { // obrót palcem, myszą i strzałkami
  let s = null, v = 0;
  root.addEventListener('pointerdown', e => { if (e.target !== R?.domElement) return; cancelAnimationFrame(view.raf); s = { x: e.clientX, y: e.clientY, az: view.az, el: view.tilt, t: e.timeStamp }; v = 0; e.target.setPointerCapture(e.pointerId); });
  root.addEventListener('pointermove', e => { if (!s) return; const az = s.az - (e.clientX - s.x) * .008; v = (az - view.az) / Math.max(1, e.timeStamp - s.t) * 16; s.t = e.timeStamp; view.az = az; if (e.pointerType === 'mouse') view.tilt = fit(s.el + (e.clientY - s.y) * .004, .02, .9); paint(); });
  const end = e => { if (!s) return; if (e.timeStamp - s.t > 80) v = 0; s = null; const a = view.az, d = fit(v * 14, -1.2, 1.2); if (Math.abs(d) > .03) run(700, t => { view.az = a + d * t; }); };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', () => { if (!s) return; view.az = s.az; view.tilt = s.el; s = null; paint(); }); // przewijanie strony palcem
  root.addEventListener('keydown', e => { if (e.target !== R?.domElement || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); const a = view.az, d = e.key === 'ArrowLeft' ? -.4 : .4; run(260, t => { view.az = a + d * t; }); });
}
/* ---------- zdjęcie: miniatury na liście i karta PDF ---------- */
const shots = new Map();
export function shot(p, w, h, az = AZ[p.typ]) {
  const k = key(p) + w + az; if (shots.has(k)) return shots.get(k); if (!init()) return '';
  const g = build(p); if (group) scene.remove(group); scene.add(g); R.setPixelRatio(1); R.setSize(w, h);
  const u = { ...g.userData }; aim(u, az, EL, w, h, { w: .9, h: .92 }); R.render(scene, cam); const url = R.domElement.toDataURL('image/webp', .9);
  clear(g); if (group) scene.add(group); if (shots.size > 60) shots.clear(); shots.set(k, url); if (view.el) paint(); return url;
}
