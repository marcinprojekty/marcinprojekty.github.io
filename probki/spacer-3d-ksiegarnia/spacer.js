// Spacer: panoramy 360° rzucone na uproszczoną bryłę wnętrza, dzięki temu przejście między punktami ma głębię.
// Bez WebGL2 zostają zwykłe kadry z HTML. Osie jak w scenie: x na wschód, y na północ, z w górę, metry.
(() => {
const $ = s => document.querySelector(s), okno = $('#okno'), cv = $('#gl'), znaki = $('#znaki'), rada = $('#rada'), html = document.documentElement;
const OCZY = 1.55, RAD = Math.PI / 180, SPOKOJ = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pion = (w, h) => Math.max(1 / Math.tan((w < h ? 40 : 31) * RAD), w / h / 1.6 / Math.tan(31 * RAD));   // szerokie okno: tyle samo w poziomie co na zdjęciu 16:10, bez rozciągania brzegów
const P = {
  wejscie: { x: .95, y: 4.25, yaw: 101, pitch: -8, n: 'Wejście' },
  stol:    { x: 4.3, y: 1.75, yaw: 0, pitch: -9, n: 'Stół z nowościami' },
  regaly:  { x: 3.5, y: 4.75, krag: [4.1, 4.87, 0], dol: true, yaw: 50, pitch: -2, n: 'Regał' },
  kacik:   { x: 2.1, y: 3.2, yaw: 181, pitch: -15, n: 'Kącik do czytania' },
  kasa:    { x: 5.9, y: 3.9, krag: [5.9, 4.2, 0], yaw: innerWidth < 600 ? 99 : 105, get pitch() { const v = Math.atan(1 / pion(W, H)) / RAD; return v < 24.5 ? Math.min(v - 30, 15 - v) : Math.max(24.5 - v, Math.min(-1, v - 30)); }, n: 'Lada' }   // w każdym oknie widać blat, a szyld w całości albo wcale
};
const TLO = [4, 3.5, 2.65], skad = n => n === 'tlo' ? TLO : [P[n].x, P[n].y, OCZY];   // tlo: panorama spod sufitu, tylko do zakrywania dziur w przejściach
const INFO = [
  { p: [4.42, 5.66, 1.9], t: 'Regał na 8 metrów', o: 'Osiem modułów z dębu, siedem półek. Listwa świetlna pod każdą półką doświetla grzbiety także po zmroku.' },
  { p: [4.3, 3.05, .98], t: 'Stół z nowościami', o: 'Blat 230 × 110 cm na wysokości 76 cm. Książki leżą okładkami do góry, a pod blatem jest półka na zapas.' },
  { p: [2.0, -.12, .74], t: 'Siedziska w oknach', o: 'Szeroki parapet z materacem, 62 cm nad podłogą. Można usiąść z książką w słońcu.' },
  { p: [1.05, 1.72, .98], t: 'Fotele do czytania', o: 'Dwa fotele i stolik na dywanie 270 × 180 cm, tuż przy oknach. Lampa stoi z boku, więc nie świeci w oczy.' },
  { p: [7.2, 3.22, 1.04], t: 'Lada', o: 'Dębowe listwy i ciemny blat na wysokości 107,5 cm: wygodnie podać książkę i zapłacić na stojąco.' },
  { p: [8.96, 3.5, 2.36], t: 'Szyld', o: 'Mosiężne litery na granatowej ścianie. Listwa nad napisem oświetla go także po zmroku.' }
];
const linki = [...document.querySelectorAll('#punkty a,#naplanie a')];
function zaznacz(n) { for (const a of linki) { const on = a.getAttribute('href') === '#' + n; on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (on && a.closest('nav')) doSrodka(a); } }
function doSrodka(a) { const v = a.parentNode; v.scrollTo({ left: a.offsetLeft - (v.clientWidth - a.offsetWidth) / 2, behavior: SPOKOJ ? 'auto' : 'smooth' }); }
if ('IntersectionObserver' in window) { const io = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting && !html.classList.contains('gl')) zaznacz(x.target.id); }, { root: $('.kadry'), threshold: .6 }); for (const f of document.querySelectorAll('.kadry figure')) io.observe(f); }   // bez WebGL: menu idzie za przesuwanym zdjęciem
const gl = cv.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
if (!gl) return;

