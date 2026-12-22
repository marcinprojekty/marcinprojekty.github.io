"use strict";
/* Ławka w rzucie równoległym (przód, góra i prawy bok), canvas 2D bez bibliotek.
   Świat w milimetrach: x wzdłuż ławki, y w górę, z w głąb. Każda ściana to płaszczyzna, więc deski rysujemy przez przekształcenie płótna. */
const Lawka = (() => {
  const A = 16 * Math.PI / 180, B = 24 * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), cb = Math.cos(B), sb = Math.sin(B);
  const SWIATLO = [-.45, .76, -.47], CIEN = [.55, .42];   // cień: przesunięcie na mm wysokości (w prawo i w głąb)
  const DONICA_OD = 550, ROSLINY = 640, RAMA = 45;
  const donica = (e) => e.type === "seg" && e.hl > DONICA_OD;

  const los = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const SIATKA = Float32Array.from({ length: 65536 }, los(11));
  const szum = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (p, q) => SIATKA[(p & 255) + ((q & 255) << 8)];
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const plotno = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

  /* Deski: 6 sztuk po 3072 mm, 0,5 px na mm */
  let deski;
  function zrobDeski() {
    if (deski) return deski;
    return deski = [0, 1, 2, 3, 4, 5].map((n) => {
      const W = 1536, H = 48, c = plotno(W, H), g = c.getContext("2d"), im = g.createImageData(W, H), d = im.data, r = los(n * 31 + 5), o = r() * 200, jasn = .9 + r() * .2, seki = Array.from({ length: 3 }, () => [r() * W, 8 + r() * 32, 5 + r() * 5]);
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
        let yy = y, sek = 0; for (const [sx, sy, sr] of seki) { const q = ((x - sx) / (sr * 3.2)) ** 2 + ((y - sy) / sr) ** 2; if (q < 9) { const e = Math.exp(-q); yy += (y - sy) * e * 2.2; sek += Math.exp(-q * 3); } }
        const sloj = szum(x * .006 + o, yy * .2 + o), drobne = szum(x * .05 + o, yy * 1.3), pas = Math.abs(Math.sin((yy * .22 + szum(x * .004 + o, yy * .07) * 9)));
        let s = jasn * (.74 + sloj * .3 + drobne * .1 + pas * .14) * (1 - sek * .5); if (y < 2) s *= 1.14; if (y > H - 4) s *= .72;
        d[i] = 194 * s; d[i + 1] = 136 * s * (.985 - sek * .1); d[i + 2] = 86 * s * .96; d[i + 3] = 255;
      }
      g.putImageData(im, 0, 0); return c;
    });
  }

  /* Rozmiar bryły w mm na ekranie: z tego strona liczy skalę */
  function gabaryt(els, dl, gleb) { const nad = Math.max(...els.map((e) => Math.max(e.hl, e.hr) * cb + (donica(e) ? ROSLINY * cb : 0))) + gleb * (ca * sb + sa * NACHYL); return { szer: dl * ca + gleb * sa, nad, spad: dl * sa * sb }; }
  const NACHYL = sa * sb / ca;   // spadek krawędzi ławki na ekranie
  const rzut = (w) => (x, y, z) => [w.x0 + (x * ca + z * sa) * w.s, w.y0 + (x * sa * sb - z * ca * sb - y * cb) * w.s];

  function rysuj(cv, els, gleb, widok) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext("2d"), v = { x0: widok.x0 * dpr, y0: widok.y0 * dpr, s: widok.s * dpr }, s = v.s, P = rzut(v), D = zrobDeski();
    const wiel = (p, fill, c = g, k = 1) => { c.beginPath(); p.forEach((q, i) => { const [x, y] = P(...q); c[i ? "lineTo" : "moveTo"](x * k, y * k); }); c.closePath(); c.fillStyle = fill; c.fill(); };
    // układ współrzędnych ściany: początek o, kierunki u i w (na mm)
    const sciana = (o, u, w, ksztalt, rys) => { const [x, y] = P(...o), k = ([a, b, c]) => [(a * ca + c * sa) * s, (a * sa * sb - c * ca * sb - b * cb) * s]; g.save(); g.setTransform(...k(u), ...k(w), x, y); g.beginPath(); ksztalt.forEach((q, i) => g[i ? "lineTo" : "moveTo"](...q)); g.closePath(); g.clip(); rys(); g.restore(); };
    const deska = (n, x, y, dl, wys) => { const sz = Math.min(1536, dl * .5); g.drawImage(D[n % 6], (n * 397) % (1536 - sz + 1), 0, sz, 48, x, y, dl, wys); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = "high";

    // plac z płyt
    g.fillStyle = "#a9aaa5"; g.fillRect(0, 0, W, H);
    const naZiemi = (X, Y) => { const a = (X - v.x0) / s, b = (Y - v.y0) / s, z = (a * sa * sb / ca - b) / (ca * sb + sa * sa * sb / ca); return [(a - z * sa) / ca, z]; };
    const rogi = [[0, 0], [W, 0], [W, H], [0, H]].map((q) => naZiemi(...q)), pl = s * 600 > 11 * dpr ? 600 : 1200, fu = Math.max(6, .9 * dpr / s);
    const [mx, nx, mz, nz] = [Math.min(...rogi.map((q) => q[0])), Math.max(...rogi.map((q) => q[0])), Math.min(...rogi.map((q) => q[1])), Math.max(...rogi.map((q) => q[1]))];
    for (let j = Math.floor(mz / pl); j * pl < nz; j++) for (let i = Math.floor(mx / pl) - 1; i * pl < nx; i++) { const x = i * pl + (j & 1 ? pl / 2 : 0), z = j * pl + 150, k = SIATKA[(i * 53 + j * 131) & 65535], c = 203 + k * 13; wiel([[x, 0, z], [x + pl - fu, 0, z], [x + pl - fu, 0, z + pl - fu], [x, 0, z + pl - fu]], `rgb(${c | 0},${c | 0},${c - 5 | 0})`); }

    // cienie na małym płótnie: po rozciągnięciu mają miękką krawędź
    const mk = 1 / (3 * dpr), c1 = plotno(W * mk, H * mk), t = c1.getContext("2d"), r0 = los(9);
    let x = 0; const dl = els.reduce((a, e) => a + e.len, 0);
    for (const e of els) { const q = (a, y, z) => [a + y * CIEN[0], 0, z + y * CIEN[1]], a = x, b = x + e.len, gora = [q(a, e.hl, 0), q(b, e.hr, 0), q(b, e.hr, gleb), q(a, e.hl, gleb)], dol = [q(a, 0, 0), q(b, 0, 0), q(b, 0, gleb), q(a, 0, gleb)];
      wiel(gora, "#1a2130", t, mk); wiel(dol, "#1a2130", t, mk); for (let i = 0; i < 4; i++) wiel([dol[i], dol[(i + 1) % 4], gora[(i + 1) % 4], gora[i]], "#1a2130", t, mk);
      if (donica(e)) for (let i = 0; i < e.len / 60; i++) { const y = e.hl + 120 + r0() * 380, [X, Y] = P(...q(a + r0() * e.len, y, r0() * gleb)); t.fillStyle = "#1a2130"; t.beginPath(); t.ellipse(X * mk, Y * mk, (45 + r0() * 60) * s * mk, (20 + r0() * 26) * s * mk, 0, 0, 7); t.fill(); }
      x = b; }
    g.globalAlpha = .4; g.drawImage(c1, 0, 0, W, H);
    // cień korony drzewa spoza kadru i styk z ziemią
    t.clearRect(0, 0, c1.width, c1.height);
    for (let i = 0; i < 46; i++) { const a = r0(), X = W - H * (a * 1.5 - .1), Y = H * (r0() * (1 - a) * .75 - .06); for (let j = 0; j < 22; j++) { const w = r0(), k = r0() * 6.28, o = Math.sqrt(r0()) * H * .085; t.fillStyle = `rgba(26,33,48,${.2 + w * .35})`; t.beginPath(); t.ellipse((X + Math.cos(k) * o) * mk, (Y + Math.sin(k) * o * .5) * mk, H * (.008 + w * .012) * mk, H * (.004 + w * .006) * mk, k, 0, 7); t.fill(); } }
    g.globalAlpha = .34; g.drawImage(c1, 0, 0, W, H);
    t.clearRect(0, 0, c1.width, c1.height); wiel([[-30, 0, -70], [dl + 60, 0, -70], [dl + 60, 0, gleb], [-30, 0, gleb]], "#12161c", t, mk);
    g.globalAlpha = .5; g.drawImage(c1, 0, 0, W, H); g.globalAlpha = 1;

    // elementy od lewej (dalszej) do prawej (bliższej)
    x = 0;
    els.forEach((e, i) => {
      const { len, hl, hr } = e, a = x, b = x + len, nast = els[i + 1], n0 = e.i * 7 + (e.type === "seg" ? 1 : 4), D0 = donica(e);
      const deskowanie = (dlg, h1, h2, zac, n) => { g.fillStyle = "#22170f"; g.fillRect(0, -Math.max(h1, h2), dlg, Math.max(h1, h2)); for (let y = 55, j = 0; y < Math.max(h1, h2); y += 101, j++) deska(n + j * 5, 0, -(y + 94), dlg, 94); g.fillStyle = `rgba(18,16,24,${zac})`; g.fillRect(0, -Math.max(h1, h2), dlg, Math.max(h1, h2)); g.fillStyle = "#17191c"; g.fillRect(0, -52, dlg, 52); };
      const okap = (dlg, h1, h2, kol) => { const gr = D0 ? 40 : 34; g.beginPath(); g.moveTo(0, -h1 + gr); g.lineTo(dlg, -h2 + gr); g.lineTo(dlg, -h2 + gr + 22); g.lineTo(0, -h1 + gr + 22); g.closePath(); g.fillStyle = "rgba(10,8,12,.42)"; g.fill(); g.beginPath(); g.moveTo(0, -h1 - 2); g.lineTo(dlg, -h2 - 2); g.lineTo(dlg, -h2 + gr); g.lineTo(0, -h1 + gr); g.closePath(); g.fillStyle = kol; g.fill(); };
      // prawy bok: na końcu ławki i tam, gdzie następny element jest niższy
      if (!nast || nast.hl < hr) sciana([b, 0, 0], [0, 0, 1], [0, -1, 0], [[0, 0], [gleb, 0], [gleb, -hr], [0, -hr]], () => { deskowanie(gleb, hr, hr, .5, n0 + 3); okap(gleb, hr, hr, D0 ? "#262b2f" : "#6d4a2d"); });
      // góra
      const sk = Math.hypot(len, hr - hl), nrm = [-(hr - hl) / sk, len / sk], swi = Math.max(0, nrm[0] * SWIATLO[0] + nrm[1] * SWIATLO[1]);
      if (D0) {
        wiel([[a, hl, 0], [b, hl, 0], [b, hl, gleb], [a, hl, gleb]], "#5d666c"); wiel([[a + RAMA, hl, RAMA], [b - RAMA, hl, RAMA], [b - RAMA, hl, gleb - RAMA], [a + RAMA, hl, gleb - RAMA]], "#2c2119");
        wiel([[a + RAMA, hl, gleb - RAMA], [b - RAMA, hl, gleb - RAMA], [b - RAMA, hl - 45, gleb - RAMA], [a + RAMA, hl - 45, gleb - RAMA]], "#1e2326");
      } else sciana([a, hl, 0], [len / sk, (hr - hl) / sk, 0], [0, 0, 1], [[0, 0], [sk, 0], [sk, gleb], [0, gleb]], () => {
        g.fillStyle = "#1f150d"; g.fillRect(0, 0, sk, gleb); const n = Math.max(3, Math.round(gleb / 104)), w = (gleb - (n - 1) * 9) / n; for (let j = 0; j < n; j++) deska(n0 + j * 5 + 2, 0, j * (w + 9), sk, w);
        const q = (swi - .62) * 1.25; g.fillStyle = q > 0 ? `rgba(255,236,204,${q * .8})` : `rgba(22,18,34,${-q * .95})`; g.fillRect(0, 0, sk, gleb);
        g.fillStyle = "rgba(20,16,30,.32)"; const pop = els[i - 1];
        if (pop && pop.hr > hl) { const r = pop.hr - hl; g.beginPath(); g.moveTo(0, 0); g.lineTo(r * CIEN[0], r * CIEN[1]); g.lineTo(r * CIEN[0], gleb); g.lineTo(0, gleb); g.fill(); }   // uskok rzuca cień na niższe siedzisko
        if (pop && donica(pop)) { const r = los(e.i + 40); for (let j = 0; j < 46; j++) { const o = r(); g.beginPath(); g.ellipse(o * Math.min(sk, 520), gleb * r(), 24 + r() * 34, 18 + r() * 24, 0, 0, 7); g.globalAlpha = .55 * (1 - o); g.fill(); } g.globalAlpha = 1; }
      });
      // przód
      sciana([a, 0, 0], [1, 0, 0], [0, -1, 0], [[0, 0], [len, 0], [len, -hr], [0, -hl]], () => { deskowanie(len, hl, hr, .2, n0);
        const q = g.createLinearGradient(0, -330, 0, 0); q.addColorStop(0, "rgba(16,14,22,0)"); q.addColorStop(1, "rgba(16,14,22,.34)"); g.fillStyle = q; g.fillRect(0, -330, len, 330);
        okap(len, hl, hr, D0 ? "#42494e" : `rgb(${[206, 150, 98].map((k) => k * (.8 + swi * .22) | 0)})`); g.fillStyle = "rgba(14,12,18,.55)"; if (nast) g.fillRect(len - 5, -hr, 5, hr); });
      if (D0) rosliny(g, P, s, dpr, a, len, hl, gleb, e.id);
      x = b;
    });
    // światło
    const q = g.createRadialGradient(W * .1, 0, 0, W * .1, 0, W * .8); q.addColorStop(0, "rgba(255,242,214,.3)"); q.addColorStop(1, "rgba(255,242,214,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H);
  }

  /* Rośliny: trawy z tyłu, lawenda w środku, zielone kępy z przodu i na krawędzi. Los zależy od segmentu, więc nie migają przy zmianach. */
  function rosliny(g, P, s, dpr, x0, len, h, gleb, id) {
    const r = los(id * 97 + 13), z0 = RAMA + 20, z1 = gleb - RAMA - 20, dl = len - 2 * RAMA - 60, X = x0 + RAMA + 30, lista = [];
    const co = (krok, z, rodzaj) => { const n = Math.max(1, Math.round(dl / krok)); for (let i = 0; i < n; i++) lista.push([X + dl * (i + .5 + (r() - .5) * .7) / n, z0 + (z1 - z0) * Math.min(1, Math.max(0, z + (r() - .5) * .3)), rodzaj]); };
    co(130, .85, "liscie"); co(250, .72, "trawa"); co(110, .5, "liscie"); co(170, .4, "lawenda"); co(95, .05, "liscie"); co(330, 0, "zwis");
    lista.sort((a, b) => b[1] - a[1]); g.lineCap = "round";
    for (const [x, z, rodzaj] of lista) {
      const [px, py] = P(x, h - 30, z);
      if (rodzaj === "trawa") { const w = 480 + r() * 150; for (let i = 0; i < 38; i++) { const k = (r() - .5) * 1.5, d = w * (.55 + r() * .45) * s, kx = px + k * d * .55 + d * .06, ky = py - d * (1 - Math.abs(k) * .34), j = r(); g.strokeStyle = ["#4d6b30", "#66843d", "#829c50", "#a3ae66", "#3f5a2a"][j * 5 | 0]; g.lineWidth = Math.max(.55 * dpr, 7 * s * (.6 + r() * .6)); g.beginPath(); g.moveTo(px + k * 45 * s, py); g.quadraticCurveTo(px + k * d * .16, py - d * .72, kx, ky); g.stroke();
          if (i % 6 === 0) { g.strokeStyle = "rgba(226,208,170,.9)"; g.lineWidth = Math.max(1 * dpr, 17 * s); g.beginPath(); g.moveTo(kx, ky); g.lineTo(kx + k * 26 * s + 6 * s, ky - 95 * s); g.stroke(); } } }
      else if (rodzaj === "lawenda") for (let i = 0; i < 13; i++) { const k = (r() - .5) * 1.1, d = (230 + r() * 120) * s, kx = px + k * d * .62, ky = py - d; g.strokeStyle = "#6c8060"; g.lineWidth = Math.max(.5 * dpr, 4 * s); g.beginPath(); g.moveTo(px + k * 40 * s, py); g.quadraticCurveTo(px + k * d * .3, py - d * .6, kx, ky); g.stroke(); for (let j = 0; j < 5; j++) { g.fillStyle = ["#6f5aa6", "#8a74c0", "#5a4890", "#a28fd2"][(i + j) % 4]; g.beginPath(); g.ellipse(kx + (r() - .5) * 9 * s - k * j * 6 * s, ky + j * 17 * s, Math.max(.7 * dpr, 11 * s), Math.max(.8 * dpr, 12 * s), 0, 0, 7); g.fill(); } }
      else { const zwis = rodzaj === "zwis", R = zwis ? 62 : 95 + r() * 45; for (let i = 0; i < (zwis ? 26 : 40); i++) { const k = r() * 6.28, o = Math.sqrt(r()) * R, lx = px + Math.cos(k) * o * 1.15 * s, ly = zwis ? py + (r() * 190 - 60) * s : py - (R * .62 + Math.sin(k) * o * .72) * s, j = .5 + (zwis ? r() * .5 : Math.sin(k) * o / R * .32 - Math.cos(k) * o / R * .16 + r() * .3 + .12); g.fillStyle = `rgb(${108 * j + 18 | 0},${146 * j + 22 | 0},${66 * j + 16 | 0})`; g.beginPath(); g.ellipse(lx, ly, Math.max(.8 * dpr, (15 + r() * 9) * s), Math.max(.6 * dpr, (8 + r() * 5) * s), r() * 3, 0, 7); g.fill(); } }
    }
  }
  return { rysuj, rzut, gabaryt, donica, NACHYL, DONICA_OD };
})();
