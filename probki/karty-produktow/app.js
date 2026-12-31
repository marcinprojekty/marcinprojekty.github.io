import * as D from './dane.js';
import { pump, chart } from './rysunek.js';
let G = null; // model 3D dochodzi po pierwszym rysowaniu strony

/* ---------- teksty panelu ---------- */
const T = {
  back: ['← Marcin – wszystkie projekty', '← Marcin – all projects'],
  demo: ['Projekt przykładowy, firma i dane zmyślone', 'Sample project, fictional company and data'],
  g1: ['Produkt', 'Product'], g2: ['Praca', 'Duty'], g3: ['Króćce i granice', 'Ports and limits'], g4: ['Wymiary', 'Dimensions'],
  title: ['Karty produktów B2B – projekt przykładowy', 'B2B product sheets – sample project'],
  products: ['Produkty', 'Products'], nav1: ['Produkty', 'Products'], nav2: ['Zapytania', 'Enquiries'],
  csv: ['Plik do sklepu (CSV)', 'Shop export (CSV)'], preview: ['Podgląd', 'Preview'], data: ['Dane', 'Data'],
  page: ['Strona', 'Page'], pdf: ['PDF', 'PDF'], google: ['Google', 'Google'],
  haslo: ['Dane wpisujesz raz. Powstają z nich strona, karta PDF i plik do sklepu, a zapytania trafiają do CRM.', 'Enter the data once. It becomes the web page, the PDF and the shop file. Enquiries go to the CRM.'],
  mat: ['Korpus', 'Casing'], media: ['Do czego', 'Used for'],
  q: ['Wydajność', 'Flow'], h: ['Podnoszenie', 'Head'], kw: ['Moc silnika', 'Motor power'], rpm: ['Obroty', 'Speed'], dn1: ['Ssawny DN', 'Suction DN'], dn2: ['Tłoczny DN', 'Discharge DN'],
  pn: ['Ciśnienie', 'Pressure'], tmax: ['Temperatura do', 'Max. liquid temp.'], kg: ['Masa', 'Weight'], L: ['Długość L', 'Length L'], H: ['Wysokość H', 'Height H'], price: ['Cena katalogowa', 'List price'],
  opis: ['Szkic opisu', 'Draft description'], opisInfo: ['Podkreślone liczby pochodzą z tabeli. W demie szkic składa szablon, we wdrożeniu może go pisać AI.', 'Underlined figures come from the table. Here a template writes the draft; in production it can be AI.'],
  approve: ['Opublikuj', 'Publish'], approved: ['Opublikowane', 'Published'], undo: ['Cofnij publikację', 'Unpublish'], fix: ['Najpierw popraw dane', 'Fix the data first'],
  reset: ['Przywróć dane przykładowe', 'Restore sample data'], print: ['Zapisz jako PDF', 'Save as PDF'],
  priceNone: ['Bez ceny', 'No price'], priceList: ['Cena katalogowa', 'List price'], priceDealer: ['Cena dystrybutora', 'Dealer price'], priceFor: ['Cena na karcie', 'Price on the sheet'],
  hidden: ['Ta wersja nie jest opublikowana. Klient jej nie widzi.', 'This version is not published. Customers cannot see it.'],
  seoT: ['Tytuł', 'Title'], seoD: ['Opis', 'Description'], chars: ['znaków', 'characters'], of: ['z', 'of'],
  day: ['Minął dzień', 'Next day'], dayN: ['Dzień', 'Day'], crmH: ['Zapytania', 'Enquiries'],
  crmP: ['Po 3 dniach bez odpowiedzi na wycenę czeka gotowe przypomnienie. Po 7 dniach sprawa się zamyka.', 'After 3 days without a reply to a quote, a follow-up is drafted. After 7 days the case closes.'],
  hCo: ['Firma', 'Company'], hProd: ['Zapytanie', 'Enquiry'], hWorth: ['Wartość', 'Value'], hWho: ['Prowadzi', 'Owner'], hWait: ['Czeka', 'Waiting'], turn: ['Model 3D, obróć przeciągając albo strzałkami', '3D model, drag or use the arrow keys to turn it'], goField: ['pokaż pole w danych', 'show the field'],
  sNew: ['Nowe', 'New'], sQuoted: ['Po wycenie', 'Quoted'], sWon: ['Wygrane', 'Won'], sSilent: ['Bez odpowiedzi', 'No reply'],
  send: ['Wyślij wycenę', 'Send quote'], win: ['Oznacz jako wygrane', 'Mark as won'], reply: ['Klient odpowiedział', 'Customer replied'], sTalk: ['W rozmowie', 'In talks'], again: ['Wróć do wyceny', 'Quote again'], nudge: ['Wyślij przypomnienie', 'Send follow-up'], lateL: ['Czeka na wycenę', 'Waiting for a quote'], draftL: ['Przypomnienie gotowe', 'Follow-up ready'], pdfBad: ['Kartę zapiszesz po poprawieniu danych.', 'Fix the data to save the sheet.'],
  logH: ['Dziennik', 'Log'],
  inOffers: ['w wycenach', 'in open quotes'], pcs: ['szt.', 'pcs'], simulated: ['W demie żadna wiadomość nie jest wysyłana.', 'No messages are sent in this demo.'],
};
let ui = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'pl';
const t = k => T[k][ui === 'pl' ? 0 : 1];

