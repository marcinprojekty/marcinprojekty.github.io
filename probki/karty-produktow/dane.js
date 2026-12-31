// Dane przykładowe i czysta logika (bez DOM) – testowane w dane.test.mjs
export const LANGS = ['pl', 'en', 'de'];

const row = (id, typ, media, mat, q, h, kw, dn1, dn2, pn, tmax, kg, L, H, W, axis, price) =>
  ({ id, typ, media, mat, q, h, kw, rpm: 2900, dn1, dn2, pn, tmax, kg, L, H, W, axis, price, ok: { pl: true, en: true, de: true } });

export function seed() {
  const p = [
    row('NP 32-125', 'poz', 'woda', 'zeliwo', 12.5, 20, 1.5, 50, 32, 10, 110, 32, 465, 252, 240, 112, 2480),
    row('NP 40-160', 'poz', 'woda', 'zeliwo', 25, 32, 4, 65, 40, 10, 110, 58, 560, 292, 265, 132, 3650),
    row('NP 50-160', 'poz', 'grzewcza', 'zeliwo', 50, 32, 7.5, 65, 50, 16, 140, 84, 640, 340, 300, 160, 5120),
    row('NP 65-200', 'poz', 'grzewcza', 'zeliwo', 100, 50, 22, 80, 65, 16, 140, 215, 860, 405, 360, 180, 11900),
    row('NP 80-200', 'poz', 'glikol', 'nierdzewna', 160, 50, 37, 100, 80, 16, 120, 330, 985, 430, 400, 180, 21400),
    row('NV 5-10', 'pion', 'woda', 'nierdzewna', 5, 60, 2.2, 32, 32, 16, 120, 38, 250, 640, 210, 75, 4180),
    row('NV 10-8', 'pion', 'woda', 'nierdzewna', 10, 66, 0.4, 40, 40, 16, 120, null, 280, 760, 230, 80, 5290),
    row('NV 20-6', 'pion', 'glikol', 'nierdzewna', 20, 70, 7.5, 50, 50, 16, 120, 92, 300, 880, 260, 90, 7860),
  ];
  p[6].ok = { pl: false, en: false, de: false };
  p[4].ok.de = false;
  return p;
}

// pola, które można zmieniać w formularzu: [klucz, jednostka, min, max]
export const FIELDS = [
  ['q', 'm³/h', 0.5, 500], ['h', 'm', 1, 300], ['kw', 'kW', 0.1, 200], ['rpm', '1/min', 500, 3600],
  ['dn1', 'DN', 15, 300], ['dn2', 'DN', 15, 300], ['pn', 'bar', 1, 40], ['tmax', '°C', 20, 300],
  ['kg', 'kg', 1, 2000], ['L', 'mm', 200, 2000], ['H', 'mm', 200, 2000], ['price', 'zł', 1, 500000],
];

// moc oddana wodzie w kW: ρ·g·Q·H
export const hydraulic = p => 1000 * 9.81 * (p.q / 3600) * p.h / 1000;

const DN = [15, 20, 25, 32, 40, 50, 65, 80, 100, 125, 150, 200, 250, 300]; // średnice, które naprawdę istnieją

// Zwraca listę błędów: { f: pole, c: kod, v: wartość pomocnicza }
export function check(p) {
  const out = [];
  for (const [f, , min, max] of FIELDS) {
    if (p[f] == null || !Number.isFinite(p[f])) out.push({ f, c: 'brak' });
    else if (p[f] < min || p[f] > max) out.push({ f, c: 'zakres', v: [min, max] });
  }
  const has = f => !out.some(e => e.f === f);
  if (has('q') && has('h') && has('kw')) {
    const need = hydraulic(p) / 0.85; // lepszej sprawności taka pompa nie osiągnie
    if (p.kw < need) out.push({ f: 'kw', c: 'moc', v: need });
  }
  if (has('dn1') && has('dn2') && p.dn2 > p.dn1) out.push({ f: 'dn2', c: 'dn' });
  // proporcje: przyłącza muszą zmieścić się na korpusie, a korpus w wymiarach
  const poz = p.typ === 'poz', minL = Math.ceil(poz ? p.axis * 2.8 : p.W), minH = Math.ceil(p.axis * (poz ? 1.7 : 5));
  if (has('L') && p.L < minL) out.push({ f: 'L', c: 'min', v: minL });
  if (has('L') && !poz && p.L > p.W * 2.5) out.push({ f: 'L', c: 'max', v: Math.floor(p.W * 2.5) });
  if (has('H') && p.H < minH) out.push({ f: 'H', c: 'min', v: minH });
  const room = { dn1: poz ? p.axis * .97 : Math.min(p.axis * .97, p.W * .4), dn2: poz ? p.L * .2 : Math.min(p.axis * .97, p.W * .4) };
  for (const f of ['dn1', 'dn2']) { const max = DN.findLast(d => d <= (room[f] - 47) / .625) || DN[0]; if (has(f) && has('L') && p[f] > max && !out.some(e => e.f === f)) out.push({ f, c: 'duzy', v: max }); }
  return out;
}