const prog = gl.createProgram();
for (const [typ, src] of [[gl.VERTEX_SHADER, `#version 300 es
in vec3 p;uniform mat4 m;out vec3 w;void main(){w=p*.001;gl_Position=m*vec4(w,1.);}`], [gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;precision highp samplerCube;in vec3 w;out vec4 k;uniform sampler2D ta,tb,tc,td,te,tf;uniform samplerCube ga,gb,gc,gd,ge,gf;uniform vec3 a,b,c,d,e,f;uniform float t,o,ha,hb;uniform int s;
vec3 zk(sampler2D s,vec3 d,float l){d=normalize(d);return textureLod(s,vec2(.5+atan(d.x,d.y)/6.2831853,.5-asin(clamp(d.z,-1.,1.))/3.14159265),l).rgb;}
vec3 z(sampler2D s,vec3 o_,float l){return zk(s,w-o_,l);}
// czy punkt w było widać z miejsca o_: porównanie z głębią bryły, w 9 próbkach, żeby objąć też brzegi mebli. 1: cały, .5: tuż przy brzegu, 0: zasłonięty; u: kierunek odsunięty od zasłaniającego brzegu
float g(samplerCube s,vec3 o_,vec3 n,out vec3 u){vec3 d=w-o_;u=d;float o=dot(n,d),r=max(abs(d.x),max(abs(d.y),abs(d.z)));vec3 e=normalize(cross(d,abs(d.z)>.7*r?vec3(1,0,0):vec3(0,0,1))),f=normalize(cross(d,e));
float c=1.;for(int j=0;j<9;j++){int i=(j+4)%9;vec3 q=(e*float(i%3-1)+f*float(i/3-1))*r*(max(abs(w.x),abs(w.y))>20.?.005:.014),v=d+q;float p=dot(n,v);if(o*p<=0.)continue;v*=o/p;float m=max(abs(v.x),max(abs(v.y),abs(v.z))),h=6./(60.1-(2.*texture(s,v).r-1.)*59.9)*2.;if(h<m*.985-.02){if(j==0)return 0.;c=.5;u-=q*.5;}}return c;}
void main(){if(t<=0.){k=vec4(mix(z(tb,b,0.),z(ta,a,0.),o),1.);return;}   // na miejscu: b to mniejsza wersja tego samego zdjęcia, o: ile już widać ostrej
vec3 n=normalize(cross(dFdx(w),dFdy(w)));vec3 ua,ub,uu;float ka=g(ga,a,n,ua),kb=g(gb,b,n,ub),va=step(.9,ka),vb=step(.9,kb),p=(1.-t)*va,q=t*vb;vec3 xa=z(ta,a,0.),xb=z(tb,b,0.),x=xa*p+xb*q;
if(va+vb<1.5){                                       // czego nie widać z obu końców drogi, bierzemy z innych punktów, a na końcu z rozmytego tła
vec3 y=max(abs(w.x),abs(w.y))>20.?vec3(.80,.78,.73):z(tb,b,5.);bool jest=false;float l=0.;
#define INNE(i,G,T,C) if(!jest&&s>i){float v=g(G,C,n,uu);if(v>l){y=zk(T,uu,0.);l=v;jest=v>.9;}}
INNE(0,gc,tc,c)INNE(1,gd,td,d)INNE(2,ge,te,e)INNE(3,gf,tf,f)
if(!jest&&ka+kb>.4){float u=(1.-t)*step(.4,ka),v=t*step(.4,kb);y=(zk(ta,ua,0.)*u+zk(tb,ub,0.)*v)/(u+v);}
float r=va+vb<.5?1.:jest?t*(1.-t)*.3:0.;
x+=y*r;p+=r;}k=vec4(mix(mix(x/(p+q),xa,ha),xb,hb),1.);}   // ha, hb: tuż przy początku i końcu drogi samo zdjęcie, bez wycinania brzegów`]]) {
  const s = gl.createShader(typ); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
}
gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
const U = Object.fromEntries(['m', 't', 's', 'o', 'ha', 'hb', ...[...'abcdef'].flatMap(k => [k, 't' + k, 'g' + k])].map(n => [n, gl.getUniformLocation(prog, n)]));
[...'abcdef'].forEach((k, i) => { gl.uniform1i(U['t' + k], i); gl.uniform1i(U['g' + k], i + 6); });   // jednostki 0–5 panoramy, 6–11 głębie, 12–13 robocze

// ---------- pliki
const DUZE = gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192 && Math.min(screen.width, screen.height) >= 700 && !navigator.connection?.saveData ? 6144 : 4096;
let ile = 0, V, I;                                    // bryła
async function bryla() {
  const r = await fetch('bryla.bin'); if (!r.ok) throw Error('bryla');
  const buf = await r.arrayBuffer(), [nv, ni] = new Uint32Array(buf, 0, 2); I = new Uint32Array(buf, 8, ni); V = new Int16Array(buf, 8 + ni * 4, nv * 3);
  // świat za oknami: wielki sześcian wokół sali
  const D = 30000, v = new Int16Array(V.length + 24), i = new Uint32Array(ni + 36); v.set(V); i.set(I);
  for (let k = 0; k < 8; k++) v.set([k & 1 ? D : -D, k & 2 ? D : -D, k & 4 ? D : -D], V.length + k * 3);
  i.set([0,1,3,0,3,2,4,5,7,4,7,6,0,1,5,0,5,4,2,3,7,2,7,6,0,2,6,0,6,4,1,3,7,1,7,5].map(k => k + nv), ni);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
  const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.SHORT, false, 0, 0); ile = i.length;
}
// głębia bryły widziana z punktu, sześć ścian po 90°; liczona raz, przy pierwszym przejściu
const SCIANY = [[[0,0,-1],[0,-1,0],[1,0,0]], [[0,0,1],[0,-1,0],[-1,0,0]], [[1,0,0],[0,0,1],[0,1,0]], [[1,0,0],[0,0,-1],[0,-1,0]], [[1,0,0],[0,-1,0],[0,0,1]], [[-1,0,0],[0,-1,0],[0,0,-1]]], glebie = {};
function macierz(r, u, f, c, fx, fy, n, F) {
  const s = v => -(v[0] * c[0] + v[1] * c[1] + v[2] * c[2]), A = (F + n) / (F - n), B = -2 * F * n / (F - n);
  return [fx * r[0], fy * u[0], A * f[0], f[0], fx * r[1], fy * u[1], A * f[1], f[1], fx * r[2], fy * u[2], A * f[2], f[2], fx * s(r), fy * s(u), A * s(f) + B, s(f)];
}
function glebia(n) {
  if (glebie[n]) return glebie[n];
  const G = DUZE === 6144 ? 1024 : 512, C = gl.TEXTURE_CUBE_MAP, t = glebie[n] = gl.createTexture(), fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE12); gl.bindTexture(C, t); gl.texStorage2D(C, 1, gl.DEPTH_COMPONENT24, G, G);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(C, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, G, G); gl.uniform1f(U.t, 0);
  SCIANY.forEach(([r, u, f], i) => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0); gl.drawBuffers([gl.NONE]); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(U.m, false, macierz(r, u, f, skad(n), 1, 1, .1, 60)); gl.drawElements(gl.TRIANGLES, ile, gl.UNSIGNED_INT, 0); });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.viewport(0, 0, cv.width, cv.height); return t;
}
async function obraz(n, w) {
  const r = await fetch(`${n}-${w}.webp`); if (!r.ok) throw Error(n); const b = await createImageBitmap(await r.blob());
  return () => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, b); b.close();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, w > 2048 ? gl.LINEAR : gl.LINEAR_MIPMAP_NEAREST); if (w <= 2048) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  };
}
const male = {}, tex = {};                            // tex[n] = { m: mała, d: duża }
const wezMala = n => male[n] ??= obraz(n, 2048).then(f => { tex[n] = { m: f() }; }).catch(e => { delete male[n]; throw e; });
async function wezDuza(n) {
  if (tex[n]?.d) return;
  try {
    const f = await obraz(n, DUZE); while (ruch) await new Promise(r => setTimeout(r, 60));
    if (n !== tu) return;                             // ktoś poszedł dalej
    tex[n].d = f(); ostro = 0; for (const k in tex) if (k !== n && tex[k].d) { gl.deleteTexture(tex[k].d); delete tex[k].d; }
    rysuj();
  } catch {}                                          // zostaje mniejsza wersja
}

