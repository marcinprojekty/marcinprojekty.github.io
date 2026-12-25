// 3D view. One unit is one foot; plan [x, y] becomes world (x, 0, -y). Draws only when something changes.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { COLOURS, HOUSE } from './calc.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const rnd = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function texture(w, h, paint, rx = 1, ry = 1) {
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.5, 900);
  scene.background = texture(4, 512, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#7fb0d6'); s.addColorStop(0.55, '#c3dbe8'); s.addColorStop(1, '#e6ece6'); g.fillStyle = s; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.Fog('#d3e0e2', 170, 520);
  scene.add(new THREE.HemisphereLight('#dcebf7', '#7d8a5c', 1.75));
  const sun = new THREE.DirectionalLight('#fff1d8', 3.1); sun.castShadow = true; sun.shadow.mapSize.setScalar(canvas.clientWidth < 700 ? 2048 : 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: !calm.matches, dampingFactor: 0.12, enablePan: false, maxPolarAngle: 1.53, minDistance: 8, maxDistance: 330 });
  canvas.style.touchAction = 'pan-y'; // a vertical swipe still scrolls the page

  surroundings(scene);

  /* ---------- fence ---------- */
  const box = new THREE.BoxGeometry(1, 1, 1), tip = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), sheet = new THREE.PlaneGeometry(1, 1);
  const vinyl = new THREE.MeshStandardMaterial({ roughness: 0.42 }), steel = new THREE.MeshStandardMaterial({ color: '#1d2022', roughness: 0.4, metalness: 0.6 });
  const lattice = new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide, alphaTest: 0.5, map: texture(128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 24; g.beginPath(); for (const d of [-128, 0, 128]) { g.moveTo(d, 0); g.lineTo(d + 128, 128); g.moveTo(d + 128, 0); g.lineTo(d, 128); } g.stroke(); }) });
  let fence = new THREE.Group(); scene.add(fence);

  function buildFence(s, l) {
    fence.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.userData.own) o.geometry.dispose(); }); scene.remove(fence); fence = new THREE.Group(); scene.add(fence);
    vinyl.color.set(COLOURS[s.colour].hex); lattice.color.set(COLOURS[s.colour].hex);
    const H = s.height, kit = { box: [], tip: [], steel: [] }, tone = rnd(5), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    l.sides.forEach((side, i) => {
      const [x0, y0] = s.pts[i], [x1, y1] = s.pts[i + 1], ux = (x1 - x0) / side.len, uy = (y1 - y0) / side.len; q.setFromAxisAngle(up, Math.atan2(uy, ux));
      const put = (list, a, b, y, top, thick, off = 0, k = 1) => list.push([m.clone().compose(new THREE.Vector3(x0 + ux * (a + b) / 2 - uy * off, (y + top) / 2, -(y0 + uy * (a + b) / 2 + ux * off)), q, new THREE.Vector3(b - a, top - y, thick)), k]);
      const fill = (a, b, low) => { // one section or gate leaf between two uprights
        const boards = (y, top, wide, gap, thick) => { const n = Math.max(1, Math.round((b - a) / (wide + gap))), step = (b - a) / n; for (let k = 0; k < n; k++) put(kit.box, a + k * step + gap / 2, a + (k + 1) * step - gap / 2, y, top, thick, 0, 0.965 + tone() * 0.035); return [n, step]; };
        const rail = (y, top, thick = 0.17) => put(kit.box, a, b, y, top, thick);
        if (s.style === 'picket') {
          rail(low + 0.55, low + 0.83); rail(H - 1.15, H - 0.87); const [n, step] = boards(low, H - 0.28, 0.25, 0.22, 0.08).values();
          for (const o of [0.12]) for (let k = 0; k < n; k++) put(kit.tip, a + (k + 0.5) * step - 0.125, a + (k + 0.5) * step + 0.125, H - 0.28, H - 0.28 + o * 1.6, 0.08);
        } else if (s.style === 'lattice') {
          rail(low, low + 0.55); boards(low + 0.5, H - 1.5, 0.48, 0.03, 0.09); rail(H - 1.55, H - 1.3); rail(H - 0.25, H);
          put(kit.box, a, b, 0.5, H - 1.5, 0.05, 0, 0.86); const g = sheet.clone(), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (b - a) / 0.42, uv.getY(k) * 1.05 / 0.42);
          const p = new THREE.Mesh(g, lattice); p.userData.own = true; p.castShadow = true; p.quaternion.copy(q); p.scale.set(b - a, 1.05, 1); p.position.set(x0 + ux * (a + b) / 2, H - 0.775, -(y0 + uy * (a + b) / 2)); fence.add(p);
        } else {
          rail(low, low + 0.55); boards(low + 0.5, H - 0.4, s.style === 'semi' ? 0.46 : 0.48, s.style === 'semi' ? 0.083 : 0.03, 0.09); rail(H - 0.45, H); if (s.style === 'privacy') put(kit.box, a, b, 0.5, H - 0.4, 0.05, 0, 0.86); // tongue and groove: no daylight between boards
        }
      };
      for (const [a, b] of side.sections) fill(a + 0.2, b - 0.2, 0.17);
      for (const g of side.gates) {
        const leaves = g.type === 'drive' ? [[g.a + 0.27, (g.a + g.b) / 2 - 0.04], [(g.a + g.b) / 2 + 0.04, g.b - 0.27]] : [[g.a + 0.27, g.b - 0.3]];
        for (const [a, b] of leaves) { for (const [u, v] of [[a, a + 0.25], [b - 0.25, b]]) put(kit.box, u, v, 0.3, H, 0.2); fill(a + 0.25, b - 0.25, 0.3); }
        const latch = g.type === 'drive' ? (g.a + g.b) / 2 : g.b - 0.36;
        for (const off of [0.15, -0.15]) { put(kit.steel, latch - 0.1, latch + 0.1, H * 0.6, H * 0.6 + 0.5, 0.06, off); for (const y of [0.75, H - 0.95]) { put(kit.steel, g.a + 0.1, g.a + 0.75, y, y + 0.16, 0.05, off * 1.15); if (g.type === 'drive') put(kit.steel, g.b - 0.75, g.b - 0.1, y, y + 0.16, 0.05, off * 1.15); } }
      }
      for (const p of side.posts) if (!p.shared) {
        const top = H + 0.12, r = 0.21; put(kit.box, p.at - r, p.at + r, 0, top, 2 * r); put(kit.box, p.at - r - 0.05, p.at + r + 0.05, top, top + 0.09, 2 * r + 0.1); put(kit.tip, p.at - r - 0.02, p.at + r + 0.02, top + 0.09, top + 0.31, 2 * r + 0.04);
      }
    });
    const shade = new THREE.Color();
    for (const [key, geo, mat] of [['box', box, vinyl], ['tip', tip, vinyl], ['steel', box, steel]]) {
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, kit[key].length)); mesh.count = kit[key].length; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
      kit[key].forEach(([matrix, k], n) => { mesh.setMatrixAt(n, matrix); mesh.setColorAt(n, shade.setScalar(k)); }); fence.add(mesh);
    }
  }

  /* ---------- camera and drawing ---------- */
  let state, raf = 0, move = null, mode = 'yard', live = true;
  const bounds = () => { const xs = state.pts.map((p) => p[0]), ys = state.pts.map((p) => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
  function goal() {
    const b = bounds(), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
    if (mode === 'eye') { // standing in the yard, looking at the longest side
      let best = 0, d = -1; state.pts.slice(1).forEach((p, i) => { const len = Math.hypot(p[0] - state.pts[i][0], p[1] - state.pts[i][1]); if (len > d) { d = len; best = i; } });
      const a = state.pts[best], c = state.pts[best + 1], mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2; let nx = -(c[1] - a[1]) / d, ny = (c[0] - a[0]) / d; if (nx * (0 - mx) + ny * (-4 - my) < 0) { nx = -nx; ny = -ny; }
      const back = Math.min(34, Math.max(14, d * 0.55)); return { t: new THREE.Vector3(mx + (c[0] - a[0]) * 0.12, 3.4, -(my + (c[1] - a[1]) * 0.12)), p: new THREE.Vector3(mx + nx * back - (c[0] - a[0]) * 0.2, 5.6, -(my + ny * back - (c[1] - a[1]) * 0.2)) };
    }
    const r = Math.max(16, Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2), half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.min(1, camera.aspect)), t = new THREE.Vector3(cx, 2, -cy);
    return { t, p: new THREE.Vector3(-0.34, 0.74, 0.66).normalize().multiplyScalar(r / Math.sin(half)).add(t) };
  }
  const draw = () => { raf = 0; if (!live) return; let again = false;
    if (move) { const k = Math.min(1, (performance.now() - move.at) / 290), e = 1 - (1 - k) ** 3; camera.position.lerpVectors(move.p0, move.p, e); controls.target.lerpVectors(move.t0, move.t, e); if (k < 1) again = true; else move = null; }
    again = controls.update() || again; renderer.render(scene, camera); if (again) ask(); };
  const ask = () => { raf ||= requestAnimationFrame(draw); };
  function fly(now) { const g = goal(); if (now || calm.matches) { camera.position.copy(g.p); controls.target.copy(g.t); move = null; } else move = { ...g, p0: camera.position.clone(), t0: controls.target.clone(), at: performance.now() }; ask(); }
  controls.addEventListener('change', ask); controls.addEventListener('start', () => { move = null; });
  // On wide screens the plan covers the lower left, so the picture is shifted away from it.
  new ResizeObserver(() => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(w, h, false); camera.aspect = w / h; if (w > 500) camera.setViewOffset(w, h, -84, h * 0.04, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); if (state) fly(true); }).observe(canvas);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); live = false; }); canvas.addEventListener('webglcontextrestored', () => { live = true; ask(); });

  return {
    update(s, l, refit) { const first = !state; state = s; buildFence(s, l); const b = bounds(), r = Math.max(45, Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2 + 12), c = new THREE.Vector3((b.x0 + b.x1) / 2, 0, -(b.y0 + b.y1) / 2);
      sun.target.position.copy(c); sun.position.set(-66, 88, 40).add(c); Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
      if (first || refit) fly(first); else ask(); },
    view(name) { mode = name; fly(); },
  };
}

