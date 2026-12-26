// Czysta logika panelu: daty, kwoty (grosze), parsery wyciągów CSV i MT940, import z kontrolą salda,
// dopasowanie płatności do transakcji (żeby nie liczyć dwa razy) i prognoza dzienna/tygodniowa.

// shortcut: stała data demonstracyjna pasująca do przykładowych wyciągów; w wersji produkcyjnej bieżąca data
export const DZIS = '2026-12-10';
export const TYGODNIE = 13;
export const OKNO_DNI = 14; // ile dni różnicy między planem a przelewem dopuszczamy przy dopasowaniu

// ---------- daty (ISO 'RRRR-MM-DD', liczone w UTC, bez kłopotów z czasem letnim) ----------
export const t = d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
export const iso = ms => new Date(ms).toISOString().slice(0, 10);
export const plusDni = (d, n) => iso(t(d) + n * 864e5);
export const roznicaDni = (a, b) => Math.round((t(a) - t(b)) / 864e5);
export const poniedzialek = d => plusDni(d, -((new Date(t(d)).getUTCDay() + 6) % 7));
export function plusMiesiace(d, n, dzien) {
  const y = +d.slice(0, 4), m = +d.slice(5, 7) - 1 + n;
  const ostatni = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return iso(Date.UTC(y, m, Math.min(dzien, ostatni)));
}
export function data(s) {
  s = String(s).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  throw new Error('Nieznany format daty: ' + s);
}