export const live = (p, l) => !check(p).length && p.ok[l];

// Uproszczona charakterystyka: parabola przez punkt pracy, H0 = 1,18 H
export const curve = (p, q) => 1.18 * p.h - 0.18 * p.h * (q / p.q) ** 2;
export const Q_MAX = 1.35;
export const covers = (p, q, h) => q >= 0.3 * p.q && q <= Q_MAX * p.q && curve(p, q) >= h;
// najmniejszy silnik, który wystarczy; tylko produkty bez błędów
export function pick(list, q, h, l) { // z językiem: tylko to, co klient naprawdę zobaczy
  return list.filter(p => (l ? live(p, l) : !check(p).length) && covers(p, q, h)).sort((a, b) => a.kw - b.kw || a.price - b.price)[0] || null;
}

const W = {
  media: {
    woda: ['czystej wody', 'clean water', 'sauberes Wasser'],
    grzewcza: ['wody grzewczej', 'heating water', 'Heizungswasser'],
    glikol: ['wody z glikolem', 'water-glycol mixtures', 'Wasser-Glykol-Gemische'],
  },
  mat: {
    zeliwo: ['żeliwa', 'cast iron', 'Grauguss'],
    nierdzewna: ['stali nierdzewnej', 'stainless steel', 'Edelstahl'],
  },
  matName: { zeliwo: ['Żeliwo', 'Cast iron', 'Grauguss'], nierdzewna: ['Stal nierdzewna', 'Stainless steel', 'Edelstahl'] },
  mediaName: { woda: ['Czysta woda', 'Clean water', 'Sauberes Wasser'], grzewcza: ['Woda grzewcza', 'Heating water', 'Heizungswasser'], glikol: ['Woda z glikolem', 'Water-glycol mix', 'Wasser-Glykol-Gemisch'] },
  typName: { poz: ['Pozioma pompa monoblokowa', 'Horizontal close-coupled pump', 'Horizontale Blockpumpe'], pion: ['Pionowa pompa wielostopniowa', 'Vertical multistage pump', 'Vertikale Mehrstufenpumpe'] },
};
export const word = (group, key, l) => W[group][key][LANGS.indexOf(l)];

export const num = (v, l, d) => v == null || !Number.isFinite(v) ? '–'
  : new Intl.NumberFormat({ pl: 'pl-PL', en: 'en-GB', de: 'de-DE' }[l], { maximumFractionDigits: d ?? 2 }).format(v);