/* House, lawn and trees: only there to give the fence scale. */
function surroundings(scene) {
  const add = (geo, mat, x, y, z, shadow = true) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; scene.add(o); return o; };
  const mat = (color, roughness = 0.9, more) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const r = rnd(11);
  const turf = texture(512, 512, (g) => { g.fillStyle = '#6d8b45'; g.fillRect(0, 0, 512, 512); const tones = ['#5f7d3a', '#789650', '#6a8842', '#86a35b', '#567236']; g.lineWidth = 1.4; for (let i = 0; i < 12000; i++) { const x = r() * 512, y = r() * 512; g.strokeStyle = tones[r() * 5 | 0]; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - 3 - r() * 7); g.stroke(); } }, 70, 70);
  const ground = new THREE.PlaneGeometry(1000, 1000, 90, 90).rotateX(-Math.PI / 2), tint = []; for (let i = 0; i < ground.attributes.position.count; i++) { const k = 0.86 + r() * 0.2; tint.push(k, k, k * 0.95); } ground.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3));
  add(ground, new THREE.MeshStandardMaterial({ map: turf, roughness: 1, vertexColors: true }), 0, 0, 0, false);

  const W = HOUSE[2] - HOUSE[0], home = (x, z, wall, roofColour, turn = 0) => {
    const g = new THREE.Group(), siding = texture(64, 256, (c) => { c.fillStyle = wall; c.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 16) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, y + 14, 64, 2); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(0, y, 64, 3); } }, 4, 1);
    const part = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    part(new THREE.BoxGeometry(W, 10, 28), mat('#ffffff', 0.85, { map: siding }), 0, 5.6, 0); part(new THREE.BoxGeometry(W + 0.3, 0.9, 28.3), mat('#8d8a83'), 0, 0.45, 0);
    const gable = new THREE.Shape([[-14, 0], [14, 0], [0, 8.4]].map((p) => new THREE.Vector2(...p))), attic = new THREE.ExtrudeGeometry(gable, { depth: W, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-W / 2, 0, 0); part(attic, mat(wall, 0.85), 0, 10.6, 0);
    const slope = Math.atan2(8.4, 14), shingles = texture(128, 128, (c) => { c.fillStyle = roofColour; c.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) for (let q = 0; q < 128; q += 16) { c.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0,0)`; c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; c.fillRect(q + (y % 32 ? 8 : 0), y, 15, 15); } }, 7, 3);
    for (const k of [-1, 1]) { const o = part(new THREE.BoxGeometry(W + 2.4, 0.5, 18.4), mat('#ffffff', 0.95, { map: shingles }), 0, 14.75, k * 7.45); o.rotation.x = k * slope; }
    const glass = mat('#4d6472', 0.15, { metalness: 0.3 }), trim = mat('#f3f2ee', 0.7), pane = (px, w, y0, y1) => { for (const k of [-1, 1]) { part(new THREE.BoxGeometry(w + 0.7, y1 - y0 + 0.7, 0.2), trim, px, (y0 + y1) / 2, k * 14.05); part(new THREE.BoxGeometry(w, y1 - y0, 0.2), glass, px, (y0 + y1) / 2, k * 14.12); part(new THREE.BoxGeometry(0.22, y1 - y0, 0.2), trim, px, (y0 + y1) / 2, k * 14.17); } };
    pane(-10, 4.4, 4, 8.4); pane(0, 7, 1, 8.4); pane(10, 4.4, 4, 8.4);
    g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g);
  };
  home(0, 22, '#d8d3c6', '#565452'); home(-72, 18, '#b9c0bf', '#4c4a4a'); home(76, 24, '#c9b9a2', '#5d4f47'); home(-58, -128, '#cfcabd', '#4f4d4c', Math.PI); home(46, -134, '#aeb6b0', '#5a5350', Math.PI);
  add(new THREE.BoxGeometry(15, 0.3, 11), mat('#bab6ac'), 0, 0.1, 2.6);
  add(new THREE.PlaneGeometry(1000, 26).rotateX(-Math.PI / 2), mat('#6f7173'), 0, 0.03, 82, false); add(new THREE.BoxGeometry(9.4, 0.1, 61), mat('#a9a69e'), 20.2, 0.03, 38.5, false);

  const leaf = new THREE.IcosahedronGeometry(1, 2), pos = leaf.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const k = 1 + Math.sin(v.x * 7.1 + v.y * 3.3) * 0.1 + Math.sin(v.z * 8.7 - v.y * 5.9) * 0.1; pos.setXYZ(i, v.x * k, v.y * k, v.z * k); } leaf.setAttribute('normal', new THREE.Float32BufferAttribute([...pos.array], 3)); leaf.normalizeNormals();
  const foliage = texture(256, 256, (g) => { g.fillStyle = '#b9b9b9'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const k = 70 + r() * 185 | 0; g.fillStyle = `rgb(${k},${k},${k * 0.9 | 0})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 2 + r() * 4, 1.5 + r() * 2, r() * 3, 0, 7); g.fill(); } }, 3, 2);
  const spots = [[-52, -66], [-20, -84], [14, -74], [44, -70], [74, -88], [-84, -76], [-66, -30], [68, -26], [-112, -40], [112, -44], [-48, 60], [50, 60], [-130, 62], [128, 58], [-6, -112], [88, -120], [-100, -118], [26, -108], [-150, -90], [150, -96]];
  const blobs = spots.length * 34, crown = new THREE.InstancedMesh(leaf, mat('#ffffff', 1, { map: foliage }), blobs), m = new THREE.Matrix4(), c = new THREE.Color(); let n = 0; crown.castShadow = crown.receiveShadow = true;
  for (const [x, z] of spots) { const h = 17 + r() * 14, w = h * (0.27 + r() * 0.08), hue = 0.23 + r() * 0.06; add(new THREE.CylinderGeometry(0.45, 0.8, h * 0.6, 8), mat('#66584a'), x, h * 0.3, z);
    for (let k = 0; k < 34; k++) { const a = r() * 6.283, u = r() * 2 - 1, d = Math.cbrt(0.25 + r() * 0.75) * w, f = Math.sqrt(1 - u * u), size = w * (0.24 + r() * 0.2); m.makeRotationY(a).scale(new THREE.Vector3(size, size * 0.85, size)).setPosition(x + Math.cos(a) * f * d, h * 0.68 + u * d * 1.05, z + Math.sin(a) * f * d); crown.setMatrixAt(n, m); crown.setColorAt(n++, c.setHSL(hue, 0.3 + r() * 0.12, 0.36 + (u + 1) * 0.08 + r() * 0.06)); } }
  scene.add(crown);
}