// ---------- kamera
let W = okno.clientWidth, H = okno.clientHeight, tu = P[location.hash.slice(1)] ? location.hash.slice(1) : 'wejscie', yaw = P[tu].yaw, pitch = P[tu].pitch, zoom = 1, poz = [P[tu].x, P[tu].y], ruch = null, obrot = null, vy = 0, vp = 0, czeka = 0, trzyma = false, mieszam = 0, ostro = 1;
const BL = [.005, .07];                                // metry od punktu: bliżej samo jego zdjęcie, dalej składanie z kilku
const lagodnie = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, najkrocej = d => ((d + 540) % 360 + 360) % 360 - 180;
function osie() {
  const y = yaw * RAD, p = pitch * RAD, f = [Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)], r = [Math.cos(y), -Math.sin(y), 0];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], fy = zoom * pion(W, H);
  return { f, r, u, fy, fx: fy * H / W };
}
function rzut(o, q) {                                 // punkt sceny -> piksele (albo null za plecami)
  const d = [q[0] - poz[0], q[1] - poz[1], q[2] - OCZY], k = v => d[0] * v[0] + d[1] * v[1] + d[2] * v[2], z = k(o.f);
  return z < .15 ? null : { x: W / 2 * (1 + o.fx * k(o.r) / z), y: H / 2 * (1 - o.fy * k(o.u) / z), z };
}
const rysuj = () => { czeka ||= requestAnimationFrame(klatka); };
let ost = 0;
function klatka(t) {
  czeka = 0; const dt = Math.min(50, t - ost || 16); ost = t; let dalej = false, a = tu, b = tu, m = 0;
  if (obrot) {
    const k = Math.max(0, Math.min(1, (t - (obrot.s ??= t)) / obrot.ms)), e = lagodnie(k); yaw = obrot.y0 + obrot.dy * e + (obrot.wychyl || 0) * Math.sin(Math.PI * k) ** 2; pitch = obrot.p0 + obrot.dp * e; if (k < 1) dalej = true; else obrot = null;
  } else if (!trzyma) {
    if (Math.abs(vy) + Math.abs(vp) > .002) { yaw += vy * dt; pitch += vp * dt; const h = Math.exp(-dt / 220); vy *= h; vp *= h; dalej = true; }
    const g = Math.max(-72, Math.min(72, pitch)); if (Math.abs(g - pitch) > .02) { pitch += (g - pitch) * (1 - Math.exp(-dt / 90)); vp = 0; dalej = true; }
  }
  if (ruch) {
    const k = Math.min(1, (t - (ruch.s ??= t)) / ruch.ms), e = lagodnie(k); poz = [ruch.x + (P[tu].x - ruch.x) * e, ruch.y + (P[tu].y - ruch.y) * e]; zoom = ruch.zoom + (1 - ruch.zoom) * e;
    if (k < 1) { a = ruch.z; m = Math.max(.005, Math.min(.995, (e - .05) / .9)); dalej = true; } else { ruch = null; okno.classList.remove('idzie'); widoczne(); }
  }
  mieszam = m; if (ostro < 1) { ostro = ruch ? 1 : Math.min(1, ostro + dt / 240); dalej ||= ostro < 1; }   // duże zdjęcie wchodzi łagodnie, bez skoku ostrości
  const o = osie(), daj = (k, i, n, g) => {
    if (g) { const q = glebia(n); gl.activeTexture(gl.TEXTURE6 + i); gl.bindTexture(gl.TEXTURE_CUBE_MAP, q); }
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, (ruch ? i < 2 : !i) && tex[n].d || tex[n].m); gl.uniform3f(U[k], ...skad(n));
  };
  if (ruch) {                                         // zapasowe punkty: najpierw ten najdalej w bok od drogi, bo stamtąd widać za meble
    const bok = k => Math.abs((P[b].x - P[a].x) * (P[k].y - P[a].y) - (P[b].y - P[a].y) * (P[k].x - P[a].x)), c = Object.keys(tex).filter(k => k !== a && k !== b && k !== 'tlo').sort((k, l) => bok(l) - bok(k)); if (tex.tlo) c.push('tlo');
    gl.uniform1i(U.s, c.length); c.forEach((k, i) => daj('cdef'[i], i + 2, k, true));
  }
  daj('a', 0, a, ruch); daj('b', 1, b, ruch); gl.uniform1f(U.t, m); gl.uniform1f(U.o, ostro);
  const blisko = n => { const k = Math.min(1, Math.max(0, (Math.hypot(poz[0] - skad(n)[0], poz[1] - skad(n)[1]) - BL[0]) / (BL[1] - BL[0]))); return 1 - k * k * (3 - 2 * k); }; gl.uniform1f(U.ha, blisko(a)); gl.uniform1f(U.hb, blisko(b));
  gl.uniformMatrix4fv(U.m, false, macierz(o.r, o.u, o.f, [...poz, OCZY], o.fx, o.fy, .04, 90));
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, ile, gl.UNSIGNED_INT, 0);
  if (!ruch) ustawZnaki(o);
  if (dalej) rysuj();
}