/* ---------- teksty karty dla klienta (3 języki) ---------- */
const C = {
  q: ['Wydajność', 'Flow rate', 'Förderstrom'], h: ['Wysokość podnoszenia', 'Head', 'Förderhöhe'], kw: ['Moc silnika', 'Motor power', 'Motorleistung'], rpm: ['Obroty', 'Speed', 'Drehzahl'],
  dn: ['Króćce', 'Connections', 'Anschlüsse'], pn: ['Ciśnienie robocze', 'Working pressure', 'Betriebsdruck'], tmax: ['Temperatura cieczy do', 'Liquid temperature up to', 'Medientemperatur bis'], kg: ['Masa', 'Weight', 'Gewicht'], mat: ['Korpus', 'Casing', 'Gehäuse'], media: ['Medium', 'Liquid', 'Medium'],
  curve: ['Charakterystyka', 'Performance curve', 'Kennlinie'], dims: ['Wymiary w mm', 'Dimensions in mm', 'Abmessungen in mm'], data: ['Dane techniczne', 'Technical data', 'Technische Daten'],
  duty: ['Sprawdź swój punkt pracy', 'Check your duty point', 'Betriebspunkt prüfen'], need: ['Potrzebuję', 'I need', 'Ich brauche'], at: ['przy', 'at', 'bei'],
  yes: ['Ten model wystarczy.', 'This model covers it.', 'Dieses Modell reicht aus.'], other: ['Lepiej pasuje', 'Better match:', 'Besser passt'], none: ['Żaden model z katalogu tego nie obejmuje. Zapytaj, dobierzemy inny.', 'No catalogue model covers this. Ask us and we will find one.', 'Kein Katalogmodell deckt das ab. Fragen Sie uns.'],
  ask: ['Zapytaj o cenę', 'Ask for a price', 'Preis anfragen'], co: ['Firma', 'Company', 'Firma'], qty: ['Sztuk', 'Quantity', 'Stückzahl'], land: ['Kraj', 'Country', 'Land'], go: ['Wyślij zapytanie', 'Send enquiry', 'Anfrage senden'],
  coErr: ['Wpisz nazwę firmy.', 'Enter your company name.', 'Bitte Firma eingeben.'], qtyErr: ['Wpisz liczbę od 1 do 999.', 'Enter a number from 1 to 999.', 'Bitte eine Zahl von 1 bis 999 eingeben.'],
  thanks: ['Dziękujemy, wrócimy z ceną.', 'Thank you, we will send you a price.', 'Danke, wir melden uns mit einem Preis.'], see: ['Zobacz to zapytanie w CRM', 'See this enquiry in the CRM', 'Diese Anfrage im CRM ansehen'],
  price: ['Cena netto', 'Net price', 'Nettopreis'], dealer: ['Cena dla dystrybutora, netto', 'Dealer price, net', 'Händlerpreis, netto'], sheet: ['Karta produktu', 'Data sheet', 'Datenblatt'], draft: ['Wersja robocza', 'Draft', 'Entwurf'],
  foot: ['Projekt przykładowy. Firma, produkty i ceny są zmyślone.', 'Sample project. The company, products and prices are fictional.', 'Beispielprojekt. Firma, Produkte und Preise sind frei erfunden.'],
};
const LAND = { PL: ['Polska', 'Poland', 'Polen'], DE: ['Niemcy', 'Germany', 'Deutschland'], GB: ['Wielka Brytania', 'United Kingdom', 'Großbritannien'] };