// Szkic opisu składany z tabeli; m() oznacza liczby, które pochodzą z danych
export function describe(p, l, m = x => x) {
  const n = (f, d) => m(num(p[f], l, d));
  const med = word('media', p.media, l), mat = word('mat', p.mat, l);
  if (l === 'pl') return [
    `${p.id} to ${word('typName', p.typ, l).toLowerCase()} do ${med}. Przy wydajności ${n('q')} m³/h daje ${n('h')} m wysokości podnoszenia, a napędza ją silnik ${n('kw')} kW.`,
    `Korpus ze ${mat} wytrzymuje ${n('tmax')} °C i ${n('pn')} bar. Króćce DN ${n('dn1')} i DN ${n('dn2')}, masa ${n('kg')} kg.`.replace('ze żeliwa', 'z żeliwa'),
  ];
  if (l === 'de') return [
    `Die ${p.id} ist eine ${p.typ === 'poz' ? 'horizontale Blockpumpe' : 'vertikale Mehrstufenpumpe'} für ${med}. Bei ${n('q')} m³/h erreicht sie eine Förderhöhe von ${n('h')} m, angetrieben von einem Motor mit ${n('kw')} kW.`,
    `Das Gehäuse aus ${mat} ist für ${n('tmax')} °C und ${n('pn')} bar ausgelegt. Anschlüsse DN ${n('dn1')} und DN ${n('dn2')}, Gewicht ${n('kg')} kg.`,
  ];
  return [
    `The ${p.id} is a ${word('typName', p.typ, l).toLowerCase()} for ${med}. At ${n('q')} m³/h it delivers a head of ${n('h')} m, driven by a ${n('kw')} kW motor.`,
    `The ${mat} casing is rated for ${n('tmax')} °C and ${n('pn')} bar. Connections DN ${n('dn1')} and DN ${n('dn2')}, weight ${n('kg')} kg.`,
  ];
}

export function seo(p, l) {
  const t = word('typName', p.typ, l);
  const title = { pl: `${t} ${p.id}, ${num(p.kw, l)} kW | Nurowa`, en: `${p.id} ${t}, ${num(p.kw, l)} kW | Nurowa`, de: `${t} ${p.id}, ${num(p.kw, l)} kW | Nurowa` }[l];
  const desc = {
    pl: `${num(p.q, l)} m³/h przy ${num(p.h, l)} m, do ${num(p.tmax, l)} °C i ${num(p.pn, l)} bar. Wymiary, charakterystyka i karta PDF. Zapytaj o cenę i termin.`,
    en: `${num(p.q, l)} m³/h at ${num(p.h, l)} m, up to ${num(p.tmax, l)} °C and ${num(p.pn, l)} bar. Dimensions, performance curve and PDF data sheet. Ask for price and lead time.`,
    de: `${num(p.q, l)} m³/h bei ${num(p.h, l)} m, bis ${num(p.tmax, l)} °C und ${num(p.pn, l)} bar. Abmessungen, Kennlinie und PDF-Datenblatt. Preis und Lieferzeit anfragen.`,
  }[l];
  return { title, desc, slug: `/${l}/${{ pl: 'pompy', en: 'pumps', de: 'pumpen' }[l]}/${p.id.toLowerCase().replace(/\s+/g, '-')}` };
}

export const RATE = { eur: 4.3, dealer: 0.78 }; // kurs i rabat przykładowe
export function money(pln, l, kind = 'list') {
  const v = kind === 'dealer' ? pln * RATE.dealer : pln;
  return l === 'pl' ? `${num(Math.round(v), l, 0)} zł` : l === 'en' ? `€${num(Math.round(v / RATE.eur), l, 0)}` : `${num(Math.round(v / RATE.eur), l, 0)} €`;
}