// ---------- znaki: kręgi na podłodze i plusy z opisem
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; };
// dol w P: podłoga jest tu pod dolną krawędzią okna, więc etykiety kręgów trzymają się tej krawędzi
// krag w P: miejsce kręgu, gdy ma leżeć obok punktu (przy ladzie wchodziłby na nogę stołu, przy regale pod dolną krawędź okna)
const kregi = Object.entries(P).map(([n, p]) => { const e = el('div', 'krag', `<button type="button" aria-label="Przejdź: ${p.n}"><i></i><span>${p.n}</span></button>`); e.firstChild.onclick = () => idz(n); znaki.append(e); return { e, n, ety: e.querySelector('span'), p: p.krag || [p.x, p.y, 0] }; });
const plusy = INFO.map((i, k) => {
  const e = el('div', 'info', `<button type="button" aria-expanded="false" aria-controls="o${k}" aria-label="Opis: ${i.t}"></button><div class="karta" id="o${k}"><b>${i.t}</b>${i.o}</div>`), [b, d] = e.children, w = { e, p: i.p, b, d };
  b.onclick = () => { const na = b.getAttribute('aria-expanded') !== 'true'; zamknij(); if (na) { b.setAttribute('aria-expanded', true); d.classList.add('widac'); schowajRade(); naPunkt(i.p); } }; znaki.append(e); return w;
});
function zamknij() { for (const w of plusy) { w.b.setAttribute('aria-expanded', false); w.d.classList.remove('widac'); } }
function zaslania(q) {                                // czy bryła stoi między oczami a punktem (Möller–Trumbore)
  const [ox, oy] = poz, dx = q[0] - ox, dy = q[1] - oy, dz = q[2] - OCZY;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ax = V[a] / 1e3, ay = V[a + 1] / 1e3, az = V[a + 2] / 1e3, ex = V[b] / 1e3 - ax, ey = V[b + 1] / 1e3 - ay, ez = V[b + 2] / 1e3 - az, gx = V[c] / 1e3 - ax, gy = V[c + 1] / 1e3 - ay, gz = V[c + 2] / 1e3 - az;
    const px = dy * gz - dz * gy, py = dz * gx - dx * gz, pz = dx * gy - dy * gx, D = ex * px + ey * py + ez * pz; if (Math.abs(D) < 1e-9) continue;
    const tx = ox - ax, ty = oy - ay, tz = OCZY - az, u = (tx * px + ty * py + tz * pz) / D; if (u < 0 || u > 1) continue;
    const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, v = (dx * qx + dy * qy + dz * qz) / D; if (v < 0 || u + v > 1) continue;
    const t = (gx * qx + gy * qy + gz * qz) / D; if (t > .02 && t < .94) return true;
  }
  return false;
}
function widoczne() { for (const w of kregi) w.ok = w.n !== tu && !zaslania(w.p); for (const w of plusy) w.ok = Math.hypot(w.p[0] - poz[0], w.p[1] - poz[1]) < 5.2 && !zaslania(w.p); }
function ustawZnaki(o) {
  for (const w of [...kregi, ...plusy]) {
    const m = w.b ? -20 : 70, q = w.ok && rzut(o, w.p); let s = q && .3 * o.fy * H / q.z, h = q && Math.max(8, s * OCZY / Math.hypot(w.p[0] - poz[0], w.p[1] - poz[1], OCZY));
    if (w.n) { const dol = !!q && !!P[tu].dol && q.y - h / 2 > H - 28; w.e.classList.toggle('nizej', dol); if (dol) { q.y = H - 28; s = h = 0; } }
    const jest = q && q.y > -m && (w.n ? q.x + s / 2 > 0 && q.x - s / 2 < W && (q.y < H || P[tu].dol) : q.x > -m && q.x < W + m && q.y < H + m); w.e.hidden = !jest;
    if (!jest) { if (w.d?.classList.contains('widac')) zamknij(); continue; }
    w.e.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
    if (w.n) { w.e.style.setProperty('--s', s.toFixed(1) + 'px'); w.e.style.setProperty('--h', h.toFixed(1) + 'px'); const pol = (w.sz ||= w.ety.offsetWidth) / 2 + 8; w.e.style.setProperty('--d', Math.max(pol - q.x, Math.min(0, W - pol - q.x)).toFixed(1) + 'px'); }   // etykieta zawsze cała w oknie
  }
}
function obroc(y, p, ms) { vy = vp = 0; if (SPOKOJ) { yaw = y; pitch = p; obrot = null; } else obrot = { y0: yaw, p0: pitch, dy: najkrocej(y - yaw), dp: p - pitch, ms }; rysuj(); }
const naPunkt = q => { const dx = q[0] - poz[0], dy = q[1] - poz[1]; obroc(Math.atan2(dx, dy) / RAD, Math.atan2(q[2] - OCZY, Math.hypot(dx, dy)) / RAD - 6, 420); };