// ---------- kwoty ----------
export function grosze(s) {
  let x = String(s).replace(/[\s ]|zł|PLN/gi, '');
  if (/^[+-]?[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/.test(x)) x = x.replace(/\./g, ''); // 150.000 to tysiące, 150.00 to grosze
  x = x.replace(',', '.');
  if (!/^[+-]?(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(x)) throw new Error(`Nieprawidłowa kwota: ${s}. Wpisz np. 12 500 albo 12 500,00.`);
  return Math.round(Number(x) * 100);
}
const suma = a => a.reduce((s, o) => s + o.kwota, 0);
const norm = s => String(s || '').toUpperCase().replace(/[\s\-_/.]/g, '');
const cyfry = s => String(s || '').replace(/\D/g, '').slice(-26);

// ---------- parser CSV (separator ; lub , – kolumny rozpoznawane po nagłówkach) ----------
function wiersze(tekst, sep) {
  const out = []; let w = [], pole = '', cudz = false;
  for (let i = 0; i < tekst.length; i++) {
    const c = tekst[i];
    if (cudz) {
      if (c === '"' && tekst[i + 1] === '"') { pole += '"'; i++; }
      else if (c === '"') cudz = false;
      else pole += c;
    } else if (c === '"') cudz = true;
    else if (c === sep) { w.push(pole); pole = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && tekst[i + 1] === '\n') i++;
      w.push(pole); out.push(w); w = []; pole = '';
    } else pole += c;
  }
  if (pole || w.length) { w.push(pole); out.push(w); }
  return out.filter(r => r.some(p => p.trim()));
}

export function parsujCSV(tekst) {
  tekst = tekst.replace(/^﻿/, '');
  const pierwsza = tekst.split(/\r?\n/).find(l => /kwota/i.test(l)) || '';
  const sep = (pierwsza.match(/;/g) || []).length >= (pierwsza.match(/,/g) || []).length ? ';' : ',';
  const r = wiersze(tekst, sep);
  const h = r.findIndex(w => w.some(p => /^\s*kwota/i.test(p)));
  if (h < 0) throw new Error('Nie znaleziono kolumny „Kwota” w pliku CSV.');
  const nag = r[h].map(p => p.trim().toLowerCase());
  const kol = re => nag.findIndex(p => re.test(p));
  const k = {
    data: kol(/^data (operacji|transakcji|księgowania)|^data$/), kwota: kol(/^kwota/),
    kontr: kol(/kontrahent|nadawca|odbiorca|nazwa/), tytul: kol(/tytu|opis/), saldo: kol(/^saldo/),
  };
  if (k.data < 0) throw new Error('Nie znaleziono kolumny z datą operacji.');
  const rachunek = (r.slice(0, h).flat().join(' ').match(/PL\s?\d{2}(?:\s?\d{4}){6}/) || [''])[0];
  const operacje = r.slice(h + 1).map((w, i) => {
    try {
      return { data: data(w[k.data]), kwota: grosze(w[k.kwota]), kontrahent: (w[k.kontr] || '').trim(),
        tytul: (w[k.tytul] || '').trim(), saldo: k.saldo >= 0 && w[k.saldo] ? grosze(w[k.saldo]) : null };
    } catch (e) { throw new Error(`Wiersz ${h + i + 2}: ${e.message}`); }
  });
  if (!operacje.length) throw new Error('Plik nie zawiera operacji.');
  // banki eksportują raz od najstarszych, raz od najnowszych – saldo końcowe bierzemy z najnowszego wiersza
  const najnowszy = operacje[0].data > operacje[operacje.length - 1].data ? operacje[0] : operacje[operacje.length - 1];
  return { format: 'CSV', rachunek, operacje, saldoKoncowe: najnowszy.saldo };
}

// ---------- parser MT940 ----------
export function parsujMT940(tekst) {
  const pola = [];
  for (const l of tekst.replace(/\r/g, '').split('\n')) {
    const m = l.match(/^:(\d{2}[A-Z]?):(.*)$/);
    if (m) pola.push([m[1], m[2]]);
    else if (pola.length && l.trim() && l.trim() !== '-') pola[pola.length - 1][1] += '\n' + l;
  }
  const saldo = v => { const m = v.match(/^([CD])(\d{6})[A-Z]{3}([\d,]+)/); return m ? (m[1] === 'D' ? -1 : 1) * grosze(m[3]) : null; };
  let rachunek = '', saldoKoncowe = null; const operacje = [];
  for (const [tag, v] of pola) {
    if (tag === '25') rachunek = v.replace(/^\//, '').trim();
    else if (tag === '62F' || tag === '62M') saldoKoncowe = saldo(v);
    else if (tag === '61') {
      const m = v.match(/^(\d{2})(\d{2})(\d{2})(\d{4})?(R?[DC])[A-Z]?([\d,]+)/);
      if (!m) throw new Error('Nieczytelna linia :61: ' + v.slice(0, 30));
      const znak = m[5] === 'D' || m[5] === 'RC' ? -1 : 1;
      operacje.push({ data: `20${m[1]}-${m[2]}-${m[3]}`, kwota: znak * grosze(m[6]), kontrahent: '', tytul: '' });
    } else if (tag === '86' && operacje.length) {
      const o = operacje[operacje.length - 1], tx = v.replace(/\n/g, '');
      if (tx.includes('~')) {
        const p = {}; for (const c of tx.split('~').slice(1)) p[c.slice(0, 2)] = (p[c.slice(0, 2)] || '') + c.slice(2);
        o.tytul = ['20', '21', '22', '23', '24', '25'].map(c => p[c] || '').join('').trim();
        // pola ~32/~33 (i ~27–~29) to jedna nazwa pocięta na kawałki – sklejamy bez spacji
        o.kontrahent = [['27', '28', '29'], ['32', '33']].map(g => g.map(c => p[c] || '').join('')).join(' ').trim();
      } else o.tytul = tx.trim();
    }
  }
  if (!operacje.length) throw new Error('Wyciąg MT940 nie zawiera operacji (:61:).');
  return { format: 'MT940', rachunek, operacje, saldoKoncowe };
}

export const parsuj = tekst => /^\s*:20:|\n:61:/.test(tekst) ? parsujMT940(tekst) : parsujCSV(tekst);
export const kontoDlaRachunku = (konta, rachunek) => konta.find(k => rachunek && cyfry(k.nr) === cyfry(rachunek));

// ---------- pozycje planowane: ręczne wpisy + raty z rejestru zobowiązań ----------
export function raty(z, od) {
  const out = [];
  for (let n = 1; n <= z.liczbaRat; n++) {
    const d = plusMiesiace(z.pierwsza, n - 1, z.dzien);
    if (d >= od) out.push({ id: `R:${z.id}:${n}`, data: d, kwota: -z.rata, konto: z.konto, zrodlo: 'rata',
      zob: z.id, nr: n, opis: `${z.nazwa} – rata ${n}/${z.liczbaRat}`, kontrahent: z.wierzyciel, klucz: z.umowa });
  }
  return out;
}
export const planowane = s => [
  ...s.operacje.filter(o => o.status === 'planowana'),
  ...s.zobowiazania.flatMap(z => raty(z, s.ewidencjaOd)),
];

// ---------- dopasowanie transakcji bankowej do płatności planowanej ----------
// Zgodna kwota, rachunek i termin to za mało: sam łączy się tylko przelew z numerem umowy/faktury albo od tego kontrahenta.
// Resztę zwraca propozycje() i decyduje użytkownik.
const slowa = s => ` ${String(s || '').toUpperCase().replace(/Ł/g, 'L').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^A-Z0-9]+/g, ' ').trim()} `;
const zawiera = (tekst, fraza) => slowa(fraza).trim() !== '' && slowa(tekst).includes(slowa(fraza));
// numery dokumentów w tekście; „PL/DE”, „rata 36/48” i „12/2026” nimi nie są
const numery = s => (String(s || '').match(/[\p{L}\d]+(?:\/[\p{L}\d]+)+/gu) || []).filter(x => /\d/.test(x) && !/^\d+\/\d+$/.test(x));
const pasuje = (o, p) => p.konto === o.konto && p.kwota === o.kwota && Math.abs(roznicaDni(o.data, p.data)) <= OKNO_DNI && !o.odrzucone?.includes(p.id);
const najblizsza = (o, lista) => lista.sort((a, b) => Math.abs(roznicaDni(o.data, a.data)) - Math.abs(roznicaDni(o.data, b.data)))[0];
function pewna(o, kand) {
  const nr = p => p.klucz ? [p.klucz] : numery(p.opis);
  const poNumerze = kand.filter(p => nr(p).some(n => zawiera(o.tytul, n)));
  if (poNumerze.length) return najblizsza(o, poNumerze);
  // ten sam kontrahent, ale w tytule inny numer dokumentu – to inna płatność
  const poNazwie = kand.filter(p => zawiera(`${o.kontrahent} ${o.tytul}`, p.kontrahent) && !(nr(p).length && numery(o.tytul).length));
  return poNazwie.length === 1 ? poNazwie[0] : null;
}
const wolne = s => {
  const zajete = new Set(s.operacje.map(o => o.powiazanie).filter(Boolean));
  return planowane(s).filter(p => !zajete.has(p.id));
};

// Przelewy, które zgadzają się z planem tylko kwotą, rachunkiem i terminem: [[przelew, pozycja planu]]
export function propozycje(s) {
  const plan = wolne(s), out = [];
  for (const o of s.operacje) {
    if (o.status !== 'wykonana' || o.powiazanie) continue;
    const p = najblizsza(o, plan.filter(x => pasuje(o, x)));
    if (p) { out.push([o, p]); plan.splice(plan.indexOf(p), 1); }
  }
  return out;
}

export function dopasuj(s) {
  const plan = planowane(s), ids = new Set(plan.map(p => p.id));
  for (const o of s.operacje) if (o.powiazanie && !ids.has(o.powiazanie)) delete o.powiazanie; // usunięta umowa/wpis
  const zajete = new Set(s.operacje.map(o => o.powiazanie).filter(Boolean));
  const nowe = [];
  const wyk = s.operacje.filter(o => o.status === 'wykonana' && !o.powiazanie).sort((a, b) => a.data.localeCompare(b.data));
  for (const o of wyk) {
    const p = pewna(o, plan.filter(x => !zajete.has(x.id) && pasuje(o, x)));
    if (p) { o.powiazanie = p.id; zajete.add(p.id); nowe.push([o, p]); }
  }
  return nowe;
}

// ---------- import wyciągu z kontrolą duplikatów i salda ----------
let licznik = 0;
export const noweId = p => `${p}${Date.now().toString(36)}${(licznik++).toString(36)}`;
export const saldoKonta = (s, kontoId) =>
  s.konta.find(k => k.id === kontoId).saldoOtwarcia + suma(s.operacje.filter(o => o.status === 'wykonana' && o.konto === kontoId));

export function importuj(s, wynik, kontoId, plik = '') {
  const ile = {}, klucze = new Set(s.operacje.filter(o => o.klucz).map(o => o.klucz));
  let dodane = 0, duplikaty = 0;
  for (const op of wynik.operacje) {
    const baza = [kontoId, op.data, op.kwota, norm(op.tytul)].join('|');
    ile[baza] = (ile[baza] || 0) + 1; // dwie identyczne operacje tego samego dnia to dwie różne operacje
    const klucz = `${baza}#${ile[baza]}`;
    if (klucze.has(klucz)) { duplikaty++; continue; }
    s.operacje.push({ id: noweId('W'), status: 'wykonana', zrodlo: 'import', plik, klucz, konto: kontoId,
      data: op.data, kwota: op.kwota, kontrahent: op.kontrahent, tytul: op.tytul });
    dodane++;
  }
  const nowePowiazania = dopasuj(s);
  const saldoApp = saldoKonta(s, kontoId);
  const konto = s.konta.find(k => k.id === kontoId);
  const ostatnia = wynik.operacje.reduce((m, o) => o.data > m ? o.data : m, '');
  konto.wyciag = { data: ostatnia, plik, saldo: wynik.saldoKoncowe, zgodne: wynik.saldoKoncowe == null ? null : wynik.saldoKoncowe === saldoApp };
  return { dodane, duplikaty, saldoApp, saldoWyciag: wynik.saldoKoncowe, zgodne: konto.wyciag.zgodne, nowePowiazania };
}

// ---------- prognoza ----------
// Okno: tydzień zamknięty + bieżący + 12 kolejnych (13 tygodni od dziś). Saldo dnia d:
//  przed dziś – historia z wyciągów; od dziś – saldo dziś + otwarte pozycje planowane.
//  Zaległa płatność liczy się na dziś, zaległy wpływ nie liczy się wcale (zalegleWplywy), bo nie wiadomo, kiedy przyjdzie.
// Pozycja planowana powiązana z transakcją jest już w saldzie, więc w prognozie jej nie ma.
export function prognoza(s, { bezPowiazan = false } = {}) {
  const dzis = DZIS, start = plusDni(poniedzialek(dzis), -7), koniec = plusDni(poniedzialek(dzis), TYGODNIE * 7 - 1);
  const wyk = s.operacje.filter(o => o.status === 'wykonana');
  const powiazane = new Set(wyk.map(o => o.powiazanie).filter(Boolean));
  const plan = planowane(s);
  const zalegleWplywy = plan.filter(p => !powiazane.has(p.id) && p.kwota > 0 && p.data < dzis).map(p => ({ ...p, zalegla: true, efekt: p.data }));
  const pominiete = new Set(zalegleWplywy.map(p => p.id));
  const otwarte = plan.filter(p => (bezPowiazan || !powiazane.has(p.id)) && !pominiete.has(p.id))
    .map(p => ({ ...p, zalegla: p.data < dzis, efekt: p.data < dzis ? dzis : p.data }))
    .filter(p => p.efekt <= koniec);
  const otwarcie = s.konta.reduce((a, k) => a + k.saldoOtwarcia, 0);
  const saldoDzis = otwarcie + suma(wyk);
  const dni = [];
  for (let d = start; d <= koniec; d = plusDni(d, 1)) {
    const saldo = d < dzis ? otwarcie + suma(wyk.filter(o => o.data <= d))
      : saldoDzis + suma(otwarte.filter(p => p.efekt <= d));
    dni.push({ data: d, saldo, wykonane: wyk.filter(o => o.data === d), planowane: otwarte.filter(p => p.efekt === d) });
  }
  const tygodnie = [];
  for (let i = 0; i < dni.length; i += 7) {
    const od = dni[i].data, doD = dni[i + 6].data, w = d => d >= od && d <= doD;
    const pl = plan.filter(p => w(p.data)), wy = wyk.filter(o => w(o.data)), ot = otwarte.filter(p => w(p.efekt));
    tygodnie.push({
      od, do: doD, stan: doD < dzis ? 'zamkniety' : od <= dzis ? 'biezacy' : 'przyszly',
      planWplywy: suma(pl.filter(p => p.kwota > 0)), planWydatki: suma(pl.filter(p => p.kwota < 0)),
      wykWplywy: suma(wy.filter(o => o.kwota > 0)), wykWydatki: suma(wy.filter(o => o.kwota < 0)),
      otwWplywy: suma(ot.filter(p => p.kwota > 0)), otwWydatki: suma(ot.filter(p => p.kwota < 0)),
      zalegle: ot.filter(p => p.zalegla).length, saldo: dni[i + 6].saldo,
    });
  }
  const przyszle = dni.filter(d => d.data >= dzis);
  const min = przyszle.reduce((m, d) => d.saldo < m.saldo ? d : m, przyszle[0]);
  const ponizej = przyszle.find(d => d.saldo < s.prog);
  return { dzis, start, koniec, saldoDzis, dni, tygodnie, otwarte, zalegleWplywy, sumaZaleglych: suma(zalegleWplywy), min, ponizej, saldoKoniec: dni[dni.length - 1].saldo };
}

// ---------- eksport CSV (Excel: średnik, przecinek dziesiętny, BOM) ----------
export const kwotaCSV = g => (g / 100).toFixed(2).replace('.', ',');
export const csv = wiersze => '﻿' + wiersze.map(w => w.map(p => {
  const x = String(p ?? ''); return /[;"\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;
}).join(';')).join('\r\n');
