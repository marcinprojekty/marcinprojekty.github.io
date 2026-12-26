"use strict";
/* Kalkulator ogrodzenia. Strona ustawia wcześniej KALKULATOR: { firma, naglowek, tytul, pasek, zrodlo?, autor }.
   firma nadpisuje poniższe przykładowe ceny; firma.ceny: „przykładowe” | „z cennika” | „brak” (pokaz zaczyna się bez ceny). */
const F = { przeslo: 2, ceny: "przykładowe", montazJednostka: "przęsło",
  wys: [{ m: 1, plyty: 2, komplet: 160, slup: 55, montaz: 65 }, { m: 1.5, plyty: 3, komplet: 215, slup: 60, montaz: 95 },
        { m: 2, plyty: 4, komplet: 275, slup: 70, montaz: 125 }, { m: 2.5, plyty: 5, komplet: 380, slup: 125, montaz: 175 }], ...KALKULATOR.firma };
const MAKS_M = 2000; // dłuższe ogrodzenie firma wycenia sama
// Wzór i kolor zmieniają tylko rysunek i treść zapytania, nie cenę.
const WZORY = [["lupek", "Łupek"], ["cegla", "Cegła"], ["deska", "Deska"], ["gladka", "Gładka"]];
const BARWY = [["grafit", "grafitowy"], ["szary", "szary"], ["piaskowy", "piaskowy"], ["brazowy", "brązowy"], ["ceglany", "ceglany"]];