// ---------- przejście
let cel = 0;
async function idz(n, zWidokiem) {
  zWidokiem ||= Math.abs(najkrocej(P[n].yaw - yaw)) > 40;   // inaczej krąg kończy się widokiem bez stołu albo regału
  const ja = ++cel; zamknij(); schowajRade(); if (n === tu) { zaznacz(tu); okno.removeAttribute('aria-busy'); if (zWidokiem) obroc(P[n].yaw, P[n].pitch, 500); return; }
  zaznacz(n); okno.setAttribute('aria-busy', true); const wolno = setTimeout(() => ja === cel && powiedz('Wczytuję…'), 300);
  try { await wezMala(n); } catch { if (ja === cel) { zaznacz(tu); powiedz('Nie udało się wczytać tego miejsca. Spróbuj jeszcze raz.'); okno.removeAttribute('aria-busy'); } return; } finally { clearTimeout(wolno); }
  if (ja !== cel) return; okno.removeAttribute('aria-busy'); schowajRade();
  const z = ruch && mieszam < .5 ? ruch.z : tu, d = Math.hypot(P[n].x - poz[0], P[n].y - poz[1]); tu = n; history.replaceState(null, '', '#' + n); trzymajFokus();
  if (SPOKOJ) { poz = [P[n].x, P[n].y]; zoom = 1; widoczne(); } else { okno.classList.add('idzie'); ruch = { x: poz[0], y: poz[1], zoom, z, ms: 650 + d * 110 }; }
  if (zWidokiem) obroc(P[n].yaw, P[n].pitch, 650 + d * 110); else obroc(yaw, n === 'kasa' ? P.kasa.pitch : Math.max(-12, Math.min(8, pitch)), 700);
  rysuj(); wezDuza(n);
}
const trzymajFokus = () => { if (znaki.contains(document.activeElement)) cv.focus({ preventScroll: true }); };
function schowajRade() { rada.classList.add('precz'); }
function powiedz(t) { rada.textContent = t; rada.classList.remove('precz'); }

