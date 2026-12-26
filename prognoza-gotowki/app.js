import * as L from './logika.js';
import { stanPoczatkowy, ZOBOWIAZANIA, PLIKI } from './dane.js';

const KLUCZ = 'prognoza-gotowki-v1';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fmt = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', useGrouping: 'always' });
const zl = g => fmt.format(g / 100);
const zlZnak = g => (g > 0 ? '+' : '') + zl(g);
const tys = g => `${Math.round(g / 100000).toLocaleString('pl-PL')} tys.`;
const DNI = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'];
const dPL = d => `${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
const dKr = d => `${d.slice(8)}.${d.slice(5, 7)}`;
const dzienTyg = d => DNI[new Date(L.t(d)).getUTCDay()];
const odm = (n, jedna, kilka, wiele) => `${n} ${n === 1 ? jedna : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? kilka : wiele}`;
const TYPY = { leasing: 'Leasing', kredyt: 'Kredyt', pozyczka: 'Pożyczka', inne: 'Inne' };
const WIDOKI = [
  ['panel', 'Panel', '<path d="M4 13h6V4H4zM14 20h6V11h-6zM4 20h6v-3H4zM14 7h6V4h-6z"/>'],
  ['prognoza', 'Prognoza', '<path d="M4 19h16M5 15l4-4 3 3 6-7"/><path d="M15 7h3v3"/>'],
  ['operacje', 'Operacje', '<path d="M5 7h14M5 12h14M5 17h9"/>'],
  ['zobowiazania', 'Raty i leasingi', '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'],
];
const ikona = p => `<svg viewBox="0 0 24 24" class="i" aria-hidden="true">${p}</svg>`;

let s, widok = 'panel', trybProg = 'tyg', tydzienDni = null, porownaj = false, filtr = 'wszystkie';

// ---------- stan ----------
const zapisz = () => { try { localStorage.setItem(KLUCZ, JSON.stringify(s)); } catch { /* tryb prywatny – działa bez zapisu */ } };
async function tekstPliku(plik) {
  const r = await fetch(plik);
  if (!r.ok) throw new Error('Nie udało się pobrać ' + plik);
  return r.text();
}
async function stanPelny() {
  const x = stanPoczatkowy();
  for (const { plik, konto } of PLIKI) L.importuj(x, L.parsuj(await tekstPliku(plik)), konto, plik.split('/').pop());
  x.zobowiazania = structuredClone(ZOBOWIAZANIA);
  L.dopasuj(x);
  return x;
}
async function wczytaj() {
  try { s = JSON.parse(localStorage.getItem(KLUCZ)); } catch { s = null; }
  if (s?.wersja === 1) { // wersja 1 łączyła przelewy z planem po samej kwocie – łączymy od nowa
    for (const o of s.operacje) delete o.powiazanie;
    s.wersja = 2; L.dopasuj(s); zapisz();
  }
  if (!s || s.wersja !== 2) { s = await stanPelny(); zapisz(); }
}
const wlasciciel = () => s.rola === 'wlasciciel';
const konto = id => s.konta.find(k => k.id === id);

// ---------- powiadomienia i okna ----------
let toastT;
function toast(msg) {
  const el = $('#toast'); el.innerHTML = msg; el.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 4200);
}
function okno(html, onSubmit) {
  const d = $('#dlg'), f = $('#dlg-form');
  f.innerHTML = html;
  f.onsubmit = e => {
    if (e.submitter?.value === 'anuluj' || !onSubmit) return;
    try { if (onSubmit(new FormData(f)) === false) e.preventDefault(); }
    catch (err) { e.preventDefault(); const b = f.querySelector('.blad'); if (b) b.textContent = err.message; }
  };
  d.showModal();
  f.querySelector('input:not([type=hidden]),select')?.focus();
}

// ---------- wykres salda dziennego ----------
function wykres(el) {
  const pr = L.prognoza(s), bez = porownaj && el.dataset.porownaj ? L.prognoza(s, { bezPowiazan: true }) : null;
  let dni = pr.dni;
  if (tydzienDni && el.dataset.porownaj) dni = dni.filter(d => d.data >= tydzienDni && d.data <= L.plusDni(tydzienDni, 6));
  const W = Math.max(280, el.clientWidth), H = W < 520 ? 190 : 230, pl = 52, pr_ = dni.length <= 7 ? 24 : 10, pt = 12, pb = 24;
  const wart = [...dni.map(d => d.saldo), s.prog, ...(bez ? bez.dni.map(d => d.saldo) : [])];
  const mn = Math.min(...wart), mx = Math.max(...wart);
  const krok = [1e6, 2e6, 2.5e6, 5e6, 1e7, 2e7, 2.5e7, 5e7, 1e8, 2e8].find(k => Math.ceil(mx / k) - Math.floor(mn / k) <= 4) || 5e8;
  const lo = Math.floor(mn / krok) * krok, hi = Math.max(lo + krok, Math.ceil(mx / krok) * krok);
  const x = i => pl + (i * (W - pl - pr_)) / Math.max(1, dni.length - 1), y = v => pt + ((hi - v) * (H - pt - pb)) / (hi - lo);
  const linia = (arr, o = 0) => arr.map((d, i) => `${i ? 'L' : 'M'}${x(i + o).toFixed(1)},${y(d.saldo).toFixed(1)}`).join('');
  const iDzis = dni.findIndex(d => d.data === pr.dzis);
  const hist = iDzis < 0 ? (dni[0].data > pr.dzis ? [] : dni) : dni.slice(0, iDzis + 1), prz = iDzis < 0 ? (dni[0].data > pr.dzis ? dni : []) : dni.slice(iDzis);
  const off = iDzis < 0 ? 0 : iDzis;
  const ticks = []; for (let v = lo; v <= hi; v += krok) ticks.push(v);
  const etykiety = dni.map((d, i) => [d, i]).filter(([d]) => dni.length <= 7 || d.data.endsWith('-01'));
  const bezSerie = bez ? bez.dni.filter(d => dni.some(z => z.data === d.data)) : null;
  el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Saldo łączne dzień po dniu i próg ${zl(s.prog)}">
    ${ticks.map(v => `<line x1="${pl}" x2="${W - pr_}" y1="${y(v)}" y2="${y(v)}" class="g"/><text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end" class="ax">${tys(v)}</text>`).join('')}
    ${etykiety.map(([d, i]) => `<text x="${x(i)}" y="${H - 6}" class="ax" text-anchor="${dni.length <= 7 ? 'middle' : i === 0 ? 'start' : i === dni.length - 1 ? 'end' : 'middle'}">${dni.length <= 7 ? (W < 520 ? '' : dzienTyg(d.data) + ' ') + dKr(d.data) : ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'][+d.data.slice(5, 7) - 1]}</text>`).join('')}
    <line x1="${pl}" x2="${W - pr_}" y1="${y(s.prog)}" y2="${y(s.prog)}" class="prog"/>
    <text x="${W - pr_}" y="${y(s.prog) - 6}" text-anchor="end" class="ax prog-t">próg ${tys(s.prog)}</text>
    ${iDzis >= 0 ? `<line x1="${x(iDzis)}" x2="${x(iDzis)}" y1="${pt}" y2="${H - pb}" class="dzis"/>` : ''}
    ${bezSerie ? `<path d="${linia(bezSerie)}" class="l-bez"/>` : ''}
    ${prz.length ? `<path d="${linia(prz, off)}" class="l-plan"/>` : ''}
    ${hist.length ? `<path d="${linia(hist)}" class="l-wyk"/>` : ''}
    <line class="kursor" y1="${pt}" y2="${H - pb}" x1="-9" x2="-9"/><circle class="kpt" r="4" cx="-9" cy="-9"/>
  </svg><div class="tip" hidden></div>`;
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip');
  svg.onpointermove = e => {
    const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(dni.length - 1, Math.round(((e.clientX - r.left - pl) / (W - pl - pr_)) * (dni.length - 1))));
    const d = dni[i];
    svg.querySelector('.kursor').setAttribute('x1', x(i)); svg.querySelector('.kursor').setAttribute('x2', x(i));
    svg.querySelector('.kpt').setAttribute('cx', x(i)); svg.querySelector('.kpt').setAttribute('cy', y(d.saldo));
    tip.hidden = false;
    tip.innerHTML = `<b>${dzienTyg(d.data)} ${dPL(d.data)}</b> ${d.data < pr.dzis ? 'wykonanie' : 'prognoza'}<br>${zl(d.saldo)}`;
    tip.style.left = Math.min(W - 150, Math.max(0, x(i) - 70)) + 'px';
  };
  svg.onpointerleave = () => { tip.hidden = true; svg.querySelector('.kursor').setAttribute('x1', -9); svg.querySelector('.kursor').setAttribute('x2', -9); svg.querySelector('.kpt').setAttribute('cx', -9); };
}

// ---------- widok: panel ----------
function scenariusz(pr) {
  const e = konto('erste').wyciag, p = konto('pekao').wyciag, raty = s.zobowiazania.length;
  const powRaty = s.operacje.filter(o => o.powiazanie?.startsWith('R:')).length;
  const zgodne = e?.zgodne && p?.zgodne;
  const npow = s.operacje.filter(o => o.powiazanie).length, podw = s.operacje.filter(o => o.powiazanie).reduce((a, o) => a + o.kwota, 0);
  const krok = (ok, nr, tyt, opis, akcje = '') => `<li class="${ok ? 'ok' : ''}"><span class="nr">${ok ? '✓' : nr}</span><div><b>${tyt}</b><small>${opis}</small>${akcje ? `<div class="akcje">${akcje}</div>` : ''}</div></li>`;
  const koniec = e && p && raty && zgodne && powRaty;
  return `<section class="card scen${koniec ? ' gotowe' : ''}"><div class="card-h"><h2>Scenariusz odbioru</h2><small>import wyciągów → raty → kontrola</small></div>
    <ol class="kroki">
      ${krok(e, 1, 'Wyciąg Erste (CSV)', e ? `do ${dPL(e.data)} · saldo ${e.zgodne ? 'zgodne z wyciągiem' : 'NIEZGODNE'}` : 'Plik z eksportu bankowości internetowej',
        e ? '' : `<button class="btn sm" data-akcja="import-przyklad" data-i="0">Importuj przykład</button><a class="btn sm ghost" href="${PLIKI[0].plik}" download>Pobierz plik</a>`)}
      ${krok(p, 2, 'Wyciąg Pekao (MT940)', p ? `do ${dPL(p.data)} · saldo ${p.zgodne ? 'zgodne z wyciągiem' : 'NIEZGODNE'}` : 'Standardowy format wyciągu bankowego',
        p ? '' : `<button class="btn sm" data-akcja="import-przyklad" data-i="1">Importuj przykład</button><a class="btn sm ghost" href="${PLIKI[1].plik}" download>Pobierz plik</a>`)}
      ${krok(raty, 3, 'Harmonogram rat', raty ? `${odm(raty, 'umowa', 'umowy', 'umów')} w rejestrze · ${odm(powRaty, 'rata powiązana', 'raty powiązane', 'rat powiązanych')} z przelewami` : 'Leasingi, kredyty i pożyczki',
        raty ? '' : `<button class="btn sm" data-akcja="raty-przyklad">Dodaj 4 przykładowe umowy</button>`)}
      ${krok(koniec, 4, 'Saldo i prognoza się zgadzają', koniec ? `Saldo łączne ${zl(pr.saldoDzis)} = suma wyciągów. ${odm(npow, 'pozycja planu rozliczona przelewem liczy', 'pozycje planu rozliczone przelewami liczą', 'pozycji planu rozliczonych przelewami liczy')} się raz – bez powiązania prognoza różniłaby się o ${zl(Math.abs(podw))}.` : 'Po krokach 1–3')}
    </ol>
    <div class="akcje"><button class="btn sm ghost" data-akcja="od-zera">Zacznij od czystego stanu</button><button class="btn sm ghost" data-akcja="pelne">Przywróć dane przykładowe</button></div>
  </section>`;
}

function vPanel() {
  const pr = L.prognoza(s);
  const nad = pr.otwarte.filter(p => p.kwota < 0 && p.efekt <= L.plusDni(pr.dzis, 14)).sort((a, b) => a.efekt.localeCompare(b.efekt));
  const zal = pr.zalegleWplywy.length ? ` Bez zaległych wpływów: ${zl(pr.sumaZaleglych)}.` : '';
  const alert = pr.ponizej
    ? `<section class="alert zly" role="alert">${ikona('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>')}<div><b>Prognoza spada poniżej progu ${zl(s.prog)} – ${dzienTyg(pr.ponizej.data)} ${dPL(pr.ponizej.data)}</b><small>Najniższe saldo ${zl(pr.min.saldo)} w dniu ${dPL(pr.min.data)}. Brakuje ${zl(s.prog - pr.min.saldo)}.${zal}</small></div><button class="btn sm" data-tydzien="${L.poniedzialek(pr.ponizej.data)}">Zobacz tydzień</button></section>`
    : `<section class="alert ok">${ikona('<path d="m5 12 4 4 10-10"/>')}<div><b>Przez 13 tygodni saldo nie spada poniżej progu ${zl(s.prog)}</b><small>Najniższe: ${zl(pr.min.saldo)} (${dPL(pr.min.data)}).${zal}</small></div></section>`;
  const kartaKonta = k => {
    const w = k.wyciag;
    return `<div class="kpi"><span class="lbl" title="${esc(k.opis)}"><i class="bank b-${k.id}"></i>${esc(k.nazwa)} <small>·· ${k.nr.slice(-4)}</small></span>
      <span class="val">${zl(L.saldoKonta(s, k.id))}</span>
      <small class="${w ? (w.zgodne ? 'zg' : 'nzg') : ''}">${w ? `Wyciąg do ${dPL(w.data)} · ${w.zgodne ? '✓ saldo zgodne' : '✗ saldo niezgodne'}` : 'Brak wyciągu – saldo z ' + dPL(L.plusDni(s.ewidencjaOd, -1))}</small></div>`;
  };
  return `${alert}
  <section class="kpis">
    <div class="kpi main"><span class="lbl">Saldo łączne</span><span class="val">${zl(pr.saldoDzis)}</span><small>stan na ${dPL(pr.dzis)}</small></div>
    ${s.konta.map(kartaKonta).join('')}
    <div class="kpi"><span class="lbl">Za 13 tygodni</span><span class="val">${zl(pr.saldoKoniec)}</span>
      <label class="prog-in"><small>Próg alertu</small><input type="text" inputmode="decimal" id="prog" value="${(s.prog / 100).toLocaleString('pl-PL')}" ${wlasciciel() ? '' : 'disabled title="Próg ustawia właściciel"'} aria-label="Próg alertu w złotych"> <small>zł</small></label>
      ${wlasciciel() ? '' : '<small>Próg ustawia właściciel</small>'}</div>
  </section>
  <section class="card"><div class="card-h"><h2>Saldo łączne – wykonanie i prognoza</h2><small><i class="lg wyk"></i>wykonanie <i class="lg plan"></i>prognoza <i class="lg prog"></i>próg</small></div><div class="wykres"></div></section>
  <div class="grid2">
    <section class="card"><div class="card-h"><h2>Najbliższe płatności</h2><small>14 dni</small></div>
      ${nad.length ? `<ul class="lista">${nad.map(p => wierszPlan(p)).join('')}</ul>` : '<p class="pusto">Brak płatności w najbliższych 14 dniach.</p>'}
      ${pr.zalegleWplywy.length ? `<div class="card-h"><h2>Zaległe wpływy</h2><small>nieliczone w prognozie</small></div><ul class="lista">${pr.zalegleWplywy.map(p => wierszPlan(p)).join('')}</ul>` : ''}
      <div class="akcje"><button class="btn sm ghost" data-akcja="dodaj-plan">+ Planowana płatność lub wpływ</button></div></section>
    ${scenariusz(pr)}
  </div>`;
}

const typBadge = p => p.zrodlo === 'rata' ? `<span class="tag t-${s.zobowiazania.find(z => z.id === p.zob)?.typ}">${TYPY[s.zobowiazania.find(z => z.id === p.zob)?.typ]}</span>` : '';
const wierszPlan = p => `<li><span class="d">${dzienTyg(p.efekt)}<b>${dKr(p.efekt)}</b></span><div class="o"><b>${esc(p.opis)}</b><small>${typBadge(p)}${esc(p.kontrahent)} · ${esc(konto(p.konto).nazwa)}${p.zalegla ? ` · <span class="zal">${p.kwota > 0 ? 'zaległy wpływ' : 'zaległa'} od ${dKr(p.data)}</span>` : ''}</small></div><span class="k ${p.kwota < 0 ? 'neg' : 'pos'}">${zlZnak(p.kwota)}</span></li>`;

// ---------- widok: prognoza ----------
function vPrognoza() {
  const pr = L.prognoza(s);
  const bez = L.prognoza(s, { bezPowiazan: true });
  const roznica = pr.saldoKoniec - bez.saldoKoniec;
  const kom = (wyk, plan, st) => st === 'przyszly' ? `<span class="v">${plan ? zl(Math.abs(plan)) : '–'}</span><small>plan</small>`
    : `<span class="v">${zl(Math.abs(wyk))}</span><small>wyk. · plan ${zl(Math.abs(plan))}</small>`;
  const tabela = `<div class="tbl" role="table" aria-label="Prognoza tygodniowa">
    <div class="tr th" role="row"><span role="columnheader">Tydzień</span><span role="columnheader">Wpływy</span><span role="columnheader">Wydatki</span><span role="columnheader">Saldo na koniec</span></div>
    ${pr.tygodnie.map(w => `<button class="tr ${w.stan}${w.saldo < s.prog ? ' pod' : ''}" role="row" data-tydzien="${w.od}" aria-label="Szczegóły dzienne tygodnia ${dPL(w.od)}">
      <span role="cell" class="tyg"><b>${dKr(w.od)}–${dKr(w.do)}</b><small>${w.stan === 'zamkniety' ? 'zamknięty' : w.stan === 'biezacy' ? '<em>bieżący</em>' : ''}${w.zalegle ? ` · zaległe płatności: ${w.zalegle}` : ''}${w.stan === 'biezacy' && pr.zalegleWplywy.length ? ` · <span class="zal">poza saldem ${zl(pr.sumaZaleglych)}</span>` : ''}</small></span>
      <span role="cell" class="pos">${kom(w.wykWplywy, w.planWplywy, w.stan)}</span>
      <span role="cell" class="neg">${kom(w.wykWydatki, w.planWydatki, w.stan)}</span>
      <span role="cell" class="sal"><span class="v">${zl(w.saldo)}</span>${w.saldo < s.prog ? '<small class="zal">poniżej progu</small>' : ''}</span></button>`).join('')}
  </div>`;
  const dni = pr.dni.filter(d => (d.wykonane.length || d.planowane.length) && (!tydzienDni || (d.data >= tydzienDni && d.data <= L.plusDni(tydzienDni, 6))));
  const dzienne = `${tydzienDni ? `<div class="chips"><span class="chip on">Tydzień ${dKr(tydzienDni)}–${dKr(L.plusDni(tydzienDni, 6))}</span><button class="chip" data-akcja="caly-okres">Cały okres ×</button></div>` : ''}
    <div class="dni">${dni.map(d => `<section class="dzien${d.saldo < s.prog && d.data >= pr.dzis ? ' pod' : ''}"><div class="dz-h"><b>${dzienTyg(d.data)} ${dPL(d.data)}${d.data === pr.dzis ? ' · dziś' : ''}</b><span>saldo ${zl(d.saldo)}</span></div>
      <ul class="lista">${d.wykonane.map(o => wierszOp(o)).join('')}${d.planowane.map(p => wierszPlan(p)).join('')}</ul></section>`).join('') || '<p class="pusto">Brak operacji w tym okresie.</p>'}</div>`;
  return `<div class="bar">
      <div class="seg" role="radiogroup" aria-label="Widok prognozy"><button role="radio" data-tryb="tyg" aria-checked="${trybProg === 'tyg'}">Tygodnie</button><button role="radio" data-tryb="dni" aria-checked="${trybProg === 'dni'}">Dni</button></div>
      <label class="chk"><input type="checkbox" id="porownaj" ${porownaj ? 'checked' : ''}> Porównaj: bez powiązania płatności z wyciągiem</label>
      <span class="sp"></span><button class="btn sm ghost" data-akcja="eksport-prognoza">${ikona('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')}Eksport CSV</button>
    </div>
    ${porownaj ? `<p class="note">Czerwona linia: co pokazałaby prognoza, gdyby płatność opłacona przelewem nadal wisiała w planie. Różnica na koniec okresu: <b>${zl(Math.abs(roznica))}</b> – tyle wpływów i płatności byłoby policzone dwa razy.</p>` : ''}
    <section class="card"><div class="card-h"><h2>${tydzienDni ? 'Saldo dzień po dniu – wybrany tydzień' : 'Saldo łączne – 13 tygodni'}</h2><small><i class="lg wyk"></i>wykonanie <i class="lg plan"></i>prognoza <i class="lg prog"></i>próg${porownaj ? ' <i class="lg bez"></i>bez powiązania' : ''}</small></div><div class="wykres" data-porownaj="1"></div></section>
    <section class="card flush">${trybProg === 'tyg' ? tabela : dzienne}</section>
    <p class="note">Tydzień zamknięty i bieżący: wykonanie z wyciągów obok planu. Kolejne tygodnie: plan. Zaległą płatność (termin minął, brak przelewu) prognoza liczy na dziś. Zaległego wpływu nie liczy, dopóki nie przyjdzie przelew. Kliknij tydzień, by zobaczyć dni.</p>`;
}

// ---------- widok: operacje ----------
function opisPowiazania(id) {
  const p = L.planowane(s).find(x => x.id === id);
  return p ? `${p.zrodlo === 'rata' ? 'rata' : 'plan'}: ${esc(p.opis)} (termin ${dKr(p.data)})` : '';
}
// ta sama kwota, rachunek i zbliżony termin, ale bez numeru i kontrahenta – decyduje użytkownik
function propozycja(o) {
  const p = L.propozycje(s).find(([x]) => x === o)?.[1];
  return p ? `<div class="prop"><span>Ta sama kwota co w planie: <b>${esc(p.opis)}</b> (termin ${dKr(p.data)}). Czy to ta płatność? Do potwierdzenia plan liczy się osobno.</span>
    <button class="btn sm" data-tak="${o.id}" data-plan="${p.id}">Tak, połącz</button><button class="btn sm ghost" data-nie="${o.id}" data-plan="${p.id}">Nie, to inna</button></div>` : '';
}
const wierszOp = o => `<li class="wyk"><span class="d">${dzienTyg(o.data)}<b>${dKr(o.data)}</b></span><div class="o"><b>${esc(o.tytul || o.opis)}</b><small>${esc(o.kontrahent)} · ${esc(konto(o.konto).nazwa)} · <span class="st">wykonana</span></small>
  ${o.powiazanie ? `<small class="pow">${ikona('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>')}Powiązana – ${opisPowiazania(o.powiazanie)} · liczona raz</small><button class="lnk" data-nie="${o.id}" data-plan="${o.powiazanie}">Rozłącz</button>` : ''}${propozycja(o)}</div>
  <span class="k ${o.kwota < 0 ? 'neg' : 'pos'}">${zlZnak(o.kwota)}</span></li>`;

function vOperacje() {
  const pr = L.prognoza(s);
  const wyk = s.operacje.filter(o => o.status === 'wykonana'), prop = new Set(L.propozycje(s).map(([o]) => o));
  let lista = [
    ...wyk.map(o => ({ data: o.data, html: wierszOp(o), typ: ['wykonane', o.powiazanie ? 'powiazane' : prop.has(o) ? 'potwierdz' : ''] })),
    ...[...pr.otwarte, ...pr.zalegleWplywy].map(p => ({ data: p.efekt, html: wierszPlan(p).replace('</li>', p.zrodlo === 'reczna' ? `<button class="x" data-usun="${p.id}" aria-label="Usuń wpis">×</button></li>` : '</li>'), typ: p.zalegla ? ['planowane', 'zalegle'] : ['planowane'] })),
  ];
  const wszystkie = lista, ile = f => f === 'wszystkie' ? wszystkie.length : wszystkie.filter(x => x.typ.includes(f)).length;
  if (filtr !== 'wszystkie') lista = lista.filter(x => x.typ.includes(filtr));
  lista.sort((a, b) => b.data.localeCompare(a.data));
  return `<div class="bar">
      <button class="btn" data-akcja="import">${ikona('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>')}Importuj wyciąg</button>
      <button class="btn ghost" data-akcja="dodaj-plan">+ Planowana pozycja</button>
      <span class="sp"></span><button class="btn sm ghost" data-akcja="eksport-operacje">${ikona('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>')}Eksport CSV</button>
    </div>
    <section class="drop" id="drop"><b>Przeciągnij tutaj plik wyciągu</b><small>CSV albo MT940 (.sta). Rachunek rozpoznawany po numerze, duplikaty pomijane, saldo porównywane z wyciągiem.</small>
      <span class="akcje">Przykładowe pliki: <a href="${PLIKI[0].plik}" download>Erste CSV</a> · <a href="${PLIKI[1].plik}" download>Pekao MT940</a></span></section>
    <div class="chips" role="group" aria-label="Filtr">${[['wszystkie', 'Wszystkie'], ['wykonane', 'Wykonane'], ['planowane', 'Planowane'], ['powiazane', 'Powiązane z planem'], ['potwierdz', 'Do potwierdzenia'], ['zalegle', 'Zaległe']]
      .map(([k, n]) => `<button class="chip${filtr === k ? ' on' : ''}" data-filtr="${k}" aria-pressed="${filtr === k}">${n} <span>${ile(k)}</span></button>`).join('')}</div>
    <section class="card flush"><ul class="lista duza">${lista.map(x => x.html).join('') || '<p class="pusto">Brak pozycji.</p>'}</ul></section>
    <p class="note">Jeden rejestr operacji: wykonane z wyciągów, planowane z ręcznych wpisów i z harmonogramu rat. Przelew, który pasuje kwotą, rachunkiem, terminem (±${L.OKNO_DNI} dni) oraz numerem umowy lub faktury albo kontrahentem, zamyka pozycję planowaną – w saldzie i prognozie liczy się tylko raz. Gdy zgadza się sama kwota, program pyta.</p>`;
}

// ---------- widok: zobowiązania ----------
function vZobowiazania() {
  const pr = L.prognoza(s);
  const pow = new Map(s.operacje.filter(o => o.powiazanie).map(o => [o.powiazanie, o]));
  const mies = s.zobowiazania.reduce((a, z) => a + z.rata, 0);
  const karta = z => {
    const r = L.raty(z, s.ewidencjaOd), zost = r.filter(x => !pow.has(x.id));
    const okno = r.filter(x => x.data <= pr.koniec);
    return `<section class="card zob"><div class="zob-h"><span class="tag t-${z.typ}">${TYPY[z.typ]}</span><div><h2>${esc(z.nazwa)}</h2><small>${esc(z.wierzyciel)} · umowa ${esc(z.umowa)} · ${esc(konto(z.konto).nazwa)}</small></div>
      ${wlasciciel() ? `<button class="x" data-usun-zob="${z.id}" aria-label="Usuń umowę ${esc(z.nazwa)}">×</button>` : ''}</div>
      <dl class="zob-d"><div><dt>Rata</dt><dd>${zl(z.rata)}</dd></div><div><dt>Dzień płatności</dt><dd>${z.dzien}.</dd></div><div><dt>Do spłaty</dt><dd>${odm(zost.length, 'rata', 'raty', 'rat')} · ${zl(zost.length * z.rata)}</dd></div><div><dt>Ostatnia rata</dt><dd>${dPL(L.plusMiesiace(z.pierwsza, z.liczbaRat - 1, z.dzien))}</dd></div></dl>
      <details><summary>Harmonogram w oknie prognozy (${okno.length})</summary><ul class="harm">${okno.map(x => {
        const o = pow.get(x.id);
        return `<li><span>${x.nr}/${z.liczbaRat}</span><span>${dPL(x.data)}</span><span>${zl(z.rata)}</span>${o ? `<span class="st ok">${ikona('<path d="m5 12 4 4 10-10"/>')}zapłacona ${dKr(o.data)} – powiązana z wyciągiem ${esc(konto(o.konto).nazwa)}</span>` : x.data < pr.dzis ? '<span class="st zal">zaległa – w prognozie na dziś</span>' : '<span class="st">w prognozie</span>'}</li>`;
      }).join('')}</ul></details></section>`;
  };
  return `<div class="bar"><button class="btn" data-akcja="dodaj-zob">+ Dodaj umowę</button>
      ${s.zobowiazania.length ? '' : '<button class="btn ghost" data-akcja="raty-przyklad">Dodaj 4 przykładowe umowy</button>'}<span class="sp"></span>
      <span class="mut">Raty miesięcznie: <b>${zl(mies)}</b></span></div>
    ${s.zobowiazania.length ? s.zobowiazania.map(karta).join('') : '<section class="card"><p class="pusto">Rejestr jest pusty. Dodaj leasing, kredyt lub pożyczkę – raty trafią do prognozy, a te już zapłacone zostaną dopasowane do przelewów z wyciągu.</p></section>'}`;
}

// ---------- okna: import, wpis, umowa ----------
async function importTekstu(tekst, nazwa) {
  let w;
  try { w = L.parsuj(tekst); } catch (e) { return okno(`<h2>Nie udało się odczytać pliku</h2><p>${esc(nazwa)}: ${esc(e.message)}</p><div class="dlg-a"><button class="btn" value="ok">Zamknij</button></div>`); }
  const auto = L.kontoDlaRachunku(s.konta, w.rachunek);
  const wykonaj = kontoId => {
    const r = L.importuj(s, w, kontoId, nazwa); zapisz(); render();
    okno(`<h2>Zaimportowano wyciąg ${esc(konto(kontoId).nazwa)}</h2>
      <ul class="wynik"><li>Format: <b>${w.format}</b>${w.rachunek ? ` · rachunek ·· ${esc(w.rachunek.replace(/\s/g, '').slice(-4))}` : ''}</li>
      <li>Nowe operacje: <b>${r.dodane}</b>${r.duplikaty ? ` · pominięte duplikaty: <b>${r.duplikaty}</b>` : ''}</li>
      ${r.saldoWyciag == null ? '<li>Plik nie zawiera salda – kontrola salda niemożliwa.</li>' : `<li class="${r.zgodne ? 'zg' : 'nzg'}">Saldo z wyciągu ${zl(r.saldoWyciag)} · w aplikacji ${zl(r.saldoApp)} · <b>${r.zgodne ? '✓ zgodne' : '✗ różnica ' + zl(r.saldoApp - r.saldoWyciag)}</b></li>`}
      <li>Powiązane z planem: <b>${r.nowePowiazania.length}</b>${r.nowePowiazania.length ? `<ul>${r.nowePowiazania.map(([o, p]) => `<li>${dKr(o.data)} ${zl(o.kwota)} → ${esc(p.opis)}</li>`).join('')}</ul>` : ''}</li>${L.propozycje(s).length ? `<li>Do potwierdzenia w Operacjach: <b>${L.propozycje(s).length}</b> (zgadza się sama kwota)</li>` : ''}</ul>
      <div class="dlg-a"><button class="btn" value="ok">Gotowe</button></div>`);
  };
  if (auto) return wykonaj(auto.id);
  okno(`<h2>Na który rachunek?</h2><p class="mut">Nie rozpoznano numeru rachunku w pliku ${esc(nazwa)}.</p>
    <label>Rachunek<select name="konto">${s.konta.map(k => `<option value="${k.id}">${esc(k.nazwa)} – ${esc(k.opis)}</option>`).join('')}</select></label>
    <div class="dlg-a"><button class="btn ghost" value="anuluj" formnovalidate>Anuluj</button><button class="btn" value="ok">Importuj</button></div>`,
  f => { setTimeout(() => wykonaj(f.get('konto'))); });
}

const pola = (konta, kontoId) => `<label>Rachunek<select name="konto">${konta.map(k => `<option value="${k.id}" ${k.id === kontoId ? 'selected' : ''}>${esc(k.nazwa)}</option>`).join('')}</select></label>`;

function oknoPlan() {
  okno(`<h2>Planowana pozycja</h2>
    <div class="seg full" role="radiogroup"><label><input type="radio" name="kier" value="-1" checked> Płatność</label><label><input type="radio" name="kier" value="1"> Wpływ</label></div>
    <label>Opis<input name="opis" required maxlength="80" placeholder="np. FV 2026/12/014 lub Naprawa naczepy"></label>
    <label>Kontrahent<input name="kontr" maxlength="60"></label>
    <div class="r2"><label>Kwota (zł)<input name="kwota" required inputmode="decimal" placeholder="0,00"></label><label>Termin<input type="date" name="data" required value="${L.plusDni(L.DZIS, 7)}"></label></div>
    <div class="r2">${pola(s.konta, 'erste')}<label>Powtarzaj<select name="powt"><option value="">nie</option><option value="tydz">co tydzień</option><option value="mies">co miesiąc</option></select></label></div>
    <p class="blad" role="alert"></p>
    <div class="dlg-a"><button class="btn ghost" value="anuluj" formnovalidate>Anuluj</button><button class="btn" value="ok">Dodaj do prognozy</button></div>`, f => {
    const g = L.grosze(f.get('kwota'));
    if (g <= 0) throw new Error('Kwota musi być większa od zera.');
    const d0 = f.get('data'), koniec = L.prognoza(s).koniec, powt = f.get('powt');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d0)) throw new Error('Podaj termin.');
    const daty = [d0];
    if (powt) for (let i = 1; ; i++) { const d = powt === 'tydz' ? L.plusDni(d0, 7 * i) : L.plusMiesiace(d0, i, +d0.slice(8)); if (d > koniec) break; daty.push(d); }
    for (const d of daty) s.operacje.push({ id: L.noweId('P'), status: 'planowana', zrodlo: 'reczna', konto: f.get('konto'), data: d,
      kwota: g * +f.get('kier'), opis: f.get('opis').trim(), kontrahent: f.get('kontr').trim() });
    L.dopasuj(s); zapisz(); render(); toast(`Dodano ${daty.length > 1 ? odm(daty.length, 'pozycję', 'pozycje', 'pozycji') : 'pozycję'} do prognozy${L.propozycje(s).length ? ' · w Operacjach czeka przelew do potwierdzenia' : ''}`);
  });
}

function oknoZob() {
  okno(`<h2>Nowa umowa</h2>
    <div class="r2"><label>Typ<select name="typ">${Object.entries(TYPY).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label><label>Nr umowy<input name="umowa" required maxlength="30" placeholder="np. L/2026/045"></label></div>
    <label>Nazwa<input name="nazwa" required maxlength="60" placeholder="np. Leasing ciągnika nr 4"></label>
    <label>Finansujący<input name="wierz" maxlength="60"></label>
    <div class="r2"><label>Rata (zł)<input name="rata" required inputmode="decimal"></label>${pola(s.konta, 'erste')}</div>
    <div class="r3"><label>Pierwsza rata<input type="date" name="pierwsza" required value="2027-01-15"></label><label>Dzień płatności<input name="dzien" type="number" min="1" max="31" required value="15"></label><label>Liczba rat<input name="n" type="number" min="1" max="120" required value="24"></label></div>
    <p class="mut">Numer umowy służy do rozpoznania raty w tytule przelewu.</p><p class="blad" role="alert"></p>
    <div class="dlg-a"><button class="btn ghost" value="anuluj" formnovalidate>Anuluj</button><button class="btn" value="ok">Dodaj z harmonogramem</button></div>`, f => {
    const rata = L.grosze(f.get('rata'));
    if (rata <= 0) throw new Error('Rata musi być większa od zera.');
    const z = { id: L.noweId('Z'), typ: f.get('typ'), nazwa: f.get('nazwa').trim(), wierzyciel: f.get('wierz').trim(), umowa: f.get('umowa').trim(),
      konto: f.get('konto'), rata, dzien: +f.get('dzien'), pierwsza: f.get('pierwsza'), liczbaRat: +f.get('n') };
    s.zobowiazania.push(z); const n = L.dopasuj(s).length; zapisz(); render();
    toast(`Dodano umowę${n ? ` · ${odm(n, 'ratę', 'raty', 'rat')} dopasowano do przelewów` : ''}`);
  });
}

function pobierz(nazwa, tekst) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([tekst], { type: 'text/csv;charset=utf-8' })), download: nazwa });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- render i zdarzenia ----------
const WIDOKI_F = { panel: vPanel, prognoza: vPrognoza, operacje: vOperacje, zobowiazania: vZobowiazania };
function render() {
  const nav = WIDOKI.map(([k, n, ic]) => `<a href="#${k}" ${k === widok ? 'aria-current="page"' : ''}>${ikona(ic)}<span>${n}</span></a>`).join('');
  $('#nav').innerHTML = nav; $('#tabs').innerHTML = nav;
  $('#tytul').textContent = WIDOKI.find(w => w[0] === widok)[1];
  $('#stan-na').textContent = `stan na ${dPL(L.DZIS)}`;
  document.querySelectorAll('#rola button').forEach(b => b.setAttribute('aria-checked', b.dataset.rola === s.rola));
  $('#widok').innerHTML = WIDOKI_F[widok]();
  document.querySelectorAll('.wykres').forEach(wykres);
}

function idz(w) { widok = WIDOKI_F[w] ? w : 'panel'; if (location.hash.slice(1) !== widok) history.replaceState(null, '', '#' + widok); render(); scrollTo(0, 0); }

const AKCJE = {
  'import': () => $('#plik').click(),
  'import-przyklad': async b => { const { plik } = PLIKI[+b.dataset.i]; await importTekstu(await tekstPliku(plik), plik.split('/').pop()); },
  'raty-przyklad': () => {
    const nowe = ZOBOWIAZANIA.filter(z => !s.zobowiazania.some(x => x.umowa === z.umowa));
    s.zobowiazania.push(...structuredClone(nowe)); const n = L.dopasuj(s); zapisz(); render();
    toast(`Dodano ${odm(nowe.length, 'umowę', 'umowy', 'umów')} · ${odm(n.length, 'rata powiązana', 'raty powiązane', 'rat powiązanych')} z przelewami z wyciągów`);
  },
  'od-zera': () => { s = { ...stanPoczatkowy(), rola: s.rola }; zapisz(); render(); toast('Czysty stan: salda z 30.11 i plan płatności. Zaimportuj wyciągi.'); },
  'pelne': async () => { const r = s.rola; s = await stanPelny(); s.rola = r; zapisz(); render(); toast('Przywrócono dane przykładowe'); },
  'dodaj-plan': oknoPlan,
  'dodaj-zob': oknoZob,
  'caly-okres': () => { tydzienDni = null; render(); },
  'eksport-prognoza': () => {
    const pr = L.prognoza(s), k = L.kwotaCSV;
    pobierz(trybProg === 'tyg' ? 'prognoza-tygodniowa.csv' : 'prognoza-dzienna.csv', trybProg === 'tyg'
      ? L.csv([['Od', 'Do', 'Stan', 'Wpływy plan', 'Wpływy wykonane', 'Wydatki plan', 'Wydatki wykonane', 'Saldo na koniec', 'Poniżej progu'],
        ...pr.tygodnie.map(w => [dPL(w.od), dPL(w.do), { zamkniety: 'zamknięty', biezacy: 'bieżący', przyszly: 'prognoza' }[w.stan], k(w.planWplywy), k(w.wykWplywy), k(w.planWydatki), k(w.wykWydatki), k(w.saldo), w.saldo < s.prog ? 'tak' : 'nie'])])
      : L.csv([['Data', 'Wykonane', 'Planowane', 'Saldo na koniec dnia'],
        ...pr.dni.map(d => [dPL(d.data), k(d.wykonane.reduce((a, o) => a + o.kwota, 0)), k(d.planowane.reduce((a, o) => a + o.kwota, 0)), k(d.saldo)])]));
  },
  'eksport-operacje': () => {
    const pl = L.planowane(s), pow = new Map(s.operacje.filter(o => o.powiazanie).map(o => [o.powiazanie, o]));
    pobierz('operacje.csv', L.csv([['Data', 'Rachunek', 'Status', 'Źródło', 'Opis', 'Kontrahent', 'Kwota', 'Powiązanie'],
      ...s.operacje.filter(o => o.status === 'wykonana').map(o => [dPL(o.data), konto(o.konto).nazwa, 'wykonana', o.plik || o.zrodlo, o.tytul, o.kontrahent, L.kwotaCSV(o.kwota), o.powiazanie ? pl.find(p => p.id === o.powiazanie)?.opis : '']),
      ...pl.map(p => [dPL(p.data), konto(p.konto).nazwa, pow.has(p.id) ? 'rozliczona przelewem' : 'planowana', p.zrodlo === 'rata' ? 'harmonogram rat' : 'wpis ręczny', p.opis, p.kontrahent, L.kwotaCSV(p.kwota), pow.has(p.id) ? 'przelew ' + dPL(pow.get(p.id).data) : ''])]));
  },
};

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-akcja],[data-idz],[data-tryb],[data-tydzien],[data-filtr],[data-usun],[data-usun-zob],[data-tak],[data-nie],#rola button');
  if (!b) return;
  try {
    if (b.dataset.akcja) await AKCJE[b.dataset.akcja](b);
    else if (b.dataset.idz) idz(b.dataset.idz);
    else if (b.dataset.tryb) { trybProg = b.dataset.tryb; if (trybProg === 'tyg') tydzienDni = null; render(); }
    else if (b.dataset.tydzien) { tydzienDni = b.dataset.tydzien; trybProg = 'dni'; if (widok !== 'prognoza') return idz('prognoza'); render(); $('.wykres').scrollIntoView({ block: 'nearest' }); }
    else if (b.dataset.filtr) { filtr = b.dataset.filtr; render(); }
    else if (b.dataset.usun) { s.operacje = s.operacje.filter(o => o.id !== b.dataset.usun); L.dopasuj(s); zapisz(); render(); toast('Usunięto pozycję'); }
    else if (b.dataset.tak || b.dataset.nie) {
      const o = s.operacje.find(x => x.id === (b.dataset.tak || b.dataset.nie));
      if (b.dataset.tak) o.powiazanie = b.dataset.plan;
      else { delete o.powiazanie; (o.odrzucone ||= []).push(b.dataset.plan); L.dopasuj(s); }
      zapisz(); render(); toast(b.dataset.tak ? 'Połączono – liczy się raz' : 'Przelew i pozycja planu liczą się osobno');
      $('#widok').focus({ preventScroll: true });
    }
    else if (b.dataset.usunZob) { const z = s.zobowiazania.find(x => x.id === b.dataset.usunZob); if (confirm(`Usunąć umowę „${z.nazwa}” razem z harmonogramem?`)) { s.zobowiazania = s.zobowiazania.filter(x => x !== z); L.dopasuj(s); zapisz(); render(); } }
    else if (b.dataset.rola) { s.rola = b.dataset.rola; zapisz(); render(); toast(`Zalogowano jako: ${wlasciciel() ? 'Właściciel' : 'Administracja'}${wlasciciel() ? '' : ' – bez zmiany progu i usuwania umów'}`); }
  } catch (err) { toast('Błąd: ' + esc(err.message)); }
});

document.addEventListener('change', e => {
  if (e.target.id === 'porownaj') { porownaj = e.target.checked; render(); }
  if (e.target.id === 'prog') {
    try { const g = L.grosze(e.target.value); if (g < 0) throw new Error(); s.prog = g; zapisz(); render(); toast(`Próg alertu: ${zl(g)}`); }
    catch { e.target.value = (s.prog / 100).toLocaleString('pl-PL'); toast('Nieprawidłowa kwota progu'); }
  }
});
$('#plik').addEventListener('change', async e => { const f = e.target.files[0]; if (f) await importTekstu(await f.text(), f.name); e.target.value = ''; });
document.addEventListener('dragover', e => { if (e.target.closest('#drop')) { e.preventDefault(); e.target.closest('#drop').classList.add('nad'); } });
document.addEventListener('dragleave', e => e.target.closest?.('#drop')?.classList.remove('nad'));
document.addEventListener('drop', async e => {
  if (!e.target.closest('#drop')) return;
  e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) await importTekstu(await f.text(), f.name);
});
addEventListener('hashchange', () => idz(location.hash.slice(1)));
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => document.querySelectorAll('.wykres').forEach(wykres), 120); });

await wczytaj();
idz(location.hash.slice(1) || 'panel');