document.body.insertAdjacentHTML("beforeend", `
<div class="pasek"><span>${KALKULATOR.pasek}</span>
  <span class="wariant"><span id="wariant-opis">Wariant pokazu:</span>
    <span class="para" role="group" aria-labelledby="wariant-opis"><button type="button" id="z-cena" aria-pressed="true">z ceną</button><button type="button" id="bez-ceny" aria-pressed="false">bez ceny</button></span></span>
</div>
<main>
  <section class="scena" aria-label="Podgląd i cena">
    <header>
      <p class="firma" id="firma">${KALKULATOR.naglowek}</p>
      <h1>Ile będzie kosztować Twoje ogrodzenie?</h1>
    </header>
    <canvas id="rysunek" role="img"></canvas>
    <div class="cena">
      <div>
        <p class="suma" id="suma" aria-hidden="true"></p>
        <p class="suma-opis" id="suma-opis"></p>
        <p class="ukryte" id="suma-czytnik" aria-live="polite"></p>
      </div>
      <div class="para" role="group" aria-label="Sposób pokazania ceny" id="vat"><button type="button" id="netto" aria-pressed="false">netto</button><button type="button" id="brutto" aria-pressed="true">brutto</button></div>
    </div>
  </section>
  <div class="panel">
    <p class="opis">Podaj długość i wysokość. Od razu zobaczysz liczbę przęseł i orientacyjną cenę, a zapytanie wyślesz jednym kliknięciem – bez dzwonienia.</p>
    <section aria-labelledby="t-wym">
      <h2 id="t-wym">Wymiary</h2>
      <fieldset>
        <label class="etykieta" for="dlugosc">Długość ogrodzenia</label>
        <div class="dlugosc">
          <input type="range" id="suwak" min="2" max="200" step="1" value="40" aria-label="Długość ogrodzenia – suwak">
          <span class="liczba"><input type="number" id="dlugosc" min="1" max="${MAKS_M}" step="0.5" value="40" inputmode="decimal" aria-describedby="przesla-opis"> m</span>
        </div>
        <p class="podpowiedz" id="przesla-opis"></p>
      </fieldset>
      <fieldset>
        <legend>Wysokość</legend>
        <div class="wybor" id="wysokosci">${F.wys.map((w, i) => `<label><input type="radio" name="wys" value="${i}"${w.m === 2 || (i === F.wys.length - 1 && !F.wys.some((x) => x.m === 2)) ? " checked" : ""}><span>${metry(w.m)}<small>${ile(w.plyty)} ${odmiana(w.plyty, "płyta", "płyty", "płyt")}</small></span></label>`).join("")}</div>
      </fieldset>
    </section>
    <section aria-labelledby="t-wyg">
      <h2 id="t-wyg">Wygląd płyt</h2>
      <fieldset>
        <legend>Wzór</legend>
        <div class="wybor wzory">${WZORY.map(([k, n], i) => `<label><input type="radio" name="wzor" value="${k}"${i ? "" : " checked"}><span><canvas width="168" height="112" data-wzor="${k}"></canvas>${n}</span></label>`).join("")}</div>
      </fieldset>
      <fieldset>
        <legend>Kolor: <b id="kolor-nazwa"></b></legend>
        <div class="kolory">${BARWY.map(([k, n], i) => `<label title="${n}"><input type="radio" name="kolor" value="${k}" aria-label="${n}"${i ? "" : " checked"}><span style="background:rgb(${Rysunek.KOLORY[k]})"></span></label>`).join("")}</div>
        <p class="podpowiedz">Cena orientacyjna nie uwzględnia wzoru i koloru płyt.</p>
      </fieldset>
    </section>
    <section aria-labelledby="t-dod">
      <h2 id="t-dod">Brama, furtka, montaż</h2>
      <label class="przelacznik"><input type="checkbox" id="brama"> <span><b>Brama wjazdowa 4 m</b><small>stalowa, dwuskrzydłowa, wycena osobno</small></span></label>
      <label class="przelacznik"><input type="checkbox" id="furtka"> <span><b>Furtka 1 m</b><small>stalowa, wycena osobno</small></span></label>
      <label class="przelacznik"><input type="checkbox" id="montaz"> <span><b>Z montażem</b><small id="montaz-opis"></small></span></label>
      <p class="podpowiedz" id="brama-opis" hidden>Długość ogrodzenia podaj bez bramy i furtki. Stoją na własnych słupkach stalowych, których nie ma w liczbie słupków betonowych.</p>
    </section>
    <section aria-labelledby="t-cena">
      <h2 id="t-cena">Zestawienie</h2>
      <dl id="rozbicie"></dl>
      <p class="podpowiedz" id="uwaga-cena"></p>
      <details><summary>Jak to liczymy</summary><p id="jak-liczymy"></p></details>
    </section>
    <section aria-labelledby="t-zap">
      <h2 id="t-zap">Zapytanie</h2>
      <form id="zapytanie" novalidate>
        <div class="pola">
          <div><label class="etykieta" for="imie">Imię</label><input type="text" id="imie" autocomplete="given-name" required aria-describedby="imie-blad"><p class="blad" id="imie-blad"></p></div>
          <div><label class="etykieta" for="telefon">Telefon</label><input type="tel" id="telefon" autocomplete="tel" inputmode="tel" required aria-describedby="telefon-blad"><p class="blad" id="telefon-blad"></p></div>
          <div class="cala"><label class="etykieta" for="miejsce">Miejscowość <small>do wyceny transportu, nieobowiązkowo</small></label><input type="text" id="miejsce" autocomplete="address-level2"></div>
        </div>
        <button class="glowny" type="submit" id="wyslij">Wyślij zapytanie</button>
        <div id="po-wyslaniu" hidden>
          <p class="ok" role="status">Tak wyglądałaby wiadomość, którą firma dostaje na maila – z kompletem danych, bez dopytywania:</p>
          <p class="podglad" id="podglad"></p>
        </div>
      </form>
    </section>
    <footer>
      <p id="zrodlo"></p>
      <p>${KALKULATOR.autor} · <a href="https://marcinprojekty.github.io/">marcinprojekty.github.io</a></p>
    </footer>
  </div>
</main>`);