// ---------- dotyk, mysz, klawisze
const palce = new Map(); let start = null, rozstaw = 0;
const naStopien = () => 2 * Math.atan(1 / osie().fy) / RAD / H;
okno.addEventListener('pointerdown', e => {           // także na kręgu i plusie: przeciągnięcie obraca, samo dotknięcie klika
  if (!html.classList.contains('gl') || e.target.closest('.karta')) return; if (e.target === cv) cv.setPointerCapture(e.pointerId); palce.set(e.pointerId, [e.clientX, e.clientY]); trzyma = true; if (!ruch) obrot = null; vy = vp = 0; start = { x: e.clientX, y: e.clientY, t: e.timeStamp, d: 0, cv: e.target === cv }; rozstaw = 0;
});
okno.addEventListener('pointermove', e => {
  const p = palce.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1], s = naStopien(); palce.set(e.pointerId, [e.clientX, e.clientY]);
  if (!cv.hasPointerCapture(e.pointerId) && (palce.size === 2 || start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7)) cv.setPointerCapture(e.pointerId);
  if (palce.size === 2) { const [a, b] = [...palce.values()], r = Math.hypot(a[0] - b[0], a[1] - b[1]); if (rozstaw) zoomuj(r / rozstaw); rozstaw = r; start = null; return; }
  if (palce.size === 2 || start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) obrot = null;   // w trakcie przejścia dopiero przeciągnięcie przejmuje widok
  if (start) start.d += Math.abs(dx) + Math.abs(dy); const guma = Math.abs(pitch) > 72 ? .3 : 1, dt = Math.max(4, e.timeStamp - (p.t || e.timeStamp - 16)); palce.get(e.pointerId).t = e.timeStamp;
  yaw -= dx * s; pitch += dy * s * guma; vy = vy * .4 - dx * s / dt * .6; vp = vp * .4 + dy * s / dt * .6; if (start?.d > 8) schowajRade(); rysuj();
});
const pusc = e => {
  if (!palce.delete(e.pointerId)) return; const p = palce.size; rozstaw = 0; if (p) return; trzyma = false;
  if (SPOKOJ || e.type === 'pointercancel') vy = vp = 0; vp *= .5;
  if (e.type === 'pointerup' && start && start.d < 7 && start.cv && e.timeStamp - start.t < 400) { vy = vp = 0; klik(e); } rysuj();
};
okno.addEventListener('pointerup', pusc); okno.addEventListener('pointercancel', pusc);
function klik(e) {                                    // klik w podłogę: idź do najbliższego punktu
  if (ruch && e.timeStamp - (ruch.s ?? e.timeStamp) < 450) return;   // drugie kliknięcie z dwukliku w krąg
  zamknij(); const b = cv.getBoundingClientRect(), o = osie(), x = ((e.clientX - b.left) / W * 2 - 1) / o.fx, y = (1 - (e.clientY - b.top) / H * 2) / o.fy, d = [0, 1, 2].map(i => o.f[i] + o.r[i] * x + o.u[i] * y);
  if (d[2] > -.05) return; const k = OCZY / -d[2], q = [poz[0] + d[0] * k, poz[1] + d[1] * k], [n, r] = Object.entries(P).filter(([n]) => n !== tu).map(([n, p]) => [n, Math.hypot(p.x - q[0], p.y - q[1])]).sort((a, b) => a[1] - b[1])[0]; if (r < 1.3) idz(n);
}
const zoomuj = k => { zoom = Math.max(.85, Math.min(2.2, zoom * k)); rysuj(); };
cv.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); zoomuj(Math.exp(-e.deltaY / 200)); }, { passive: false });   // samo kółko przewija stronę
cv.addEventListener('dblclick', () => zoomuj(zoom > 1.2 ? 1 / zoom : 1.7));
cv.addEventListener('keydown', e => {
  const k = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
  if (k) { e.preventDefault(); schowajRade(); const c = obrot ? [obrot.y0 + obrot.dy, obrot.p0 + obrot.dp] : [yaw, pitch]; obroc(c[0] + k[0], Math.max(-72, Math.min(72, c[1] + k[1])), 160); }
  else if (e.key === '+' || e.key === '=') zoomuj(1.2); else if (e.key === '-') zoomuj(1 / 1.2);
});
addEventListener('keydown', e => { if (e.key === 'Escape') zamknij(); });

