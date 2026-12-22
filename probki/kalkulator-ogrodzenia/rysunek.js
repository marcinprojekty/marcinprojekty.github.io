"use strict";
/* Rysunek ogrodzenia w perspektywie, canvas 2D bez bibliotek.
   Świat w metrach: x wzdłuż ogrodzenia (0 = oś pierwszego słupka), y w górę, z w głąb działki (kamera stoi przy z < 0).
   Kamera nie jest pochylona, więc pionowa ściana daje się teksturować kolumnami pikseli z dokładną perspektywą. */
const Rysunek = (() => {
  const PPM = 256, OKO = 1.72, SLUP = 0.15, GRUBOSC = 0.05, BRAMA = 4, FURTKA = 1, STAL = 0.1, STALOWY = [58, 63, 67];
  const KOLORY = { szary: [184, 181, 172], grafit: [96, 99, 101], piaskowy: [208, 180, 134], brazowy: [140, 101, 72], ceglany: [168, 88, 62] };

  const los = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const SIATKA = Float32Array.from({ length: 65536 }, los(7));
  const szum = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), g = (p, q) => SIATKA[(p & 255) + ((q & 255) << 8)];
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const fbm = (x, y) => szum(x, y) * .55 + szum(x * 2.1 + 9, y * 2.1) * .3 + szum(x * 4.3, y * 4.3 + 5) * .15;
  const plotno = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
  const kol = ([r, g, b], k = 1, a = 1) => `rgba(${r * k | 0},${g * k | 0},${b * k | 0},${a})`;

  /* ---------- Faktura betonu: mapa wysokości + światło z lewej od góry ---------- */
  function plyta(wzor, rgb, seed, W = 2 * PPM, H = PPM / 2) {
    const r = los(seed), h = new Float32Array(W * H), ton = new Float32Array(W * H).fill(.6);
    const kamien = (x0, y0, x1, y1, fuga, miekko, moc, gx, gy) => {
      const wys = .75 + r() * .5, jasn = .84 + r() * .32, przech = (r() - .5) * .5, o = r() * 99;
      for (let y = Math.max(0, y0 | 0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(W, x1); x++) {
        const e = Math.min(x - x0, x1 - x, y - y0, y1 - y) + (wzor === "lupek" ? (fbm(x * .07 + o, y * .07) - .5) * 7 : 0) - fuga, k = Math.min(1, e / miekko), i = y * W + x;
        if (e <= 0) continue;
        const f = fbm(x * gx + o, y * gy + o);
        h[i] = wys * (1 - (1 - k) ** 2) * miekko * .5 + przech * (y - y0) * .12 + (f - .5) * moc;
        ton[i] = jasn * (.9 + f * .2);
      }
    };
    if (wzor === "lupek") for (let y = 0; y < H - 4;) { let g = 17 + r() * 19; if (H - y - g < 14) g = H - y;
      for (let x = -r() * 60; x < W;) { const d = 34 + r() * 96; kamien(x, y, x + d, y + g, 1.4, 6, 9, .055, .1); x += d; } y += g; }
    else if (wzor === "cegla") { const w = W / 8, g = H / 6; for (let n = 0; n < 6; n++) for (let x = n % 2 ? -w / 2 : 0; x < W; x += w) kamien(x, n * g, x + w, n * g + g, 1.5, 3, 2.2, .16, .16); }
    else if (wzor === "deska") { const g = H / 3; for (let n = 0; n < 3; n++) { const c = r() * W * .8 + W * .1; kamien(-20, n * g, c, n * g + g, 1.2, 4, 4.5, .012, .34); kamien(c, n * g, W + 20, n * g + g, 1.2, 4, 4.5, .012, .34); } }
    else kamien(-20, 0, W + 20, H, 1, 5, 1.1, .2, .2);
    const c = plotno(W, H), x2 = c.getContext("2d"), im = x2.createImageData(W, H), d = im.data;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const nx = -(h[x < W - 1 ? i + 1 : i] - h[x ? i - 1 : i]) * .5, ny = -(h[y < H - 1 ? i + W : i] - h[y ? i - W : i]) * .5, dl = Math.hypot(nx, ny, 1);
      const s = ton[i] * (.5 + .74 * Math.max(0, (-.5 * nx - .55 * ny + .67) / dl)) * (.965 + SIATKA[(x * 7 + y * 131 + seed * 977) & 65535] * .07);
      d[i * 4] = rgb[0] * s; d[i * 4 + 1] = rgb[1] * s; d[i * 4 + 2] = rgb[2] * s; d[i * 4 + 3] = 255;
    }
    x2.putImageData(im, 0, 0);
    return c;
  }
  const mipy = (c) => { const m = [c]; while (m.length < 6) { const p = m.at(-1), n = plotno(p.width / 2, p.height / 2), x = n.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(p, 0, 0, n.width, n.height); m.push(n); } return m; };

  let klucz = "", faktury;   // faktury liczymy raz na wzór, kolor i wysokość
  function przygotuj({ wzor, kolor, plyty }) {
    if (klucz === wzor + kolor + plyty) return faktury;
    klucz = wzor + kolor + plyty;
    const rgb = KOLORY[kolor], p = [1, 2, 3, 4, 5].map((s) => plyta(wzor, rgb, s * 13)), g = PPM / 2;
    const przesla = [0, 1, 2].map((v) => {
      const H = plyty * g, c = plotno(2 * PPM, H), x = c.getContext("2d");
      for (let i = 0; i < plyty; i++) x.drawImage(p[(i * 2 + v * 3) % 5], 0, H - (i + 1) * g);   // od dołu; połówka wystaje w górę i jest ucięta
      const cien = (x0, x1, a) => { const q = x.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, `rgba(20,22,24,${a})`); q.addColorStop(1, "rgba(20,22,24,0)"); x.fillStyle = q; x.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0), H); };
      cien(SLUP / 2 * PPM, SLUP / 2 * PPM + 34, .62); cien(2 * PPM - SLUP / 2 * PPM, 2 * PPM - SLUP / 2 * PPM - 12, .35);   // cień słupka na płycie
      const q = x.createLinearGradient(0, H, 0, H - PPM * .7); q.addColorStop(0, "rgba(52,46,32,.34)"); q.addColorStop(1, "rgba(52,46,32,0)"); x.fillStyle = q; x.fillRect(0, 0, 2 * PPM, H);
      return mipy(c);
    });
    return faktury = { rgb, przesla, slup: mipy(plyta("gladka", rgb.map((k) => k * .97), 5, Math.round(SLUP * PPM), Math.round((plyty / 2 + .06) * PPM))) };
  }

  /* ---------- Trawnik ---------- */
  let trawa;
  function trawnik() {
    if (trawa) return trawa;
    const c = plotno(512, 512), x = c.getContext("2d"), r = los(3), t = [[92, 124, 58], [108, 140, 66], [76, 108, 48], [126, 152, 78], [98, 128, 54], [140, 158, 92]];
    x.fillStyle = "#64853f"; x.fillRect(0, 0, 512, 512); x.lineWidth = 1.6;
    for (let i = 0; i < 9000; i++) { const a = r() * 512, b = r() * 512, d = 5 + r() * 9, s = (r() - .5) * 7; x.strokeStyle = kol(t[r() * 6 | 0], .82 + r() * .3); for (const [p, q] of [[0, 0], [a < 12 ? 512 : a > 500 ? -512 : 0, b < 16 ? 512 : 0]]) { x.beginPath(); x.moveTo(a + p, b + q); x.lineTo(a + p + s, b + q - d); x.stroke(); } }
    return trawa = mipy(c);
  }

  /* ---------- Scena ---------- */
  function rysuj(cv, S, K) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
    if (!W || !H) return;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext("2d"), f = K.f * W, hz = K.hz * H, si = Math.sin(K.kat), co = Math.cos(K.kat), { cx, d } = K, T = przygotuj(S);
    const { L, h } = S, x0 = lewa(S);
    const gleb = (x, z) => (x - cx) * si + (z + d) * co, bok = (x, z) => (x - cx) * co - (z + d) * si;
    const P = (x, y, z) => { const q = gleb(x, z); return [W / 2 + f * bok(x, z) / q, hz - f * (y - OKO) / q]; };
    const BLISKO = .25;
    const wiel = (pkt, fill, ctx = g, sk = 1) => {   // wielokąt w świecie, przycięty tuż przed kamerą
      const out = [];
      pkt.forEach((a, i) => { const b = pkt[(i + 1) % pkt.length], qa = gleb(a[0], a[2]) - BLISKO, qb = gleb(b[0], b[2]) - BLISKO;
        if (qa >= 0) out.push(a);
        if (qa * qb < 0) { const t = qa / (qa - qb); out.push(a.map((v, k) => v + (b[k] - v) * t)); } });
      if (out.length < 3) return;
      ctx.beginPath(); out.forEach((p, i) => { const [x, y] = P(...p); ctx[i ? "lineTo" : "moveTo"](x * sk, y * sk); }); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    };
    const zakres = (a, b, z) => { const t = (x) => gleb(x, z) > BLISKO ? P(x, 0, z)[0] : -1; return [Math.max(0, Math.floor(t(a))), Math.min(W, Math.ceil(t(b)))]; };
    const mgla = (q) => Math.max(0, Math.min(.62, (q - 14) / 130));

    // niebo
    let q = g.createLinearGradient(0, 0, 0, hz); q.addColorStop(0, "#9fc3dc"); q.addColorStop(.62, "#cfe0e8"); q.addColorStop(1, "#edf0ea"); g.fillStyle = q; g.fillRect(0, 0, W, hz + 2);
    // trawnik: każdy wiersz ekranu ma stałą głębokość
    const tr = trawnik(), sx = -cx * co + d * si, sz = cx * si - d * co;
    for (let y = Math.ceil(hz) + 1; y < H; y += 1) {
      const gl = f * OKO / (y - hz), sk = f / gl / 170, m = Math.max(0, Math.min(5, Math.round(-Math.log2(sk)))), t = tr[m], w = t.width, kk = sk * 2 ** m, v = ((gl - sz) * 170 / 2 ** m % w + w) % w | 0;
      if (gl > 45) { g.fillStyle = "#93a876"; g.fillRect(0, y, W, 1); continue; }
      for (let x = W / 2 - ((-sx * 170 / 2 ** m % w + w) % w) * kk - Math.ceil(W / 2 / (w * kk)) * w * kk; x < W; x += w * kk) g.drawImage(t, 0, v, w, 1, x, y, w * kk + 1, 1);
      if (gl > 12) { g.fillStyle = `rgba(176,190,150,${Math.min(.75, (gl - 12) / 45)})`; g.fillRect(0, y, W, 1); }
    }
    // tło poza ostrością: małe płótno rozciągnięte na całość
    const sk = 1 / (4.4 * dpr), tl = plotno(W * sk, H * sk), t = tl.getContext("2d"), r = los(21);
    for (let i = 0; i < 26; i++) { const kat = -.4 + (i / 3 | 0) * .24 + r() * .14, [px] = [W / 2 + f * Math.tan(Math.max(-1.3, Math.min(1.3, kat - K.kat)))], y = hz * (.2 + r() * .06 + (i / 3 | 0) % 3 * .17), w = W * (.05 + r() * .09); t.fillStyle = "rgba(255,255,255,.2)"; for (let k = 0; k < 5; k++) { t.beginPath(); t.ellipse((px + (k - 2) * w * .5) * sk, y * sk, w * (.6 - Math.abs(k - 2) * .13) * sk, hz * (.035 - Math.abs(k - 2) * .009) * sk, 0, 0, 7); t.fill(); } }
    const drzewa = []; for (let i = 0; i < 74; i++) drzewa.push([-70 + i * 3.6 + r() * 3, 27 + r() * 22, 3 + r() * 5.5, r()]);
    drzewa.sort((a, b) => b[1] - a[1]);
    for (const [x, z, w, k] of drzewa) { const gl = gleb(x, z); if (gl < 6) continue; const [px, py] = P(x, 0, z), s = f / gl, c = [[104, 128, 92], [122, 142, 98], [90, 118, 88], [136, 148, 104]][k * 4 | 0], b = Math.min(.55, gl / 150);
      for (let i = 0; i < 60; i++) { const a = r() * 6.28, o = Math.sqrt(r()) * w * .42, j = .72 + i * .006 + Math.sin(a) * .1; t.fillStyle = kol(c.map((v) => v * j * (1 - b) + 205 * b), 1, .62); t.beginPath(); t.arc((px + Math.cos(a) * o * s - i * w * .003 * s) * sk, (py - (w * .56 + Math.sin(a) * o * 1.05) * s) * sk, Math.max(.7, w * (.17 - i * .0014) * s * sk), 0, 7); t.fill(); } }
    wiel([[20, 0, 19], [22.2, 0, 22], [22.2, 0, 27], [10, 0, 27], [10, 0, 18.6], [20, 0, 18.6]], "rgba(40,52,28,.4)", t, sk);
    { const a = 10, b = 20, c = 19, e = 27, w = 3.1, k = 6.1, m = 23, dach = [92, 84, 80];   // dom w głębi działki
      wiel([[a, 0, c], [a, w, c], [a, k, m], [a, w, e], [a, 0, e]], "#d9d5cc", t, sk); wiel([[a, 0, c], [b, 0, c], [b, w, c], [a, w, c]], "#f0ede6", t, sk);
      for (const [p, s, y0, y1] of [[11.2, 1.6, .9, 2.4], [14.2, 1, 0, 2.3], [16.6, 2.4, .2, 2.4]]) wiel([[p, y0, c], [p + s, y0, c], [p + s, y1, c], [p, y1, c]], "#6f8290", t, sk);
      wiel([[a - .5, w - .25, c - .5], [b + .5, w - .25, c - .5], [b + .5, k, m], [a - .5, k, m]], kol(dach), t, sk); wiel([[17, k - .9, m - 1.2], [17.7, k - .9, m - 1.2], [17.7, k + .45, m - 1.2], [17, k + .45, m - 1.2]], "#c9b8aa", t, sk); }
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; const tp = plotno(tl.width * 2, tl.height * 2), tx = tp.getContext("2d"); tx.imageSmoothingQuality = "high"; tx.drawImage(tl, 0, 0, tp.width, tp.height); g.drawImage(tp, 0, 0, W, H);

    // chodnik od strony ulicy
    const KX = .55, KZ = .75, daleko = cx + 95;   // przesunięcie cienia na metr wysokości
    const pas = (a, b, z0, z1, fill) => wiel([[a, 0, z0], [b, 0, z0], [b, 0, z1], [a, 0, z1]], fill);
    const fugi = (a, b, z0, z1, kx, kz, kr) => { g.strokeStyle = kr; g.lineWidth = Math.max(.6, dpr * .55); g.beginPath();
      const lin = (p, r2) => { if (gleb(...p) < BLISKO || gleb(...r2) < BLISKO) return; const [x, y] = P(p[0], 0, p[1]), [u, v] = P(r2[0], 0, r2[1]); g.moveTo(x, y); g.lineTo(u, v); };
      for (let x = Math.ceil(a / kx) * kx; x <= b; x += kx) if (f * kx * co * (d + z0) / gleb(x, z0) ** 2 > 3) lin([x, z0], [x, z1]);
      for (let z = z0; z <= z1 + .01; z += kz) { let s = a; while (gleb(s, z) < BLISKO && s < b) s += .05; lin([s, z], [b, z]); } g.stroke(); };
    const bliskoX = cx - 12;
    pas(bliskoX, daleko, -3.35, -1.95, "#bcbbb4"); fugi(bliskoX, daleko, -3.35, -1.95, .7, .7, "rgba(70,70,64,.38)");
    pas(bliskoX, daleko, -1.95, -1.87, "#d6d5cf");
    if (S.brama || S.furtka) { const o = otwory(S), a = o.at(-1)[0], b = o[0][1]; pas(a, b, -1.87, 14, "#b1aea6"); fugi(a, b, -1.87, 14, .25, .25, "rgba(66,64,58,.32)"); }

    // cień ogrodzenia na ziemi (za ogrodzeniem, widać go w bramie i za ostatnim słupkiem)
    const SC = "rgba(26,32,22,.42)";
    wiel([[0, 0, 0], [L, 0, 0], [L + h * KX, 0, h * KZ], [h * KX, 0, h * KZ]], SC);
    const cienPudla = (a, b, y0, y1) => wiel([[a + y0 * KX, 0, y0 * KZ], [b + y0 * KX, 0, y0 * KZ], [b + y1 * KX, 0, y1 * KZ], [a + y1 * KX, 0, y1 * KZ]], SC);

    // prostopadłościan: bok od strony kamery, góra (gdy ją widać), przód
    const pudlo = (a, b, y0, y1, z0, z1, rgb, kp = 1) => {
      if (a > cx) wiel([[a, y0, z0], [a, y0, z1], [a, y1, z1], [a, y1, z0]], kol(rgb, 1.16)); else if (b < cx) wiel([[b, y0, z0], [b, y0, z1], [b, y1, z1], [b, y1, z0]], kol(rgb, .5));
      if (y1 < OKO) wiel([[a, y1, z0], [b, y1, z0], [b, y1, z1], [a, y1, z1]], kol(rgb, 1.32));
      wiel([[a, y0, z0], [b, y0, z0], [b, y1, z0], [a, y1, z0]], kol(rgb, kp));
    };
    // pionowa ściana z fakturą w płaszczyźnie z
    const sciana = (a, b, z, y1, wybierz) => {
      const [p, k] = zakres(a, b, z); let bx;
      const wx = (px) => { const s = (px - W / 2) / f, dz = co - s * si; return dz > .002 ? cx + (z + d) / dz * (si + s * co) : 1e6; };
      for (let px = p, x = wx(p); px < k; px++, x = bx) { bx = wx(px + 1); const xs = Math.max(a, Math.min(b - 1e-4, (x + bx) / 2)), gl = gleb(xs, z), s = f / gl, m = Math.max(0, Math.min(5, Math.round(Math.log2(PPM / s)))), [mp, u] = wybierz(xs), tx = mp[m], ppm = PPM / 2 ** m;
        const gora = hz - (y1 - OKO) * s, sw = Math.max(1, Math.min(tx.width, (bx - x) * ppm)); g.drawImage(tx, Math.max(0, Math.min(tx.width - sw, u * ppm - sw / 2)), 0, sw, tx.height, px, gora, 1.4, y1 * s);
        const e = mgla(gl); if (e > .02) { g.fillStyle = `rgba(206,214,206,${e})`; g.fillRect(px, gora, 1, y1 * s); } }
    };

    let slupki = 0;
    if (S.n) {
      const B = T.rgb;
      if (h < OKO) wiel([[0, h, 0], [L, h, 0], [L, h, GRUBOSC], [0, h, GRUBOSC]], kol(B, 1.25));
      sciana(0, L, 0, h, (x) => { const i = Math.floor(x / S.przeslo); return [T.przesla[i * 7 % 3], (x - i * S.przeslo) * 2 / S.przeslo]; });
      // podmurówka
      const pz = -.12, py = .13, a = -.12, b = L + .12, bet = [168, 166, 158];
      wiel([[a, py, pz], [b, py, pz], [b, py, 0], [a, py, 0]], kol(bet, 1.12)); 
      // słupki od najdalszego
      const zp = -.045, hs = h + .06;
      for (let i = S.n; i >= 0; i--) { const x = Math.min(L, i * S.przeslo), l = x - SLUP / 2, p = x + SLUP / 2; slupki++;
        if (gleb(l, zp) < BLISKO) continue;
        const e = 1 - mgla(gleb(x, 0)) * .3;
        if (l > cx) wiel([[l, py, zp], [l, py, 0], [l, hs, 0], [l, hs, zp]], kol(B, 1.14 * e)); else if (p < cx) wiel([[p, py, zp], [p, py, .09], [p, hs, .09], [p, hs, zp]], kol(B, .55));
        if (f / gleb(x, 0) * SLUP > 1.5) sciana(l, p, zp, hs, (u) => [T.slup, u - l]); else wiel([[l, py, zp], [p, py, zp], [p, hs, zp], [l, hs, zp]], kol(B, .9));
        const c = .025, y1 = hs + .035, y2 = y1 + .05, zs = .02;   // daszek
        pudlo(l - c, p + c, hs, y1, zp - c, .1, B, .98);
        wiel([[l - c, y1, zp - c], [p + c, y1, zp - c], [x, y2, zs]], kol(B, 1.2)); if (l > cx) wiel([[l - c, y1, zp - c], [l - c, y1, .1], [x, y2, zs]], kol(B, 1.3));
        wiel([[l - .02, py - .001, zp - .02], [p + .02, py - .001, zp - .02], [p + .09, py - .001, 0], [l, py - .001, 0]], "rgba(20,20,18,.35)"); }
      wiel([[a, 0, pz], [b, 0, pz], [b, py, pz], [a, py, pz]], kol(bet, .84)); if (b < cx) wiel([[b, 0, pz], [b, 0, .1], [b, py, .1], [b, py, pz]], kol(bet, .5)); if (a > cx) wiel([[a, 0, pz], [a, 0, .1], [a, py, .1], [a, py, pz]], kol(bet, 1.05));
      // cień przy podmurówce i kępki trawy
      for (const [z, o] of [[-.2, .3], [-.34, .16], [-.55, .1]]) wiel([[a, .001, z], [b, .001, z], [b, .001, pz], [a, .001, pz]], `rgba(24,32,14,${o})`);
      const rt = los(77), kk = ["#5b7a37", "#6f9143", "#4c692e", "#83a052"];
      for (let i = 0; i < 1500; i++) { const x = -.1 + (L + .2) * (rt() ** (L > 12 ? 2.2 : 1)), z = pz - rt() * .07, gl = gleb(x, z), s = f / gl; const w = .04 + rt() * .09, dx = (rt() - .5) * .07, k = rt() * 4 | 0; if (gl < BLISKO || s < 14) continue; const [px, y] = P(x, 0, z); g.strokeStyle = kk[k]; g.lineWidth = Math.max(.7, s * .006); g.beginPath(); g.moveTo(px, y + 1); g.quadraticCurveTo(px, y - w * s * .6, px + dx * s, y - w * s); g.stroke(); }
    }

    // brama i furtka na własnych słupkach stalowych
    if (S.brama || S.furtka) {
      const sl = [], hb = h + .02, C = STALOWY, ramy = [];
      for (const [a, b, typ] of otwory(S)) { sl.push(a - STAL / 2, b + STAL / 2); if (typ === "brama") { const m = (a + b) / 2; ramy.push([a + .02, m - .008], [m + .008, b - .02]); } else ramy.push([a + .02, b - .02]); }
      const czesci = [];
      for (const [a, b] of ramy) { const y0 = .07, y1 = hb - .05, r2 = .055, k = Math.max(3, Math.round((y1 - y0 - 2 * r2) / .135)), s = (y1 - y0 - 2 * r2) / k;
        for (let i = 0; i < k; i++) czesci.push([a + r2, b - r2, y0 + r2 + i * s + .012, y0 + r2 + (i + 1) * s - .012, -.012, .012]);
        czesci.push([a, b, y0, y0 + r2, -.025, .025], [a, b, y1 - r2, y1, -.025, .025], [b - r2, b, y0, y1, -.028, .028], [a, a + r2, y0, y1, -.028, .028]); }
      const slupy = [...new Set(sl.map((v) => +v.toFixed(3)))].sort((p, q2) => q2 - p);
      for (const [a, b, y0, y1] of czesci) cienPudla(a, b, y0, y1);
      for (const x of slupy) cienPudla(x - STAL / 2, x + STAL / 2, 0, h + .08);
      for (const c of czesci) pudlo(...c, C, .94);
      for (const x of slupy) { pudlo(x - STAL / 2, x + STAL / 2, 0, h + .08, -.05, .05, C, 1.02); wiel([[x - .1, .001, -.16], [x + .1, .001, -.16], [x + .06, .001, -.05], [x - .06, .001, -.05]], "rgba(20,24,16,.35)"); }
      for (const [a, b, typ] of otwory(S)) { const x = typ === "brama" ? (a + b) / 2 + .04 : b - .09, y = Math.min(1.05, h * .55); pudlo(x - .012, x + .03, y - .09, y + .09, -.05, -.028, [200, 203, 204]); pudlo(typ === "brama" ? x : x - .12, typ === "brama" ? x + .13 : x + .02, y - .012, y + .012, -.075, -.05, [214, 217, 218]); }
    }

    // światło: ciepły poblask z lewej, przyciemnione rogi
    q = g.createRadialGradient(W * .12, hz * .2, 0, W * .12, hz * .2, W * .9); q.addColorStop(0, "rgba(255,240,205,.34)"); q.addColorStop(1, "rgba(255,240,205,0)"); g.fillStyle = q; g.fillRect(0, 0, W, H);
    q = g.createLinearGradient(0, H * .72, 0, H); q.addColorStop(0, "rgba(16,24,12,0)"); q.addColorStop(1, "rgba(16,24,12,.3)"); g.fillStyle = q; g.fillRect(0, H * .72, W, H * .28);

    // wymiary
    if (S.n) {
      const z = -.62, linia = (p, k) => { const [x, y] = P(...p), [u, v] = P(...k); g.moveTo(x, y); g.lineTo(u, v); };
      const napis = (txt, x, y) => { g.font = `600 ${(W / dpr < 500 ? 12 : 14) * dpr}px "Hanken Grotesk",sans-serif`; const w = g.measureText(txt).width + 16 * dpr, k = (W / dpr < 500 ? 22 : 26) * dpr; x = Math.max(w / 2 + 6 * dpr, Math.min(W - w / 2 - 6 * dpr, x)); g.fillStyle = "#1b211d"; g.beginPath(); g.roundRect(x - w / 2, y - k / 2, w, k, 5 * dpr); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, x, y + dpr); };
      let a = 0; while (gleb(a, z) < 1 && a < L) a += .1;
      g.strokeStyle = "#fff"; g.lineWidth = 1.6 * dpr; g.lineCap = "round"; g.beginPath();
      linia([a, 0, z], [L, 0, z]); linia([0, 0, z - .16], [0, 0, z + .16]); linia([L, 0, z - .16], [L, 0, z + .16]);
      const xh = x0 - .32; linia([xh, 0, 0], [xh, h, 0]); linia([xh - .08, 0, 0], [xh + .08, 0, 0]); linia([xh - .08, h, 0], [xh + .08, h, 0]); g.stroke();
      const [p1] = P(a, 0, z), [p2] = P(L, 0, z), sr = (p1 + p2) / 2 - W / 2, dz = co - sr / f * si, xs = cx + (z + d) / dz * (si + sr / f * co), [lx, ly] = P(xs, 0, z);
      napis(S.opisL, lx, ly); const [vx, vy] = P(xh, h / 2, 0); napis(S.opisH, vx, vy);
    }
    cv.dataset.slupki = slupki;
  }

  const lewa = (S) => { const o = otwory(S); return o.length ? o.at(-1)[0] - STAL : -SLUP / 2; };
  /* Otwory na lewo od pierwszego słupka betonowego: brama, dalej furtka; każdy między słupkami stalowymi. */
  function otwory(S) { const o = []; let x = -SLUP / 2 - .03 - STAL; if (S.brama) { o.push([x - BRAMA, x, "brama"]); x -= BRAMA + STAL; } if (S.furtka) o.push([x - FURTKA, x, "furtka"]); return o; }

  /* Kamera: blisko lewego końca, patrzy wzdłuż ogrodzenia tak, żeby zmieścił się i początek, i koniec. */
  function kadr(cv, S) {
    const pion = cv.clientHeight / cv.clientWidth, f = pion > .75 ? 1.12 : 1.02, hz = pion > .75 ? .5 : .46, x0 = lewa(S) - .75, x1 = Math.max(1, S.L) + .6, pole = 2 * Math.atan(.5 / f) * .985, sr = (x0 + x1) / 2;
    const min = Math.max(OKO * f / ((1 - hz) * pion * .84), (S.h + .3 - OKO) * f / (hz * pion * .62));
    let cx, d, a, b;
    for (d = 3.2; d < 60; d += .1) {
      const kat = (c) => (a = Math.atan((x0 - c) / d), b = Math.atan((x1 - c) / d), b - a);
      cx = sr - Math.min(1.6, (x1 - x0) * .3);
      if (kat(cx) > pole) { let lo = x0 - 4000, hi = cx; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; kat(m) > pole ? hi = m : lo = m; } cx = lo; }
      kat(cx); const k = (a + b) / 2;
      if (Math.min((x0 - cx) * Math.sin(k) + d * Math.cos(k), (x1 - cx) * Math.sin(k) + d * Math.cos(k)) >= min) return { cx, d, kat: k, f, hz };
    }
    return { cx, d, kat: (a + b) / 2, f, hz };
  }

  const spokojnie = matchMedia("(prefers-reduced-motion: reduce)");
  function start(cv) {
    let S, K, ruch = 0;
    const klatka = () => rysuj(cv, S, K);
    new ResizeObserver(() => { if (S && cv.clientWidth) { cancelAnimationFrame(ruch); K = kadr(cv, S); klatka(); } }).observe(cv);
    document.fonts?.ready.then(() => S && klatka());
    return (stan) => {   // kamera płynnie dojeżdża do nowego kadru; kolejna zmiana rusza z miejsca, w którym jest
      S = stan; const z = K, cel = kadr(cv, S), t0 = performance.now(); cancelAnimationFrame(ruch);
      if (!z || spokojnie.matches || document.hidden) { K = cel; ruch = requestAnimationFrame(klatka); return; }
      const krok = (t) => { const p = Math.max(0, Math.min(1, (t - t0) / 260)), e = 1 - (1 - p) ** 3; K = Object.fromEntries(Object.keys(cel).map((k) => [k, z[k] + (cel[k] - z[k]) * e])); klatka(); if (p < 1) ruch = requestAnimationFrame(krok); };
      ruch = requestAnimationFrame(krok);
    };
  }
  /* Próbka do przycisku wyboru wzoru */
  function probka(cv, wzor, kolor) { const p = plyta(wzor, KOLORY[kolor], 26), x = cv.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(p, 0, 0, 256, 128, 0, 0, cv.width, cv.height); }
  return { start, probka, KOLORY };
})();