const VAT = 0.23, $ = (id) => document.getElementById(id), wybrany = (n) => document.querySelector(`input[name=${n}]:checked`).value;
const zl = (n) => new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN", maximumFractionDigits: 0 }).format(n);
// W zestawieniu i zapytaniu pokazujemy grosze, gdy kwota nie jest pełna – inaczej „20 × 338 zł” nie daje sumy obok.
const zlGr = (n) => { const v = Math.round(n * 100) / 100; return Number.isInteger(v) ? zl(v) : new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" }).format(v); };
function metry(n) { return ile(n) + "\u00a0m"; }
function ile(n) { return String(n).replace(".", ","); }
function odmiana(n, a, b, c) { return n === 1 ? a : n % 1 ? b : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? b : c; }
let brutto = true, zCena = F.ceny !== "brak";
document.title = KALKULATOR.tytul;

const rysuj = Rysunek.start($("rysunek"));
function probki() { const k = wybrany("kolor"); $("kolor-nazwa").textContent = BARWY.find((b) => b[0] === k)[1]; for (const c of document.querySelectorAll("[data-wzor]")) Rysunek.probka(c, c.dataset.wzor, k); }

// Cena przewija się do nowej wartości; kolejna zmiana rusza z liczby, którą widać.
let widac = 0, licznik = 0;
function przewin(cel, przed) {
  const od = widac, t0 = performance.now(); cancelAnimationFrame(licznik);
  const krok = (t) => { const p = matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden ? 1 : Math.max(0, Math.min(1, (t - t0) / 260)); widac = p < 1 ? od + (cel - od) * (1 - (1 - p) ** 3) : cel; $("suma").textContent = przed + zl(widac); if (p < 1) licznik = requestAnimationFrame(krok); };
  krok(t0);
}

function licz() {
  const L = Math.max(0, parseFloat(String($("dlugosc").value).replace(",", ".")) || 0);
  const w = F.wys[+wybrany("wys")], brama = $("brama").checked, furtka = $("furtka").checked;
  const wzor = WZORY.find((x) => x[0] === wybrany("wzor"))[1].toLowerCase(), kolor = BARWY.find((x) => x[0] === wybrany("kolor"))[1];
  const cena = zCena && L <= MAKS_M;
  const n = Math.ceil(L / F.przeslo - 1e-9), chceMontaz = $("montaz").checked, liczMontaz = chceMontaz && cena && !!w.montaz;
  const material = n * w.komplet + (n ? w.slup : 0), montaz = liczMontaz ? n * w.montaz : 0;
  const mnoznik = brutto ? 1 + VAT : 1, razem = (material + montaz) * mnoznik;
  const przesel = `${n} ${odmiana(n, "przęsło", "przęsła", "przęseł")}`, slupkow = `${n + 1} ${odmiana(n + 1, "słupek", "słupki", "słupków")}`;
  const opisWymiarow = `${metry(L)} ogrodzenia o wysokości ${metry(w.m)}${chceMontaz ? " z montażem" : ""}`;
  $("przesla-opis").textContent = n ? `${przesel} po ${metry(F.przeslo)} i ${slupkow}` : "Podaj długość ogrodzenia.";
  $("montaz-opis").textContent = cena && w.montaz ? `${zl(w.montaz)} netto za ${F.montazJednostka} przy wysokości ${metry(w.m)}` : "wycenę montażu firma podaje w odpowiedzi";
  $("brama-opis").hidden = !brama && !furtka;
  $("vat").hidden = !cena;
  $("wyslij").textContent = cena ? "Wyślij zapytanie z tą wyceną" : "Wyślij zapytanie z tymi wymiarami";
  const dodatki = (brama ? "<dt>Brama wjazdowa 4 m</dt><dd>wycena osobno</dd>" : "") + (furtka ? "<dt>Furtka 1 m</dt><dd>wycena osobno</dd>" : "");
  if (cena) {
    const przed = F.cenyOd ? "od " : "";
    przewin(razem, przed);
    $("suma-opis").textContent = `${brutto ? "brutto" : "netto"} · ${opisWymiarow}${chceMontaz && !liczMontaz ? " (montaż wyceniany osobno)" : ""}`;
    $("suma-czytnik").textContent = `${przed}${zl(razem)} ${brutto ? "brutto" : "netto"}`;
    $("rozbicie").innerHTML = `<dt>Przęsła (${n} × ${zlGr(w.komplet * mnoznik)})</dt><dd>${zlGr(n * w.komplet * mnoznik)}</dd>
      <dt>Słupek końcowy</dt><dd>${zlGr((n ? w.slup : 0) * mnoznik)}</dd>${liczMontaz ? `<dt>Montaż (${n} × ${zlGr(w.montaz * mnoznik)})</dt><dd>${zlGr(montaz * mnoznik)}</dd>` : ""}
      <dt class="razem">Razem ${brutto ? "brutto" : "netto"}</dt><dd class="razem">${zlGr(razem)}</dd>${dodatki}`;
    $("uwaga-cena").textContent = "Cena orientacyjna. Transport wyceniamy osobno po podaniu miejscowości. Przy bramie lub furtce ostateczną liczbę przęseł potwierdzamy przy pomiarze.";
  } else {
    cancelAnimationFrame(licznik);
    $("suma").textContent = $("suma-czytnik").textContent = przesel;
    $("suma-opis").textContent = opisWymiarow + (zCena ? " · wycena indywidualna" : "");
    $("rozbicie").innerHTML = `<dt>Przęsła po ${metry(F.przeslo)}</dt><dd>${n}</dd><dt>Słupki</dt><dd>${n + 1}</dd><dt>Płyty</dt><dd>${ile(n * w.plyty)}</dd>
      <dt class="razem">Cena</dt><dd class="razem">w odpowiedzi od firmy</dd>${dodatki}`;
    $("uwaga-cena").textContent = zCena ? `Przy długości powyżej ${metry(MAKS_M)} przygotujemy wycenę indywidualną. Wyślij zapytanie z tymi wymiarami.` : "W tym wariancie klient nie widzi cen. Wysyła zapytanie z gotowym zestawieniem, a cenę dostaje od firmy.";
  }
  $("zrodlo").textContent = KALKULATOR.zrodlo || (!zCena ? "Wariant bez ceny: cennik zostaje u firmy."
    : F.ceny === "z cennika" ? `Ceny z cennika na ${F.zrodlo} (odczyt ${F.odczyt}), netto + 23% VAT.` : "Ceny w wariancie z ceną są przykładowe – w prawdziwej wersji będą z cennika firmy.") + " Wzory i kolory na rysunku są przykładowe.";
  $("jak-liczymy").textContent = `Długość dzielimy na przęsła po ${metry(F.przeslo)} i zaokrąglamy w górę. Każde przęsło to komplet: ${ile(w.plyty)} ${odmiana(w.plyty, "płyta", "płyty", "płyt")} i słupek. Na końcu dochodzi jeden słupek zamykający. Podmurówka na rysunku jest poglądowa i nie wchodzi w tę cenę.`;
  $("rysunek").setAttribute("aria-label", n ? `Rysunek ogrodzenia: ${przesel}, ${slupkow}, wysokość ${metry(w.m)}, wzór ${wzor}, kolor ${kolor}${brama ? ", z bramą" : ""}${furtka ? ", z furtką" : ""}` : "Rysunek pojawi się po podaniu długości");
  rysuj({ n: Math.min(n, 1000), L: Math.min(L, 1000 * F.przeslo), przeslo: F.przeslo, h: w.m, plyty: w.plyty, wzor: wybrany("wzor"), kolor: wybrany("kolor"), brama, furtka, opisL: metry(L), opisH: metry(w.m) });
  return { L, w, n, cena, chceMontaz, przesel, slupkow, netto: material + montaz, wzor, kolor, brama, furtka };
}

for (const el of document.querySelectorAll("#dlugosc, .panel input[type=checkbox], .panel input[type=radio]")) el.addEventListener("input", () => { if (el === $("dlugosc")) $("suwak").value = el.value; if (el.name === "kolor") probki(); licz(); });
$("suwak").addEventListener("input", () => { $("dlugosc").value = $("suwak").value; licz(); });
const wariant = (czy) => { zCena = czy; $("z-cena").setAttribute("aria-pressed", String(czy)); $("bez-ceny").setAttribute("aria-pressed", String(!czy)); licz(); };
$("z-cena").addEventListener("click", () => wariant(true));
$("bez-ceny").addEventListener("click", () => wariant(false));
for (const [id, czy] of [["netto", false], ["brutto", true]]) $(id).addEventListener("click", () => { brutto = czy; $("netto").setAttribute("aria-pressed", String(!czy)); $("brutto").setAttribute("aria-pressed", String(czy)); licz(); });

// Imię: co najmniej 2 litery. Telefon: 9 cyfr (także z +48) albo numer zagraniczny z „+”.
const POLA = {
  imie: (v) => (v.match(/\p{L}/gu) || []).length >= 2 ? "" : "Wpisz imię, żeby firma wiedziała, do kogo dzwoni.",
  telefon: (v) => { const c = v.replace(/[\s().-]/g, ""); return /^(\+48|0048)?\d{9}$/.test(c) || /^(\+|00)(?!48)\d{8,15}$/.test(c) ? "" : v ? "Sprawdź numer: potrzebne jest 9 cyfr, np. 600 100 200." : "Wpisz numer telefonu, żeby firma mogła oddzwonić."; }
};
function sprawdz(id) { const b = POLA[id]($(id).value.trim()); $(id + "-blad").textContent = b; $(id).setAttribute("aria-invalid", String(!!b)); return !b; }
for (const id in POLA) { $(id).addEventListener("input", () => { if ($(id).getAttribute("aria-invalid") === "true") sprawdz(id); }); }
$("zapytanie").addEventListener("submit", (e) => {
  e.preventDefault();
  const d = licz(), zle = Object.keys(POLA).filter((id) => !sprawdz(id));
  if (!d.n) zle.unshift("dlugosc");
  if (zle.length) { $("po-wyslaniu").hidden = true; $(zle[0]).focus(); return; }
  $("podglad").textContent = `Nowe zapytanie ze strony

Ogrodzenie: ${metry(d.L)}, wysokość ${metry(d.w.m)} (${d.przesel}, ${d.slupkow}, płyt: ${ile(d.n * d.w.plyty)})
Płyty: wzór ${d.wzor}, kolor ${d.kolor}
Brama wjazdowa: ${d.brama ? "tak" : "nie"}, furtka: ${d.furtka ? "tak" : "nie"}${d.brama || d.furtka ? " (do wyceny osobno)" : ""}
Montaż: ${d.chceMontaz ? "tak" : "nie"}
${d.cena ? `Wycena z kalkulatora: ${F.cenyOd ? "od " : ""}${zlGr(d.netto)} netto (${zlGr(d.netto * (1 + VAT))} brutto), bez transportu` : "Klient czeka na cenę"}

Klient: ${$("imie").value.trim()}, tel. ${$("telefon").value.trim()}
Miejscowość: ${$("miejsce").value.trim() || "(nie podano)"}`;
  $("po-wyslaniu").hidden = false;
  $("po-wyslaniu").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
});
// Telefon: przyklejony rysunek ustępuje miejsca, gdy klient wypełnia formularz.
new IntersectionObserver(([e]) => $("rysunek").classList.toggle("schowany", e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: "0px 0px -55% 0px" }).observe($("zapytanie"));
probki();
wariant(zCena);