/* ---------- stan ---------- */
const KEY = 'nurowa-3';
const fresh = () => ({ list: D.seed(), leads: D.seedLeads() });
let db;
try { db = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { db = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* tryb prywatny */ } };
const S = { id: db.list.find(p => p.id === new URLSearchParams(location.search).get('p'))?.id || 'NP 50-160', mode: 'page', lang: ui, price: 'none', duty: {}, form: {}, sent: null, view: 'karty', phone: 'wynik' };
const $ = s => document.querySelector(s);
const cur = () => db.list.find(p => p.id === S.id);
const c = k => C[k][D.LANGS.indexOf(S.lang)];
// model trzyma ostatnią poprawną wartość, dopóki w polu jest błąd (także w połowie wpisywania)
const good = {};
function geo(p) {
  const g = good[p.id] ??= { ...D.seed().find(x => x.id === p.id) }, bad = new Set(D.check(p).map(e => e.f));
  for (const f of Object.keys(p)) if (!bad.has(f)) g[f] = p[f];
  return { ...g };
}
const esc = v => String(v).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const n = (v, d) => D.num(v, S.lang, d);
const opisz = (p, m) => D.describe(p, S.lang, m).join(' ').replace(/ (?=(m³\/h|m|kW|bar|°C|kg)[ ,.])|(?<=DN) /g, '\u00a0'); // liczba nie odrywa się od jednostki
const nu = (v, d) => D.num(v, ui, d);

const errText = (e, p) => ({
  brak: $('#f-' + e.f)?.value.trim() ? ['Wpisz liczbę.', 'Enter a number.'] : ['Brakuje wartości.', 'Value missing.'],
  zakres: e.v && [`Dozwolone od ${nu(e.v[0])} do ${nu(e.v[1])}.`, `Allowed: ${nu(e.v[0])} to ${nu(e.v[1])}.`],
  moc: [`Za słaby silnik: potrzeba co najmniej ${nu(e.v, 1)} kW. Literówka?`, `Motor too weak: it needs at least ${nu(e.v, 1)} kW. A typo?`],
  min: e.v && [`Za mało dla tej pompy, najmniej ${nu(e.v)} mm.`, `Too small for this pump, at least ${nu(e.v)} mm.`],
  max: e.v && [`Za dużo dla tej pompy, najwyżej ${nu(e.v)} mm.`, `Too large for this pump, ${nu(e.v)} mm at most.`],
  duzy: e.v && [`Nie zmieści się na korpusie, najwyżej DN ${nu(e.v)}.`, `Does not fit the casing, DN ${nu(e.v)} at most.`],
  dn: ['Tłoczny jest większy od ssawnego. Zamienione miejscami?', 'Discharge is larger than suction. Swapped?'],
}[e.c][ui === 'pl' ? 0 : 1]);

let toastT;
function toast(m) { const e = $('#powiadom'); e.textContent = m; e.classList.add('widac'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('widac'), 3200); }

/* ---------- lista ---------- */
const thumb = (p, w, h) => { const q = p && geo(p), u = q && G?.shot(q, w * 2, h * 2); return `<span class="mini" style="width:${w}px;height:${h}px">${u ? `<img src="${u}" alt="" width="${w}" height="${h}">` : q && G ? pump(q) : ''}</span>`; };
const errN = e => `${e} ${ui === 'pl' ? (e === 1 ? 'błąd' : e < 5 ? 'błędy' : 'błędów') : e === 1 ? 'error' : 'errors'}`;
function drawList() {
  $('#lista').innerHTML = db.list.map(p => {
    const e = D.check(p).length, off = D.LANGS.filter(l => !D.live(p, l));
    const st = e ? `<em>${errN(e)}</em>` : off.length ? `<em class="cicho">${ui === 'pl' ? 'bez' : 'no'} ${off.join(', ').toUpperCase()}</em>` : `${nu(p.q)} m³/h, ${nu(p.h)} m`;
    return `<li><button type="button" data-id="${p.id}" ${p.id === S.id ? 'aria-current="true"' : ''}>${thumb(p, 64, 50)}<span><b>${p.id}</b><small>${st}</small></span></button></li>`;
  }).join('');
}

