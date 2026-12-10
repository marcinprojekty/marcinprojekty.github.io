// Dane syntetyczne projektu przykładowego (firmy, umowy i rachunki są zmyślone).
let n = 0;
const p = (konto, data, zl, opis, kontrahent = '') =>
  ({ id: `P${++n}`, status: 'planowana', zrodlo: 'reczna', konto, data, kwota: Math.round(zl * 100), opis, kontrahent });
const co = (daty, ...a) => daty.map(d => p(a[0], d, ...a.slice(1)));

export const PLIKI = [
  { plik: 'przyklady/erste-wyciag-2026-12.csv', konto: 'erste' },
  { plik: 'przyklady/pekao-wyciag-2026-12.sta', konto: 'pekao' },
];

export const ZOBOWIAZANIA = [
  { id: 'Z1', typ: 'leasing', nazwa: 'Leasing ciągnika siodłowego', wierzyciel: 'FinLease S.A.', umowa: 'L/2024/118',
    konto: 'erste', rata: 891246, dzien: 5, pierwsza: '2026-01-05', liczbaRat: 36 },
  { id: 'Z2', typ: 'leasing', nazwa: 'Leasing naczepy chłodni', wierzyciel: 'FinLease S.A.', umowa: 'L/2025/031',
    konto: 'erste', rata: 420690, dzien: 20, pierwsza: '2025-06-20', liczbaRat: 48 },
  { id: 'Z3', typ: 'kredyt', nazwa: 'Kredyt obrotowy', wierzyciel: 'Bank – kredyt obrotowy', umowa: 'K/2023/552',
    konto: 'pekao', rata: 1265000, dzien: 3, pierwsza: '2024-01-03', liczbaRat: 48 },
  { id: 'Z4', typ: 'pozyczka', nazwa: 'Pożyczka na zakup naczepy', wierzyciel: 'Fundusz Pożyczkowy Region', umowa: 'P/2025/07',
    konto: 'erste', rata: 315000, dzien: 10, pierwsza: '2026-03-10', liczbaRat: 24 },
];

// Stan „przed odbiorem”: salda z wyciągów listopadowych i plan płatności, bez grudniowych wyciągów i bez rejestru rat.
export function stanPoczatkowy() {
  n = 0;
  return {
    wersja: 1, prog: 18000000, ewidencjaOd: '2026-12-01', rola: 'wlasciciel',
    konta: [
      { id: 'erste', nazwa: 'Erste', opis: 'Rachunek główny PLN', nr: 'PL27 0000 0000 0000 0000 0000 1001', saldoOtwarcia: 21248015 },
      { id: 'pekao', nazwa: 'Pekao', opis: 'Rachunek płacowy PLN', nr: 'PL83 0000 0000 0000 0000 0000 2002', saldoOtwarcia: 8893040 },
    ],
    zobowiazania: [],
    operacje: [
      // należności z faktur (terminy płatności)
      p('erste', '2026-12-01', 48600, 'FV 2026/11/041 – fracht Poznań–Hamburg', 'Logistik Hoffmann GmbH'),
      p('erste', '2026-12-02', 36900, 'FV 2026/11/038', 'Baltic Cargo Partners sp. z o.o.'),
      p('erste', '2026-12-08', 27450, 'FV 2026/11/044', 'Agro-Trans Mazury sp.j.'),
      p('pekao', '2026-12-01', 22140, 'FV 2026/11/040', 'Trans-Bud Logistyka sp. z o.o.'),
      p('pekao', '2026-12-04', 18900, 'FV 2026/11/039', 'Trans-Bud Logistyka sp. z o.o.'),
      p('pekao', '2026-12-05', 31800, 'FV 2026/11/042', 'Spedycja Nowak-Pol sp. z o.o.'),
      p('erste', '2026-12-14', 41200, 'FV 2026/11/046', 'Logistik Hoffmann GmbH'),
      p('erste', '2026-12-17', 29600, 'FV 2026/11/047', 'Baltic Cargo Partners sp. z o.o.'),
      p('pekao', '2026-12-22', 38400, 'FV 2026/12/001', 'Trans-Bud Logistyka sp. z o.o.'),
      p('erste', '2027-01-18', 44800, 'FV 2026/12/002', 'Logistik Hoffmann GmbH'),
      p('erste', '2027-01-12', 36000, 'FV 2026/12/006', 'Agro-Trans Mazury sp.j.'),
      p('pekao', '2027-01-19', 27500, 'FV 2026/12/009', 'Spedycja Nowak-Pol sp. z o.o.'),
      ...co(['2027-01-29', '2027-02-05', '2027-02-12', '2027-02-19', '2027-02-26', '2027-03-05'], 'erste', 34000, 'Wpływy z frachtów – szacunek tygodniowy'),
      ...co(['2027-02-01', '2027-02-15', '2027-03-01'], 'pekao', 26000, 'Wpływy z frachtów – szacunek'),
      // handel samochodami
      p('erste', '2027-01-08', -61000, 'Zakup samochodu do odsprzedaży', 'Auto Import Rheinland GmbH'),
      p('erste', '2027-01-21', 58500, 'Sprzedaż samochodu (umowa przedwstępna)', 'Komis Motor-Line sp. z o.o.'),
      // stałe płatności
      ...co(['2026-12-10', '2027-01-08', '2027-02-10'], 'pekao', -86500, 'Wynagrodzenia kierowców i biura', 'Lista płac'),
      ...co(['2026-12-15', '2027-01-15', '2027-02-15'], 'pekao', -38900, 'ZUS – składki', 'ZUS'),
      ...co(['2026-12-08', '2027-01-08', '2027-02-08'], 'pekao', -2300, 'OC przewoźnika – rata', 'TU Ochrona Spedycji S.A.'),
      ...co(['2026-12-28', '2027-01-25', '2027-02-25'], 'erste', -27300, 'VAT – przelew do urzędu skarbowego', 'Urząd skarbowy'),
      ...co(['2027-01-04', '2027-02-02', '2027-03-02'], 'erste', -33000, 'Paliwo – karty flotowe (szacunek)', 'Karta flotowa'),
      ...co(['2027-01-05', '2027-02-05', '2027-03-05'], 'erste', -4400, 'Opłaty drogowe PL/DE (szacunek)', 'Opłaty drogowe'),
    ],
  };
}