// ---------- start
function rozmiar() {
  const r = Math.min(devicePixelRatio || 1, 2), byl = P[tu].pitch; W = okno.clientWidth; H = okno.clientHeight; if (!ruch && !obrot && Math.abs(pitch - byl) < .5) pitch = P[tu].pitch;   // obrócony telefon: kadr dobrany do nowego okna
  cv.width = W * r; cv.height = H * r; gl.viewport(0, 0, cv.width, cv.height); const a = $('nav a[aria-current]'); if (a) doSrodka(a); if (okno.classList.contains('gotowe')) rysuj(); }
Promise.all([bryla(), wezMala(tu)]).then(() => {
  html.classList.add('gl'); cv.hidden = false; rozmiar(); new ResizeObserver(rozmiar).observe(okno); widoczne(); zaznacz(tu);
  if (!SPOKOJ) obrot = { y0: yaw, p0: pitch, dy: 0, dp: 0, ms: 2400, wychyl: -7, s: performance.now() + 400 };   // lekkie wychylenie i powrót: widać, że obraz jest przestrzenny
  rysuj(); requestAnimationFrame(() => okno.classList.add('gotowe')); rada.hidden = false;
  document.addEventListener('click', e => { const a = e.target.closest('#punkty a,#naplanie a'); if (!a) return; if (!html.classList.contains('gl')) return zaznacz(a.getAttribute('href').slice(1)); e.preventDefault(); if (a.closest('#naplanie')) scrollTo({ top: 0, behavior: SPOKOJ ? 'auto' : 'smooth' }); idz(a.getAttribute('href').slice(1), true); });
  addEventListener('hashchange', () => { const n = location.hash.slice(1); if (P[n] && html.classList.contains('gl')) { scrollTo(0, 0); idz(n, true); } });
  cv.addEventListener('webglcontextlost', () => { html.classList.remove('gl'); okno.classList.remove('gotowe'); cv.hidden = true; rada.hidden = true; znaki.replaceChildren(); const k = $('.kadry'); k.scrollLeft = document.getElementById(tu).offsetLeft; });   // zdjęcie tego samego miejsca
  wezDuza(tu).then(async () => { for (const n of [...Object.keys(P), 'tlo']) await wezMala(n).catch(() => {}); });
}).catch(e => console.error('Spacer 3D nie ruszył, zostają zdjęcia:', e));
})();