/* ---------- formularz ---------- */
const GROUPS = [['g1', ['media', 'mat', 'price']], ['g2', ['q', 'h', 'kw', 'rpm']], ['g3', ['dn1', 'dn2', 'pn', 'tmax']], ['g4', ['L', 'H', 'kg']]];
const OPT = { media: ['woda', 'grzewcza', 'glikol'], mat: ['zeliwo', 'nierdzewna'] };
function drawForm() {
  const p = cur(), unit = Object.fromEntries(D.FIELDS);
  const field = f => OPT[f]
    ? `<div class="wiersz"><label for="f-${f}">${t(f)}</label><select id="f-${f}" data-f="${f}">${OPT[f].map(v => `<option value="${v}" ${p[f] === v ? 'selected' : ''}>${D.word(f + 'Name', v, ui)}</option>`).join('')}</select></div>`
    : `<div class="wiersz"><label for="f-${f}">${t(f)}</label><span class="wej"><input id="f-${f}" data-f="${f}" inputmode="decimal" autocomplete="off" value="${p[f] == null ? '' : String(p[f]).replace('.', ui === 'pl' ? ',' : '.')}" aria-describedby="e-${f}"><i>${unit[f] === 'zł' && ui === 'en' ? 'PLN' : unit[f] === 'DN' ? '' : unit[f] === '1/min' && ui === 'en' ? 'rpm' : unit[f]}</i></span><p class="blad" id="e-${f}" hidden></p></div>`;
  $('#dane').innerHTML = `<h2 id="dane-h">${ui === 'pl' ? 'Dane' : 'Data for'} ${p.id}</h2>
    ${GROUPS.map(([g, fs]) => `<fieldset><legend>${t(g)}</legend>${fs.map(field).join('')}</fieldset>`).join('')}
    <div id="szkic"></div><button type="button" class="link" id="reset">${t('reset')}</button><div id="stopka"></div>`;
  drawErrors(); drawDraft();
}
function drawErrors() {
  const p = cur(), errs = D.check(p);
  for (const [f] of D.FIELDS) {
    const e = errs.find(x => x.f === f), box = $('#e-' + f);
    box.hidden = !e; box.textContent = e ? errText(e, p) : '';
    $('#f-' + f).toggleAttribute('aria-invalid', !!e); if (e) $('#f-' + f).setAttribute('aria-invalid', 'true');
  }
}
function drawDraft() {
  const p = cur(), bad = D.check(p).length, on = D.live(p, S.lang), L = S.lang.toUpperCase();
  $('#szkic').innerHTML = `<h3>${t('opis')} ${L}</h3><p class="szkic" lang="${S.lang}">${opisz(p, x => `<u>${x}</u>`)}</p><p class="pomoc">${t('opisInfo')}</p>`;
  $('#stopka').innerHTML = `<button type="button" id="zatw" class="${on ? 'cichy' : 'glowny'}" ${bad ? 'disabled' : ''}>${bad ? `${t('fix')} (${errN(bad)})` : `${on ? t('undo') : t('approve')} ${L}`}</button>`;
}

/* ---------- podgląd ---------- */
const specs = p => [['q', `${n(p.q)} m³/h`], ['h', `${n(p.h)} m`], ['kw', `${n(p.kw)} kW`], ['rpm', `${n(p.rpm)} ${S.lang === 'en' ? 'rpm' : S.lang === 'de' ? 'min⁻¹' : 'obr./min'}`], ['dn', `DN ${n(p.dn1)} / DN ${n(p.dn2)}`], ['pn', `${n(p.pn)} bar`], ['tmax', `${n(p.tmax)} °C`], ['mat', D.word('matName', p.mat, S.lang)], ['media', D.word('mediaName', p.media, S.lang)], ['kg', `${n(p.kg)} kg`]];
const table = p => `<table><tbody>${specs(p).map(([k, v]) => `<tr><th scope="row">${c(k)}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;

function duty() {
  const q = D.parse(S.duty.q, S.lang), h = D.parse(S.duty.h, S.lang);
  if (!q || !h) return null;
  const p = cur(); return { q, h, ok: D.covers(p, q, h), best: D.pick(db.list, q, h, S.lang) };
}
function dutyMsg(d) {
  if (!d) return '';
  if (d.ok) return `<p class="werdykt ok">${c('yes')}</p>`;
  return d.best ? `<p class="werdykt">${c('other')} <button type="button" class="link" data-id="${d.best.id}">${d.best.id}</button></p>` : `<p class="werdykt">${c('none')}</p>`;
}
function drawChart() { const d = duty(); $('#wyk').innerHTML = chart(cur(), S.lang, c('curve'), d); $('#werdykt').innerHTML = dutyMsg(d); }

