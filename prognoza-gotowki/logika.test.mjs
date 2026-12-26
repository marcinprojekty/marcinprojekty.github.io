// uruchom: node prognoza-gotowki/logika.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from './logika.js';
import { stanPoczatkowy, ZOBOWIAZANIA, PLIKI } from './dane.js';

// kwoty: kropka przed trzema cyframi to tysiące, przed dwiema – grosze
for (const [tekst, gr] of [['150.000', 15000000], ['12.500', 1250000], ['1.234.567,89', 123456789], ['150.00', 15000], ['150,00', 15000],
  ['12 500', 1250000], ['12 500,5 zł', 1250050], ['-31750,20', -3175020], ['100,', 10000], ['0', 0]]) assert.equal(L.grosze(tekst), gr, tekst);
for (const zle of ['', 'abc', '1,234.56', '0.500', '12.50.0', '150,000']) assert.throws(() => L.grosze(zle), undefined, zle);

const pelny = () => {
  const s = stanPoczatkowy();
  for (const { plik, konto } of PLIKI) L.importuj(s, L.parsuj(readFileSync(new URL(plik, import.meta.url), 'utf8')), konto);
  s.zobowiazania = structuredClone(ZOBOWIAZANIA); L.dopasuj(s);
  return s;
};
const plan = x => ({ id: 'X', status: 'planowana', zrodlo: 'reczna', konto: 'erste', data: '2026-12-15', kwota: -184000, opis: '', kontrahent: '', ...x });
const przelew = x => ({ id: 'W', status: 'wykonana', konto: 'erste', data: '2026-12-09', kwota: -184000, tytul: '', kontrahent: '', ...x });
const para = (p, w) => { const s = { ewidencjaOd: '2026-12-01', zobowiazania: [], operacje: [plan(p), przelew(w)] }; L.dopasuj(s); return [s.operacje[1].powiazanie, L.propozycje(s).length]; };

// dane przykładowe: 10 pewnych powiązań, salda jak na wyciągach, zaległy wpływ poza prognozą
let s = pelny(), pr = L.prognoza(s);
assert.equal(s.operacje.filter(o => o.powiazanie).length, 10); assert.equal(L.propozycje(s).length, 0);
assert.equal(pr.saldoDzis, 30497989); assert.equal(pr.sumaZaleglych, 1890000);
assert.equal(pr.dni.find(d => d.data === L.DZIS).saldo, pr.saldoDzis);
assert.deepEqual([pr.min.saldo, pr.min.data, pr.ponizej.data, pr.saldoKoniec], [12896053, '2027-01-15', '2027-01-08', 22997181]);
assert.equal(L.prognoza(s, { bezPowiazan: true }).saldoKoniec - pr.saldoKoniec, 5337754);

// ta sama kwota u innego kontrahenta nie zamyka pozycji planu, tylko pyta
s.operacje.push(plan({ opis: 'Polisa OC biura', kontrahent: 'TU Inne S.A.' })); L.dopasuj(s);
assert.ok(!s.operacje.some(o => o.powiazanie === 'X')); assert.equal(L.propozycje(s)[0][1].id, 'X');
assert.equal(L.prognoza(s).saldoKoniec, pr.saldoKoniec - 184000);
const o = L.propozycje(s)[0][0]; o.odrzucone = ['X']; L.dopasuj(s); assert.equal(L.propozycje(s).length, 0);
delete o.odrzucone; o.powiazanie = 'X'; L.dopasuj(s); assert.equal(o.powiazanie, 'X'); assert.equal(L.prognoza(s).saldoKoniec, pr.saldoKoniec);

// zaległa płatność liczy się na dziś
s = pelny(); s.operacje.push(plan({ data: '2026-12-01', kwota: -100 }));
assert.equal(L.prognoza(s).dni.find(d => d.data === L.DZIS).saldo, 30497989 - 100);

assert.deepEqual(para({ opis: 'FV 2026/12/014' }, { tytul: 'zapłata fv 2026/12/014' }), ['X', 0]);
assert.deepEqual(para({ opis: 'Lista', kontrahent: 'Lista płac' }, { kontrahent: 'LISTA PLAC' }), ['X', 0]);
assert.deepEqual(para({ opis: 'FV 2026/12/01', kontrahent: 'ABC' }, { tytul: 'FV 2026/12/014', kontrahent: 'ABC' }), [undefined, 1]); // ten sam kontrahent, inna faktura
assert.deepEqual(para({ opis: 'Czynsz 12/2026' }, { tytul: 'Polisa 12/2026' }), [undefined, 1]);                                      // wspólny miesiąc to nie numer
assert.deepEqual(para({ opis: 'Czynsz', kwota: -1 }, { tytul: 'Czynsz' }), [undefined, 0]);
console.log('logika ok');