export function csv(list) {
  const cell = v => /[";\n]/.test(v = String(v ?? '')) ? `"${v.replace(/"/g, '""')}"` : v;
  const head = ['sku', ...LANGS.flatMap(l => [`name_${l}`, `description_${l}`, `published_${l}`]), 'price_pln', 'casing', 'liquid', ...FIELDS.filter(f => f[0] !== 'price').map(f => f[0])];
  const rows = list.map(p => [p.id, ...LANGS.flatMap(l => [`${word('typName', p.typ, l)} ${p.id}`, describe(p, l).join(' '), live(p, l) ? 1 : 0]), p.price, word('matName', p.mat, 'en'), word('mediaName', p.media, 'en'), ...FIELDS.filter(f => f[0] !== 'price').map(f => p[f[0]])]);
  return '\ufeff' + [head, ...rows].map(r => r.map(cell).join(';')).join('\r\n');
}

/* ---------- zapytania ---------- */
export const REMIND_AFTER = 3, CLOSE_AFTER = 7;
export function seedLeads() {
  const list = seed();
  const s = {
    day: 6, next: 6,
    log: [[6, 'new', 'Mleczarnia Dolna Łąka', 'Ola'], [6, 'quoted', 'Szklarnie Rosa', 'Ola'], [5, 'quoted', 'Ciepłownia Zalesie', 'Ola'], [4, 'quoted', 'Kälte Brandt', 'Tomek']].map(([day, c, co, who]) => ({ day, c, co, who })),
    items: [
      { id: 1, co: 'Mleczarnia Dolna Łąka', land: 'PL', prod: 'NP 40-160', qty: 2, st: 'new', since: 6 },
      { id: 2, co: 'Kälte Brandt', land: 'DE', prod: 'NP 80-200', qty: 1, st: 'quoted', since: 4 },
      { id: 3, co: 'Ciepłownia Zalesie', land: 'PL', prod: 'NP 65-200', qty: 3, st: 'quoted', since: 5 },
      { id: 4, co: 'Harbour Cooling Ltd', land: 'GB', prod: 'NV 20-6', qty: 4, st: 'won', since: 1 },
      { id: 5, co: 'Szklarnie Rosa', land: 'PL', prod: 'NV 5-10', qty: 6, st: 'quoted', since: 6 },
    ],
  };
  for (const i of s.items) if (i.st !== 'new') i.price = list.find(p => p.id === i.prod).price * i.qty;
  return s;
}
export const owner = land => land === 'PL' ? 'Ola' : 'Tomek'; // przykładowi handlowcy: kraj / eksport

export function addLead(s, lead) {
  const l = { id: s.next, st: 'new', since: s.day, ...lead };
  return { ...s, next: s.next + 1, items: [l, ...s.items], log: [{ day: s.day, c: 'new', co: l.co, who: owner(l.land) }, ...s.log] };
}
// price: wartość wyceny zapisana w chwili wysłania, późniejsza zmiana cennika jej nie rusza
export function move(s, id, st, price) {
  const it = s.items.find(i => i.id === id);
  return { ...s, items: s.items.map(i => i.id === id ? { ...i, st, since: s.day, reminded: false, nudged: false, late: false, price: price ?? i.price } : i), log: [{ day: s.day, c: st, co: it.co, who: owner(it.land) }, ...s.log] };
}
export function nudge(s, id) {
  const it = s.items.find(i => i.id === id);
  return { ...s, items: s.items.map(i => i.id === id ? { ...i, reminded: false, nudged: true, since: s.day } : i), log: [{ day: s.day, c: 'nudged', co: it.co, who: owner(it.land) }, ...s.log] };
}
// Mija jeden dzień: automat pilnuje nowych zapytań, po 3 dniach szykuje przypomnienie, po 7 zamyka
export function nextDay(s) {
  const day = s.day + 1, log = [];
  const items = s.items.map(i => {
    const age = day - i.since;
    if (i.st === 'new' && age >= 1 && !i.late) { log.push({ day, c: 'late', co: i.co, who: owner(i.land) }); return { ...i, late: true }; }
    if (i.st !== 'quoted') return i;
    if (age >= CLOSE_AFTER) { log.push({ day, c: 'silent', co: i.co, who: owner(i.land) }); return { ...i, st: 'silent', since: day, reminded: false }; }
    if (age >= REMIND_AFTER && !i.reminded && !i.nudged) { log.push({ day, c: 'remind', co: i.co, who: owner(i.land) }); return { ...i, reminded: true }; }
    return i;
  });
  return { ...s, day, items, log: [...log, ...s.log] };
}
export function followUp(i) {
  const l = { PL: 'pl', DE: 'de' }[i.land] || 'en';
  return { pl: `Dzień dobry, wracam do wyceny na ${i.qty} szt. ${i.prod}. Czy termin albo cena wymagają zmiany?`,
    de: `Guten Tag, ich komme auf unser Angebot über ${i.qty} Stück ${i.prod} zurück. Sollen wir Termin oder Preis anpassen?`,
    en: `Hello, I am following up on our quote for ${i.qty} × ${i.prod}. Would a different date or price help?` }[l];
}
// "7,5" i "7.5" to ułamek; "5.120" (pl, de) i "5,120" (en) to pięć tysięcy
export function parse(v, l) {
  v = String(v ?? '').trim().replace(/\s/g, '');
  if (l === 'en' && /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(v)) v = v.replace(/,/g, '');
  if (l !== 'en' && /^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(v)) v = v.replace(/\./g, '');
  v = v.replace(',', '.');
  return /^\d+(\.\d+)?$/.test(v) ? +v : null;
}