function sheet(p) {
  const q = geo(p), u = G?.shot(q, 1500, p.typ === 'poz' ? 1000 : 1500);
  return `<article class="sheet ${p.typ}" lang="${S.lang}"><div class="sheet-in"><header><b class="logo">${ZNAK}Nurowa</b><span>${D.check(p).length ? `<b class="robocza">${c('draft')}</b>` : c('sheet')}</span></header>
    <div class="sheet-gora"><div><h1>${p.id}</h1><p class="typ">${D.word('typName', p.typ, S.lang)}</p><p>${opisz(p)}</p>${S.price === 'none' ? '' : `<p class="cena">${c(S.price === 'dealer' ? 'dealer' : 'price')}<b>${D.money(p.price, S.lang, S.price)}</b></p>`}</div>${u ? `<img src="${u}" alt="">` : pump(q)}</div>
    <div class="dwa"><section><h2>${c('dims')}</h2>${pump(q, { dims: true })}</section><section><h2>${c('curve')}</h2>${chart(p, S.lang, c('curve'))}</section></div>
    <h2>${c('data')}</h2><div class="tab2">${table(p)}</div>
    <footer>${c('foot')}</footer></div></article>`;
}
const ZNAK = '<svg class="znak" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M15 1h7v13A10 10 0 1 1 12 4c1 0 2 .15 3 .45ZM12 10.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/></svg>';
function drawModel() {
  const p = geo(cur()), el = $('#model'); if (!el) return;
  if (G?.mount(el, p, { label: `${p.id}. ${t('turn')}` })) for (const b of el.querySelectorAll('.wymiar')) b.setAttribute('aria-label', `${b.textContent} mm, ${t('goField')}`);
  else if (G) el.innerHTML = pump(p, { dims: true });
}
function drawOut() {
  const p = cur(), box = $('#wynik'), bad = D.check(p).length;
  const warn = D.live(p, S.lang) ? '' : `<p class="ukryte">${t('hidden')}</p>`;
  if (S.mode === 'page') {
    box.innerHTML = `${warn}<article class="strona" lang="${S.lang}">
      <div class="scena s-${p.typ}"><div class="tytul"><h1>${p.id}</h1><p>${D.word('typName', p.typ, S.lang)}</p></div><div id="model"></div></div>
      <dl class="fakty">${[['q', 'm³/h'], ['h', 'm'], ['kw', 'kW']].map(([k, u]) => `<div data-p="${k}"><dt>${c(k)}</dt><dd>${n(p[k])} <small>${u}</small></dd></div>`).join('')}</dl>
      <div class="dol"><p class="wstep">${opisz(p)}</p><section class="tekst"><h2>${c('data')}</h2>${table(p)}</section>
      <section><h2>${c('duty')}</h2><div class="duty"><label>${c('need')} <span class="wej"><input id="d-q" inputmode="decimal" autocomplete="off" value="${esc(S.duty.q ?? '')}" placeholder="${n(p.q)}"><i>m³/h</i></span></label><label>${c('at')} <span class="wej"><input id="d-h" inputmode="decimal" autocomplete="off" value="${esc(S.duty.h ?? '')}" placeholder="${n(p.h)}"><i>m</i></span></label></div><div id="werdykt" aria-live="polite"></div><div id="wyk"></div></section></div>
      <section id="zap">${enquiry()}</section></article>`;
    drawModel();
    drawChart();
  } else if (S.mode === 'pdf') {
    box.innerHTML = `${warn}<div class="pdf-bar"><label for="cena">${t('priceFor')}</label><select id="cena">${[['none', 'priceNone'], ['list', 'priceList'], ['dealer', 'priceDealer']].map(([v, k]) => `<option value="${v}" ${S.price === v ? 'selected' : ''}>${t(k)}</option>`).join('')}</select><button type="button" id="drukuj" class="glowny" ${bad ? 'disabled' : ''}>${t('print')}</button>${bad ? `<p class="blad">${t('pdfBad')}</p>` : ''}</div>${sheet(p)}`;
  } else {
    const bar = (v, max) => `<span class="licz"><i style="--w:${Math.min(v / max, 1)}"></i>${v} ${t('of')} ${max} ${t('chars')}</span>`;
    box.innerHTML = `${warn}<div class="google">${[S.lang, ...D.LANGS.filter(l => l !== S.lang)].map(l => { const s = D.seo(p, l); return `<section><h2>${{ pl: ['Polski', 'Polish'], en: ['Angielski', 'English'], de: ['Niemiecki', 'German'] }[l][ui === 'pl' ? 0 : 1]}${D.live(p, l) ? '' : ` <small>${ui === 'pl' ? 'nieopublikowany' : 'not published'}</small>`}</h2><div class="wynik-g" lang="${l}"><p class="adres">nurowa.example${s.slug.replace(/\//g, ' › ')}</p><p class="tyt">${s.title}</p><p>${s.desc}</p></div><dl><dt>${t('seoT')}</dt><dd>${bar(s.title.length, 65)}</dd><dt>${t('seoD')}</dt><dd>${bar(s.desc.length, 160)}</dd></dl></section>`; }).join('')}</div>`;
  }
}
function enquiry() {
  if (S.sent) return `<div class="wyslane"><h2>${c('thanks')}</h2><button type="button" class="link" id="do-crm">${c('see')}</button></div>`;
  const def = S.form.land || { pl: 'PL', de: 'DE', en: 'GB' }[S.lang], off = D.live(cur(), S.lang) ? '' : 'disabled', i = D.LANGS.indexOf(S.lang);
  return `<h2>${c('ask')}</h2><form id="form" novalidate><div class="pole szer"><label for="z-co">${c('co')}</label><input id="z-co" value="${esc(S.form.co ?? '')}" maxlength="60" autocomplete="organization" aria-describedby="ze-co"><p class="blad" id="ze-co" hidden>${c('coErr')}</p></div><div class="pole"><label for="z-qty">${c('qty')}</label><input id="z-qty" inputmode="numeric" value="${esc(S.form.qty ?? 1)}" maxlength="3" aria-describedby="ze-qty"><p class="blad" id="ze-qty" hidden>${c('qtyErr')}</p></div><div class="pole"><label for="z-land">${c('land')}</label><select id="z-land">${Object.entries(LAND).map(([k, v]) => `<option value="${k}" ${k === def ? 'selected' : ''}>${v[i]}</option>`).join('')}</select></div><button class="glowny" ${off}>${c('go')}</button></form>`;
}

/* ---------- CRM ---------- */
const LOG = {
  new: [w => `Nowe zapytanie. Przydzielone: ${w}.`, w => `New enquiry. Assigned to ${w}.`],
  quoted: [w => `Wycena wysłana, ${w}. Przypomnienie za 3 dni.`, w => `Quote sent by ${w}. Reminder in 3 days.`],
  talk: [w => `Klient odpowiedział. Dalej prowadzi ${w}, bez przypomnień.`, w => `Customer replied. ${w} takes over, no reminders.`],
  won: [() => 'Wygrane. Przypomnienia wyłączone.', () => 'Won. Reminders switched off.'],
  late: [w => `Minął dzień bez wyceny. Zajmuje się tym ${w}.`, w => `One day without a quote. ${w} alerted.`],
  nudged: [w => `Przypomnienie wysłane, ${w}.`, w => `Follow-up sent by ${w}.`],
  remind: [w => `3 dni bez odpowiedzi. Przypomnienie gotowe do wysłania, ${w}.`, w => `3 days without a reply. Follow-up drafted for ${w}.`],
  silent: [() => '7 dni bez odpowiedzi. Zapytanie zamknięte.', () => '7 days without a reply. Enquiry closed.'],
};
const worth = l => l.price ?? (db.list.find(p => p.id === l.prod)?.price || 0) * l.qty;
function drawCrm(hot) {
  const s = db.leads, i = ui === 'pl' ? 0 : 1, price = worth;
  const open = s.items.filter(l => l.st === 'quoted' || l.st === 'talk').reduce((a, l) => a + price(l), 0);
  const age = l => { const d = s.day - l.since; return d <= 0 ? (i ? 'today' : 'dziś') : i ? `${d} day${d > 1 ? 's' : ''}` : `${d} ${d === 1 ? 'dzień' : 'dni'}`; };
  // 7 dni sprawy: trzeci to przypomnienie, siódmy zamyka
  const lont = l => l.st === 'quoted' ? `<span class="lont" aria-hidden="true">${Array.from({ length: D.CLOSE_AFTER }, (_, k) => `<i class="${k < s.day - l.since ? 'byl' : ''} ${k === D.REMIND_AFTER - 1 ? 'prog' : ''}"></i>`).join('')}</span>` : '';
  const act = { new: ['quoted', 'send'], quoted: ['talk', 'reply'], talk: ['won', 'win'], silent: ['quoted', 'again'] };
  const row = l => `<tr class="${hot === l.id ? 'swiezy' : ''}" data-lead="${l.id}"><th scope="row">${esc(l.co)}<small>${LAND[l.land][i]}</small></th><td class="co-chce"><div>${thumb(db.list.find(p => p.id === l.prod), 48, 38)}<span>${esc(l.prod)}<small>${l.qty} ${i && l.qty === 1 ? 'pc' : t('pcs')}</small></span></div></td><td class="liczba">${D.money(price(l), ui)}</td><td class="kto">${D.owner(l.land)}</td><td class="wiek">${l.st === 'won' ? '' : age(l)}${lont(l)}${l.late ? `<small class="upom">${t('lateL')}</small>` : ''}</td><td class="akcja">${act[l.st] ? `<button type="button" class="${l.st === 'new' ? 'glowny' : 'cichy'}" data-move="${act[l.st][0]}">${t(act[l.st][1])}</button>` : ''}</td></tr>${l.reminded ? `<tr class="przyp" data-lead="${l.id}"><td colspan="6"><div><p><b>${t('draftL')}.</b> ${esc(D.followUp(l))}</p><button type="button" class="glowny" data-nudge>${t('nudge')}</button></div></td></tr>` : ''}`;
  $('#crm').innerHTML = `<div class="crm-gora"><div><h1>${t('crmH')}</h1><p>${t('crmP')}</p></div><p class="suma"><b>${D.money(open, ui)}</b>${t('inOffers')}</p></div>
    <table class="sprawy"><thead><tr>${['hCo', 'hProd', 'hWorth', 'hWho', 'hWait'].map(k => `<th scope="col" class="${k}">${t(k)}</th>`).join('')}<td></td></tr></thead>
    ${[['new', 'sNew'], ['quoted', 'sQuoted'], ['talk', 'sTalk'], ['won', 'sWon'], ['silent', 'sSilent']].map(([st, k]) => {
      const it = s.items.filter(l => l.st === st);
      return `<tbody><tr class="etap"><th colspan="6" scope="rowgroup">${t(k)} <span>${it.length}</span></th></tr>${it.map(row).join('')}</tbody>`;
    }).join('')}</table>
    <section class="dziennik" aria-live="polite"><div class="zegar"><h2>${t('dayN')} ${s.day + 1}</h2><button type="button" class="cichy" id="dzien">${t('day')}</button></div><h3>${t('logH')}</h3><ol>${s.log.slice(0, 12).map(l => `<li><span>${t('dayN')} ${l.day + 1}</span><div><b>${esc(l.co)}</b><p>${LOG[l.c][i](l.who)}</p></div></li>`).join('')}</ol><p class="pomoc">${t('simulated')}</p><button type="button" class="link" id="reset2">${t('reset')}</button></section>`;
}

/* ---------- całość ---------- */
function press(root, attr, val) { root.querySelectorAll(`[data-${attr}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === val)); }
function drawShell() {
  document.documentElement.lang = ui; document.body.dataset.v = S.view; document.title = t('title');
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  document.querySelectorAll('.csv').forEach(b => { b.textContent = t('csv'); });
  const fresh = db.leads.items.filter(l => l.st === 'new' || l.reminded).length;
  $('#nav').innerHTML = [['karty', 'nav1'], ['crm', 'nav2']].map(([v, k]) => `<button type="button" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${t(k)}${v === 'crm' && fresh ? ` <span>${fresh}</span>` : ''}</button>`).join('');
  $('#tryb').innerHTML = [['page', 'page'], ['pdf', 'pdf'], ['google', 'google']].map(([v, k]) => `<button type="button" data-mode="${v}">${t(k)}</button>`).join('');
  $('#jez').innerHTML = D.LANGS.map(l => `<button type="button" data-l="${l}">${l.toUpperCase()}</button>`).join('');
  $('#strona-tel [data-m=wynik]').textContent = t('preview'); $('#strona-tel [data-m=dane]').textContent = t('data');
  press($('#ui'), 'ui', ui); press($('#tryb'), 'mode', S.mode); press($('#jez'), 'l', S.lang); press($('#strona-tel'), 'm', S.phone);
  $('#karty').hidden = S.view !== 'karty'; $('#crm').hidden = S.view !== 'crm'; $('#karty').dataset.tel = S.phone;
}
function draw() { drawShell(); if (S.view === 'karty') { drawList(); drawForm(); drawOut(); centre(); } else drawCrm(); }
function open(id) { S.id = id; $('.wynik').scrollTop = 0; $('#dane').scrollTop = 0; S.sent = null; S.duty = S.duty.q && S.duty.h ? S.duty : {}; draw(); }
function centre() { const u = $('#lista'), a = u.querySelector('[aria-current]'); if (a) u.scrollLeft = a.offsetLeft - u.offsetLeft - (u.clientWidth - a.offsetWidth) / 2; }
function reset() { db = fresh(); S.sent = null; save(); draw(); toast(ui === 'pl' ? 'Dane przykładowe przywrócone.' : 'Sample data restored.'); }
function toCrm(id) { S.view = 'crm'; draw(); if (id) drawCrm(id); scrollTo(0, 0); }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.dim) { S.phone = 'dane'; press($('#strona-tel'), 'm', 'dane'); $('#karty').dataset.tel = 'dane'; const f = $('#f-' + d.dim); f.focus(); f.select(); f.scrollIntoView({ block: 'center' }); }
  else if (d.id) { const fromPage = b.closest('#wynik'); open(d.id); if (fromPage) $('#wynik').scrollIntoView({ block: 'start' }); $(`#lista [data-id="${d.id}"]`)?.focus({ preventScroll: true }); }
  else if (d.v) { S.view = d.v; draw(); $(`#nav [data-v=${d.v}]`).focus(); }
  else if (d.ui) { ui = d.ui; if (S.lang !== 'de') S.lang = ui; draw(); }
  else if (d.mode) { S.mode = d.mode; press($('#tryb'), 'mode', S.mode); drawOut(); $('.wynik').scrollTop = 0; if ($('#wynik').getBoundingClientRect().top < 0) $('#wynik').scrollIntoView(); }
  else if (d.l) { S.lang = d.l; press($('#jez'), 'l', S.lang); drawDraft(); drawOut(); }
  else if (d.m) { S.phone = d.m; press($('#strona-tel'), 'm', d.m); $('#karty').dataset.tel = d.m; }
  else if (b.id === 'zatw') { const p = cur(); p.ok[S.lang] = !p.ok[S.lang]; save(); drawList(); drawDraft(); drawOut(); $('#zatw').focus(); toast(`${p.id} ${S.lang.toUpperCase()}: ${p.ok[S.lang] ? t('approved').toLowerCase() : ui === 'pl' ? 'ukryte przed klientem' : 'hidden from customers'}.`); }
  else if (b.id === 'reset' || b.id === 'reset2') reset();
  else if (b.id === 'drukuj') printSheet();
  else if (b.matches('.csv')) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([D.csv(db.list)], { type: 'text/csv' })); a.download = 'nurowa.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
  else if (b.id === 'do-crm') toCrm(S.sent);
  else if (b.id === 'dzien') { db.leads = D.nextDay(db.leads); save(); drawShell(); drawCrm(); $('#dzien').focus(); }
  else if ('nudge' in d) { const id = +b.closest('[data-lead]').dataset.lead; db.leads = D.nudge(db.leads, id); save(); drawShell(); drawCrm(id); $(`[data-lead="${id}"] button`)?.focus(); }
  else if (d.move) { const id = +b.closest('[data-lead]').dataset.lead; db.leads = D.move(db.leads, id, d.move, d.move === 'quoted' ? (db.list.find(p => p.id === db.leads.items.find(i => i.id === id).prod)?.price || 0) * db.leads.items.find(i => i.id === id).qty : undefined); save(); drawShell(); drawCrm(id); $(`[data-lead="${id}"] button, #dzien`)?.focus(); }
});
let errT;
document.addEventListener('focusout', e => { if (e.target.dataset?.f && e.target.isConnected) drawErrors(); });
document.addEventListener('input', e => {
  const f = e.target.dataset.f, p = cur();
  if (/^z-/.test(e.target.id)) { S.form[e.target.id.slice(2)] = e.target.value; return; }
  if (e.target.id === 'd-q' || e.target.id === 'd-h') { S.duty[e.target.id.slice(2)] = e.target.value; drawChart(); return; }
  if (e.target.id === 'cena') { S.price = e.target.value; drawOut(); $('#cena').focus(); return; }
  if (!f) return;
  const v = e.target.tagName === 'SELECT' ? e.target.value : D.parse(e.target.value, ui);
  if (p[f] === v) return drawErrors();
  p[f] = v;
  p.ok = { pl: false, en: false, de: false }; // zmiana danych wymaga ponownego zatwierdzenia
  save(); drawList(); drawDraft(); drawOut();
  clearTimeout(errT); if (D.check(p).some(x => x.f === f)) errT = setTimeout(drawErrors, 700); else drawErrors(); // błąd dopiero po chwili ciszy
});
document.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id !== 'form' || !D.live(cur(), S.lang)) return;
  const co = $('#z-co'), qty = $('#z-qty'), q = D.parse(qty.value, S.lang), okC = co.value.trim() !== '', okQ = Number.isInteger(q) && q >= 1 && q <= 999;
  for (const [el, ok] of [[co, okC], [qty, okQ]]) { el.setAttribute('aria-invalid', !ok); el.parentElement.querySelector('.blad').hidden = ok; }
  if (!okC) return co.focus(); if (!okQ) return qty.focus();
  S.sent = db.leads.next; S.form = {};
  db.leads = D.addLead(db.leads, { co: co.value.trim(), qty: q, land: $('#z-land').value, prod: S.id });
  save(); drawShell(); $('#zap').innerHTML = enquiry(); $('#do-crm').focus({ preventScroll: true });
});
function fillPrint() { if (S.view !== 'karty') return; $('#druk').innerHTML = sheet(cur()); }
function printSheet() { const old = document.title; document.title = `${S.id.replace(/ /g, '-')}_${S.lang.toUpperCase()}`; fillPrint(); print(); document.title = old; }
addEventListener('beforeprint', fillPrint);
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { db = JSON.parse(e.newValue); draw(); } });
// pole w tabeli i ta sama wielkość na podglądzie podświetlają się razem
const link = f => { G?.mark(f); document.querySelectorAll('[data-p]').forEach(e => e.classList.toggle('on', e.dataset.p === f)); };
document.addEventListener('focusin', e => link(e.target.dataset?.f));
document.addEventListener('pointerover', e => { const d = e.target.closest?.('.wymiar')?.dataset.dim; if (d) G?.mark(d); else if (e.target.closest?.('#model')) G?.mark(document.activeElement?.dataset.f); });
draw();
Promise.all([import('./model3d.js'), document.fonts.load('600 40px "Hanken Grotesk"')]).then(([m]) => {
  G = m; if (!m.init()) { G = { shot: () => '', mount: () => false, mark() {} }; }
  else m.drag(document);
  drawModel(); if (S.view === 'karty') drawList(); else drawCrm(); if (S.mode === 'pdf') drawOut();
}).catch(() => { G = { shot: () => '', mount: () => false, mark() {} }; drawModel(); });
